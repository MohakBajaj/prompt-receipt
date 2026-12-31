import { chmodSync, mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { execFileSync, spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const home = mkdtempSync(join(tmpdir(), 'receipt-')), env = { ...process.env, PROMPT_RECEIPT_HOME: home }
const run = (...a) => execFileSync(process.execPath, ['index.mjs', ...a], { env, encoding: 'utf8' })
assert.equal(spawnSync(process.execPath, ['index.mjs', '--json'], { env }).status, 1) // no history
let i = 0; const ts = () => new Date(Date.now() - 1e6 + i++ * 1000).toISOString()
const cc = (text, x = {}) => JSON.stringify({ type: 'user', timestamp: ts(), message: { content: text }, ...x })
mkdirSync(join(home, '.claude/projects/p'), { recursive: true }); mkdirSync(join(home, '.codex/sessions/2026'), { recursive: true })
const dup = cc('continue')
writeFileSync(join(home, '.claude/projects/p/a.jsonl'), [cc('yo fix it please'), dup, dup, cc('thanks bro'), 'broken json "user"',
  cc('sorry', { isMeta: true }), cc('sorry', { isSidechain: true }), cc('sorry', { entrypoint: 'sdk-cli' }), cc('<system-reminder>sorry</system-reminder>'),
  cc('sorry ' + 'word '.repeat(120)), cc('sorry', { timestamp: '2020-01-01T00:00:00Z' }), ...Array(5).fill(0).map(() => cc('Start the servers')),
  JSON.stringify({ type: 'user', timestamp: ts(), message: { content: [{ type: 'tool_result', content: 'sorry' }] } })].join('\n'))
const cx = (type, payload) => JSON.stringify({ type, timestamp: ts(), payload })
writeFileSync(join(home, '.codex/sessions/2026/r.jsonl'), [cx('session_meta', { source: 'cli' }), cx('event_msg', { type: 'user_message', message: 'ship it please' }), cx('response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'ship it please' }] })].join('\n'))
writeFileSync(join(home, '.codex/sessions/2026/s.jsonl'), [cx('session_meta', { source: { subagent: 'x' } }), cx('event_msg', { type: 'user_message', message: 'sorry' })].join('\n'))
const s = JSON.parse(run('--json'))
assert.deepEqual([s.messages, s.bro, s.continue, s.please, s.thanks, s.sorry], [9, 2, 1, 2, 1, 0])
assert.deepEqual(s.phrase, { text: 'start the servers', count: 5 })
assert.equal(JSON.parse(run('--json', '--no-phrase')).phrase, null)
assert.match(run('--no-open'), /"thanks"\s+1/)
assert.doesNotMatch(readFileSync(join(home, 'prompt-receipt.html'), 'utf8'), /fix it please|https?:\/\//) // only counts, no network
// From the release review: queued messages, unreadable files, images and paths first, tags in text, Codex app context.
const h2 = mkdtempSync(join(tmpdir(), 'receipt-')), e2 = { ...env, PROMPT_RECEIPT_HOME: h2 }, d2 = join(h2, '.claude/projects/p')
mkdirSync(d2, { recursive: true }); mkdirSync(join(h2, '.codex/sessions'), { recursive: true })
const q = (x) => JSON.stringify({ type: 'attachment', timestamp: ts(), attachment: { type: 'queued_command', commandMode: 'prompt', prompt: 'thanks', ...x } })
writeFileSync(join(d2, 'a.jsonl'), [q({}), q({ isMeta: true }), cc('[Image #1] please fix'), cc('/Users/me/a.ts is broken please'), cc('/clear'), cc('why does <Button> break, sorry'), cc('[' .repeat(200000))].join('\n'))
writeFileSync(join(d2, 'b.jsonl'), cc('sorry')); chmodSync(join(d2, 'b.jsonl'), 0)
writeFileSync(join(h2, '.codex/sessions/r.jsonl'), cx('event_msg', { type: 'user_message', message: '# Context from my IDE setup:\n' + 'tab '.repeat(200) + '\n## My request for Codex:\nfix it please' }))
const t0 = Date.now(), r2 = JSON.parse(execFileSync(process.execPath, ['index.mjs', '--json', '--days=7'], { env: e2, encoding: 'utf8' }))
assert.deepEqual([r2.days, r2.messages, r2.please, r2.thanks, r2.sorry], [1, 5, 3, 1, process.platform === 'win32' ? 2 : 1])
assert.ok(Date.now() - t0 < 3000)
assert.equal(spawnSync(process.execPath, ['index.mjs', '--no-phrse'], { env: e2 }).status, 1)
console.log('ok')
