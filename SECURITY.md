# Safety and privacy

Agents Wrapped reads the history your coding agents keep on your computer and turns it into numbers. Your prompts often hold things that must never leave: API keys, passwords, client names, code. This page says exactly what happens to them, and which test checks each promise.

## In one line

It only reads, it keeps counts and nothing else, and it never connects to the internet.

## What it reads

- The history files your agents already keep, such as `~/.claude`, `~/.codex`, `~/.gemini`, Cursor's and Copilot's storage. The `--look` table lists every folder it found.
- Only if you ask: a claude.ai or ChatGPT export (`--chat`), an import file (`--import`), a copied `.claude` folder (`--also`), and with `--git` the dates of commits that credit Claude.

## What it never reads

- Your code. It never opens your project files. From the history it only takes the file type of an edited file (`.ts` counts as TypeScript), never the name or what is inside.
- Your `.env` files, keychains, SSH keys, browser data or anything outside the agents' history folders.
- Commit messages or diffs. `--git` asks git for commit hashes and dates only.

## What happens to your words

Each prompt is turned into numbers and thrown away, inside `scripts/text.mjs`:

- It counts words, questions and pictures.
- It counts phrases from a fixed list in the code ("please", "make sure", "not working"). Your own words are never stored, so they can't be shown.
- A typo only counts when it is a scrambled version of a common word on a fixed list ("proeprly" counts for "properly"). The word shown is always the correct one from the list.
- Model names are rebuilt from known parts. A private or custom model shows as "Another model".
- Project folders become a short salted hash, only so they can be counted. Names and paths are never kept.

Pasted blocks, code blocks, links and file paths are removed before anything is counted. Whatever is left can only ever match the fixed lists, so a key typed straight into a message counts as one word and is forgotten.

## What it writes

- Your story page, and if you want them, a video and pictures, in `~/agents-wrapped` (or `--out`).
- A small diary of daily numbers (`diary.json`), so next year still has this year after agents delete old sessions. `--no-diary` turns it off.

Every file is readable only by you (permission 600). It refuses to save inside any agent's folder, refuses to write through a link, and never changes, moves or deletes a history file. The one setting it can change is how long Claude Code keeps sessions (`cleanupPeriodDays` in your own `~/.claude/settings.json`), and only when you say yes in the terminal or pass `--keep-sessions`. It saves a copy of the file first and leaves every other setting as it was. The plugin's diary hook, if you switch it on, only reads and saves numbers. Databases are opened in SQLite's immutable mode, which doesn't even create a lock file.

## No network

- The scripts have no network code. The tests fail if `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` or any `http://` address appears in them.
- The story page carries a Content Security Policy with `connect-src 'none'` and `default-src 'none'`. Even if something tried, the browser would block it.
- The video is made by your own browser in headless mode, with a fresh empty profile and extensions off.

The website (laxnz.github.io/agents-wrapped) is separate. It shows a made up year and never sees your history.

## How it is tested

`npm test` builds a pretend home folder with every supported agent's history in it. Every private thing in it contains the word ZEBRA, along with fake secrets of every common shape: API keys, a GitHub token, an AWS key, a password, a private key, a `.env` database URL, an email and a code block. The tests check that:

- none of them reaches any file it writes or anything it prints,
- no history file changes by even one byte,
- every file it writes is readable only by the owner,
- the page loads nothing from the network and only runs its own script.

## Sharing your story

The page, video and pictures hold numbers, your first name if you gave one, and the note near the end if you added one. Read the note before you share the page.

## Reporting a problem

If you find a way something private could get out, please don't open a public issue. Use [GitHub's private vulnerability report](https://github.com/LaXnZ/agents-wrapped/security/advisories/new), or message [LaXnZ](https://laxnz.me). Please never attach real history: describe the shape of the data instead.
