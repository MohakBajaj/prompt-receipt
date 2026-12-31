# prompt-receipt

A receipt of what you typed to your coding agents.

```
npx prompt-receipt
```

<img src="receipt.png" width="420" alt="A receipt: 4,450 messages in 90 days, thanks 5, sorry 0">

It shows the numbers in your terminal, then opens a small printer in your browser. Press Print, listen to it, and pull the receipt up to tear it off. Pick a colour, then save the image, copy it, or save a video of it printing, with sound. Needs Node 18.3 or newer.

## What it reads

| Agent | Where |
|---|---|
| Claude Code | `~/.claude/projects` |
| Codex | `~/.codex/sessions` |
| T3 Code | `~/.t3/userdata/statev2.sqlite` (Node 22.13 or newer) |

Everything stays on your computer. The tool makes no network requests and has no dependencies. The image shows counts and your most repeated short message, so look at it before you share it, or leave that line out with `--no-phrase`. The page is saved as `~/prompt-receipt.html`.

## Options

```
--days <n>     how far back to look (default 90)
--color <c>    red, orange, yellow, green, blue, pink or ink (default red)
--no-phrase    leave out your most repeated short message
--no-open      do not open the printer page
--json         print the numbers as JSON
```

## How it counts

- One message is one thing you sent. Tool results, subagents and scripted runs are skipped.
- Messages over 100 words are skipped, because they are nearly always pasted.
- Each word is counted once per message, and only in messages of 40 words or less.
- It is a close count, not an exact one. Some pasted text will get through.
- Claude Code deletes old sessions (after 30 days by default), so your receipt may cover less time than you asked for. The title shows the days it really covers.

The video is recorded by your own browser: MP4 in Chrome, Edge and Safari, WebM in Firefox.

MIT
