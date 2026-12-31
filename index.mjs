#!/usr/bin/env node
// Prints a receipt of what you typed to your coding agents. Reads local history only. Makes no network requests.
import { readdirSync, createReadStream, existsSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { homedir, platform } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { parseArgs } from 'node:util'
import { page } from './page.mjs'

let o
try {
  o = parseArgs({ options: { days: { type: 'string', default: '90' }, 'no-phrase': { type: 'boolean' }, 'no-open': { type: 'boolean' }, json: { type: 'boolean' }, color: { type: 'string', default: 'red' }, help: { type: 'boolean', short: 'h' } } }).values
} catch (e) { console.error(e.message); process.exit(1) }
if (o.help) {
  console.log(`prompt-receipt: a receipt of what you typed to your coding agents

  --days <n>     how far back to look (default 90)
  --color <c>    red, orange, yellow, green, blue, pink or ink (default red)
  --no-phrase    leave out your most repeated short message
  --no-open      do not open the printer page
  --json         print the numbers as JSON`)
  process.exit(0)
}
const days = Number(o.days)
if (!(days >= 1)) { console.error('--days needs a number of 1 or more'); process.exit(1) }
if (!/^(red|orange|yellow|green|blue|pink|ink)$/.test(o.color)) { console.error('--color can be red, orange, yellow, green, blue, pink or ink'); process.exit(1) }
const HOME = process.env.PROMPT_RECEIPT_HOME || homedir()
const since = Date.now() - days * 864e5
const T3DB = join(HOME, '.t3/userdata/statev2.sqlite')

const walk = (dir, depth = 6) => {
  let out = []
  try {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name)
      if (e.isDirectory()) { if (depth && e.name !== 'subagents') out = out.concat(walk(p, depth - 1)) }
      else if (e.name.endsWith('.jsonl')) out.push(p)
    }
  } catch {}
  return out
}
const lines = (f) => createInterface({ input: createReadStream(f), crlfDelay: Infinity })
const parse = (l) => { try { return JSON.parse(l) } catch { return null } }
const textOf = (c) => typeof c === 'string' ? c : Array.isArray(c) ? c.filter((b) => b?.type === 'text' || b?.type === 'input_text').map((b) => b.text || '').join('\n') : ''

// T3 Code records who wrote each message, so when it can be read it replaces the T3 runs in the other two sources.
async function t3() {
  if (!existsSync(T3DB)) return null
  try {
    const emit = process.emitWarning; process.emitWarning = () => {}
    const { DatabaseSync } = await import('node:sqlite'); process.emitWarning = emit
    const db = new DatabaseSync(T3DB, { readOnly: true })
    const rows = db.prepare(`SELECT created_at AS ts, json_extract(payload_json,'$.text') AS text FROM orchestration_v2_projection_messages
      WHERE role='user' AND json_extract(payload_json,'$.createdBy')='user' AND json_extract(payload_json,'$.creationSource') IN ('web','mobile','desktop')`).all()
    db.close()
    return rows
  } catch { return null }
}
// Calls fn for each line. A file that cannot be read is skipped, so one bad file never stops the receipt.
const each = async (f, fn) => { try { for await (const l of lines(f)) if (fn(l) === false) break } catch {} }
async function claude(skipT3) {
  const out = []
  for (const f of walk(join(HOME, '.claude/projects'))) await each(f, (l) => {
    // A message sent while the agent is working is stored as a queued_command attachment.
    if (!(l.includes('"user"') || l.includes('"queued_command"')) || l.includes('"tool_result"')) return
    const r = parse(l), q = r?.attachment
    const queued = r?.type === 'attachment' && q?.type === 'queued_command' && q.commandMode === 'prompt' && !q.isMeta
    if (!queued && r?.type !== 'user') return
    if (r.isMeta || r.isSidechain || r.isCompactSummary || r.promptSource === 'system') return
    if (/^sdk/.test(r.entrypoint || '') || (skipT3 && r.entrypoint === 't3-code')) return
    out.push({ ts: r.timestamp, text: textOf(queued ? q.prompt : r.message?.content) })
  })
  return out
}
async function codex(skipT3) {
  const out = []
  for (const f of walk(join(HOME, '.codex/sessions'))) {
    const events = [], items = []; let skip = false
    await each(f, (l) => {
      if (!l.includes('user') && !l.includes('session_meta')) return
      const r = parse(l), p = r?.payload
      if (!p) return
      if (r.type === 'session_meta' && (typeof p.source === 'object' || p.source === 'exec' || p.parent_thread_id || (skipT3 && /t3/i.test(p.originator || '')))) { skip = true; return false }
      if (r.type === 'event_msg' && p.type === 'user_message') events.push({ ts: r.timestamp, text: p.message || '' })
      if (r.type === 'response_item' && p.type === 'message' && p.role === 'user') items.push({ ts: r.timestamp, text: textOf(p.content) })
    })
    if (!skip) out.push(...(events.length ? events : items))
  }
  return out
}

const TAGS = 'system-reminder|assistant_citations|pasted_content|task-notification|local-command-[a-z]+|command-[a-z]+|environment_context|user_instructions|INSTRUCTIONS'
function clean(t) {
  // Codex apps put file and editor details first, then the typed part under this heading.
  if (t.startsWith('# ')) t = t.split(/^## My request(?: for Codex)?:/m).at(-1)
  if (t.length > 20000) return ''
  return t.replace(new RegExp(`<(${TAGS})\\b[^>]*>[\\s\\S]*?(</\\1>|$)`, 'g'), ' ').replace(/<\/?[a-z][^<>]*>/gi, ' ')
    .replace(/\[Image #\d+\]/g, ' ').replace(/!?\[[^[\]]*\]\([^()]*\)/g, ' ').replace(/\[assistant-quote-\d+\]/g, ' ').replace(/https?:\/\/\S+/g, ' ')
    .replace(/\s+/g, ' ').trim()
}
const injected = /^(\[(Request interrupted|T3 Code:|Image:|User attached)|Caveat:|# AGENTS\.md|This session is being continued|\/[\w:-]+(?=\s|$))/

if (process.stderr.isTTY) process.stderr.write('reading your history, this can take a few seconds...\n')
const fromT3 = await t3()
const [a, b] = await Promise.all([claude(!!fromT3), codex(!!fromT3)])
const seen = new Set(), msgs = []
for (const m of [...(fromT3 || []), ...a, ...b]) {
  const at = Date.parse(m.ts)
  if (!(at >= since)) continue
  const text = clean(m.text || '')
  const words = text.split(' ').length
  // Over 100 words is nearly always pasted.
  if (!/[\p{L}\p{N}]/u.test(text) || injected.test(text) || words > 100) continue
  const key = at + text
  if (!seen.has(key)) { seen.add(key); msgs.push({ at: new Date(at), text, words }) }
}
if (!msgs.length) { console.error(`No messages found in the last ${days} days. Looked in ~/.claude, ~/.codex and ~/.t3.`); process.exit(1) }

msgs.sort((x, y) => x.at - y.at)
const mid = msgs.map((m) => m.words).sort((x, y) => x - y)[Math.floor(msgs.length / 2)]
// Word counts use messages of 40 words or less, because longer ones often contain pasted text.
const short = msgs.filter((m) => m.words <= 40)
const count = (re) => short.filter((m) => re.test(m.text)).length
const hours = Array(24).fill(0); msgs.forEach((m) => hours[m.at.getHours()]++)
const peak = hours.indexOf(Math.max(...hours))
const counts = {}
for (const m of short) {
  const p = m.text.toLowerCase().replace(/[.!?,]+$/g, '')
  if (/^[a-z' ]{4,24}$/.test(p) && p.split(' ').length >= 2 && !/continue|please|thank|sorry|\bbro\b|\byo\b/.test(p)) counts[p] = (counts[p] || 0) + 1
}
const top = Object.entries(counts).sort((x, y) => y[1] - x[1])[0]
const day = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toLowerCase()
const n = (x) => x.toLocaleString('en-US')
const h12 = (h) => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`
// Old sessions are often deleted, so the title never claims more days than the messages cover.
const span = Math.min(days, Math.max(1, Math.ceil((msgs.at(-1).at - msgs[0].at) / 864e5)))
const stats = {
  days: span, from: day(msgs[0].at), to: day(msgs.at(-1).at), messages: msgs.length, medianWords: mid,
  nightPercent: Math.round((100 * msgs.filter((m) => m.at.getHours() < 5).length) / msgs.length), busiestHour: h12(peak),
  bro: count(/\b(bro|yo)\b/i), continue: count(/\bcontinue\b/i), please: count(/\b(please|pls|plz)\b/i),
  phrase: !o['no-phrase'] && top && top[1] >= 5 ? { text: top[0], count: top[1] } : null,
  thanks: count(/\b(thanks|thank you|thx|ty)\b/i), sorry: count(/\bsorry\b/i),
}
if (o.json) { console.log(JSON.stringify(stats, null, 2)); process.exit(0) }

const receipt = {
  title: [`${span} DAY${span === 1 ? '' : 'S'} OF TALKING`, 'TO CODING AGENTS'], date: `${stats.from} to ${stats.to}`,
  groups: [
    [['messages typed', n(stats.messages)], ['median length', `${mid} word${mid === 1 ? '' : 's'}`], ['midnight to 5am', `${stats.nightPercent}%`]],
    [['"bro" or "yo"', n(stats.bro)], ['"continue"', n(stats.continue)], ['"please"', n(stats.please)], ...(stats.phrase ? [[`"${stats.phrase.text}"`, n(stats.phrase.count)]] : [])],
  ],
  big: [['"thanks"', n(stats.thanks)], ['"sorry"', n(stats.sorry)]], foot: `no refunds. see you at ${stats.busiestHour}.`, cmd: 'npx prompt-receipt', color: o.color,
}
const W = 40, center = (s) => ' '.repeat(Math.max(0, (W - s.length) >> 1)) + s, row = ([k, v]) => k + ' '.repeat(Math.max(1, W - k.length - v.length)) + v, cut = '-'.repeat(W)
console.log(['', ...receipt.title.map(center), center(receipt.date), cut, ...receipt.groups.flatMap((g) => [...g.map(row), cut]), ...receipt.big.map(row), cut, center(receipt.foot), ''].map((l) => '  ' + l).join('\n'))

const file = join(HOME, 'prompt-receipt.html')
writeFileSync(file, page(receipt))
console.log(`  printer: ${file}\n  Nothing was uploaded.\n`)
if (!o['no-open']) {
  const [cmd, ...pre] = { darwin: ['open'], win32: ['cmd', '/c', 'start', ''] }[platform()] || ['xdg-open']
  spawn(cmd, [...pre, file], { stdio: 'ignore', detached: true }).on('error', () => {}).unref()
}
