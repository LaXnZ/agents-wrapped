<div align="center">

<img src="docs/icon.svg" width="72" height="72" alt="">

# Agents Wrapped

**Your year with Claude Code, Codex, Cursor, Copilot and other coding agents,<br>as a story you play, a video and pictures.**

Free, it runs on your computer, and nothing is sent anywhere.

[![Tests](https://github.com/LaXnZ/agents-wrapped/actions/workflows/test.yml/badge.svg)](https://github.com/LaXnZ/agents-wrapped/actions/workflows/test.yml) [![Latest release](https://img.shields.io/github/v/release/LaXnZ/agents-wrapped?label=release&color=d97757)](https://github.com/LaXnZ/agents-wrapped/releases) [![MIT licence](https://img.shields.io/badge/licence-MIT-788c5d)](LICENSE) [![Node 18 or newer](https://img.shields.io/badge/node-%E2%89%A518-6a9bcc)](#install) [![Nothing leaves your computer](https://img.shields.io/badge/nothing%20leaves-your%20computer-c46686)](SECURITY.md)

### [Play a made up year in your browser](https://laxnz.github.io/agents-wrapped/)

[Install](#install) | [What you get](#what-you-get) | [Options](#options) | [What it can read](#what-it-can-read) | [Safe to use](#safe-to-use) | [Questions](#questions)

</div>

```bash
npx github:LaXnZ/agents-wrapped --name Nilu
```

[![The story playing: the parcel opens, the sun comes up, the messages shake loose, the year is coloured in, their words tip a see-saw, a receipt prints, a book opens to its contents, the rings of a log are counted, a pack of model cards turns, and the personality appears](docs/story.webp)](https://laxnz.github.io/agents-wrapped/)

## Every day is a strip of paper

The same 366 strips become a parcel, a sunrise, a heap, a spark, a shelf of books, a heatmap, a sky, a letter and, at the end, a picture of who you are. The shape of your spark comes from your own days, so no two look the same.

**You make it happen.** Every chapter asks for something before the next one opens: pull the bow, drag the sun up, strike out what went wrong, tear the pack open. Do it on the artwork, or press the button, which turns into Next when it is done.

![Every chapter of a made up year, from the first message to the weather, the seasons, things that went wrong and the personality at the end](docs/chapters.webp)

<sub>Every chapter of one made up year. Chapters you have no data for skip themselves, and two are chosen only for you, so every story is different.</sub>

## No two are the same

- **Chapters only you get.** It looks for what stands out in your year, like working at night, sending pictures instead of words or never working on a weekend, and gives your two strongest their own chapter.
- **What you and your agents are.** Housemates, pen pals, sparring partners, partners in crime and others.
- **Who you are.** 28 personalities, from the Midnight Builder to the Early Storyteller, each with a second side.
- **Your colours, your spark and your tab icon** all come from your year.

Nothing is random. The same year always tells the same story, and every sentence is a fact from your own numbers. A test builds 300 made up people and checks that their stories really differ.

## Install

You need [Node](https://nodejs.org) 18 or newer. Pick **one**. Nothing has to be cloned or built.

| How | Command |
|---|---|
| **Claude Code plugin**, can be updated later | `/plugin marketplace add LaXnZ/agents-wrapped`<br>`/plugin install agents-wrapped@laxnz` |
| **Any agent with skills** (Claude Code, Codex, Cursor and others) | `npx skills add LaXnZ/agents-wrapped` |
| **No agent at all**, runs once and installs nothing | `npx github:LaXnZ/agents-wrapped --name Nilu` |

Then ask in your own words: "make my Claude Wrapped", "show my year with Codex" or "my coding agents wrapped".

> [!NOTE]
> The package called `agents-wrapped` on npm is someone else's project. Use the commands above, with `LaXnZ/` in them.

### What happens

1. **It looks first.** Before anything is made, you choose. Run in a terminal, it asks in arrow key questions: your first name, older history to add, the music, which part of your history (only years that have messages), which agents to include, whether Claude Code should keep sessions longer, and where to save. It draws your year in the terminal, then asks Make my wrap or Stop here. Through an agent, you get a table like this, and you tell it what to change:

   | Agent | Prompts in 2026 | Days | All prompts found | From | To |
   |---|---:|---:|---:|---|---|
   | Claude Code | 4,908 | 259 | 5,310 | 19 Nov 2025 | 31 Dec 2026 |
   | Codex | 1,301 | 253 | 1,301 | 6 Jan 2026 | 31 Dec 2026 |
   | Cursor | 291 | 118 | 702 | 3 Jun 2025 | 29 Jun 2026 |

2. **Then it wraps.** The page opens in your browser. Turn the sound on. A little later the video and the pictures are ready next to it.

The reading is done by a script, not by Claude, so thousands of prompts cost almost no tokens. Claude only sees the table.

## What you get

Everything you look at lands in a folder on your Desktop, such as `Agents Wrapped 2026` (or wherever you choose). The diary of daily numbers stays in `~/agents-wrapped`. Every file is readable only by you.

| | File | What it is for |
|---|---|---|
| **The story** | `agents-wrapped-2026.html` | To play. One file that works offline, with music, a heatmap to colour in and a pack of cards to tear open |
| **The video** | `agents-wrapped-2026.mp4` | To post. 9:16, 1080 by 1920, about 50 seconds, cut to the beat, words kept clear of the buttons in TikTok, Reels and Shorts |
| **The pictures** | `agents-wrapped-2026-pictures/` | To post or send. Your card and one picture for every chapter, also 9:16 |
| **A poster** | `01-poster.png` in the pictures | To print. Your spark big on cream paper, A4 at print quality, scales up to A2 |
| **A track** | `agents-wrapped-2026-track.wav` | To listen. About a minute where every day is a note: busy days ring higher, days off are rests |
| **A profile card** | `agents-wrapped-card-2026.svg` | For your GitHub profile README. Plain SVG with no script and no links |
| **A duet code** | `duet-code-2026.txt` | To compare with a friend. Counts only, see [Duet](#duet-and-team) |

<div align="center"><img src="docs/profile-card.svg" alt="A profile card: Nilu's 2026, The Evening Explorer, 6,500 messages, 259 days together, 1,047 hours"></div>

The video and pictures are drawn by a browser you already have (Chrome, Edge, Brave or Chromium) in a hidden window with no internet. Without one, the story still works, and **Save video** in its last chapter makes the same video.

## Options

Run them with `npx github:LaXnZ/agents-wrapped`, or just tell your agent what you want.

| Option | What it does |
|---|---|
| `--look`, then `--again` | See what was found first, then make everything from it without reading again |
| `--name Nilu` | Your first name, for the cover and the card |
| `--year 2026` | Another year. `--days 90` for the last 90 days |
| `--month 2026-11` | One month, as a postcard. Works from the diary too |
| `--from 2026-03-01 --to 2026-05-31` | Any dates up to a year: a sprint, a quarter, a launch |
| `--project ~/code/my-app` | [The making of one project](#the-making-of-a-project) |
| `--only "Codex,Cursor"` | Only these agents. `--skip` leaves some out |
| `--hide note,typos` | Leave chapters out of the page, video and pictures before you share. `--help` lists every name |
| `--colours 7` | Pick your colours yourself, 0 to 29. By default they come from who you are |
| `--music calm` | `bright` (default), `calm`, or `none` for a quiet page and a silent video |
| `--shapes` | Also make every chapter square (1080 by 1080) and wide (1920 by 1080) |
| `--duet AW1.…` | [Compare with a friend](#duet-and-team), up to 8 times for a team |
| `--capsule "a \| b \| c"` | [Seal guesses for next year](#a-time-capsule) |
| `--chat`, `--import`, `--also`, `--git` | [Add more history](#but-my-old-sessions-are-gone) |
| `--keep-sessions` | Have Claude Code keep sessions for 400 days instead of 30, so next year's story has every month. Changes that one setting in your own `settings.json`, after a copy |
| `--no-auto-diary` | Stop the plugin from filling the diary in after each Claude Code session |
| `--no-video` | The page only, in a second |
| `--demo` | A made up year |

<details>
<summary><b>The making of a project</b></summary>

<br>

```bash
npx github:LaXnZ/agents-wrapped --project ~/code/my-app --name Nilu
```

A story of one project: only the messages and replies from inside that folder, with its days, hours, streak, kinds of work, models and, with `--git`, its commits. It works for folders you have since moved or deleted. The folder's name never appears; the page calls it your project. Messages from agents that don't record a folder are left out rather than guessed.

</details>

<details id="duet-and-team">
<summary><b>Duet and team</b></summary>

<br>

Every run saves a small code in `duet-code-2026.txt`. It holds only counts: messages, days, hours, your 24 hour clock, your top kind of work, your streak and your personality, plus your first name if you gave one. Never words, projects or paths. Swap codes with a friend, then:

```bash
npx github:LaXnZ/agents-wrapped --again --name Nilu --duet AW1.eyJu...
```

Your two clocks of the day slide together, with who is the night owl, who interrupts more and how much you sent together. Give `--duet` up to 8 times for a team: everyone's day as rings around yours, who starts the day and who closes it. A code from someone else is checked field by field, so a changed one can't put anything else on your page.

</details>

<details id="a-time-capsule">
<summary><b>A time capsule</b></summary>

<br>

```bash
npx github:LaXnZ/agents-wrapped --again --capsule "More than 5,000 messages | Fewer late nights | I'll try Codex"
```

Up to three guesses, kept in `capsule.json` next to your page. Next year's story opens with an envelope from your past self, beside what really happened.

</details>

## What it can read

It finds all of these by itself and puts them into one story.

| Agent | Checked on |
|---|---|
| Claude Code, Cursor, GitHub Copilot in VS Code, Gemini CLI, Qwen Code, Factory Droid | Real history |
| Codex, Copilot CLI, OpenCode, Cline, Roo Code, Kilo Code, Pi, Goose, Continue, Aider | Sample files in their format |
| claude.ai and ChatGPT chats, from their data export | Sample files in their format |
| **Anything else**, through a [simple import format](skills/agents-wrapped/references/import-format.md) | Sample files |

Agent missing, or a number looks wrong? [Open an issue](https://github.com/LaXnZ/agents-wrapped/issues/new/choose) with the numbers you expected. Never attach your history.

### "But my old sessions are gone"

Claude Code deletes session files after 30 days by default. This doesn't stop there:

- **Your prompt history** normally goes back much further, so messages, days, hours, words and streaks can cover the whole year.
- **A diary.** Each run keeps the numbers for each day. Run it every few weeks and next year's story has every month, even after the sessions are deleted.
- **Exports.** `--chat` adds your claude.ai or ChatGPT chats. On claude.ai: Settings, Privacy, Export data.
- **Other computers.** `--also <folder>` adds a copied `.claude` folder. Nothing is counted twice.
- **Git.** `--git` counts commits that credit Claude, for as long as the repo exists.
- **Keep them longer.** Run in a terminal, it offers to have Claude Code keep sessions for 400 days instead of 30 (or use `--keep-sessions`), so next year's story has every month.
- **A diary that fills itself in.** With the Claude Code plugin, you can switch on a hook that saves the day's numbers after each session, at most once a day.

The terminal setup also asks if you want to add older history, and checks each path as you type it.

Chapters that need session files, like models and tools, say how many days they cover. It never changes your sessions. It changes a setting only if you say yes: in the terminal it offers to have Claude Code keep sessions for 400 days instead of 30, and that changes one line of your own `settings.json`, after saving a copy.

## Safe to use

It is built to run on your real history, the one with pasted API keys, passwords and client names in it.

| Promise | How it is kept |
|---|---|
| **Your history is never changed** | Files are opened for reading only. Databases open in a mode that can't create files. It refuses to save inside an agent's folder |
| **Nothing is sent anywhere** | The scripts have no network code. The page blocks every request. The hidden browser that draws the video has no internet and is thrown away after |
| **Your words stay private** | Prompts become counts and are thrown away. The page has no prompts, replies, file names, project names or paths |
| **Names can't leak** | Models, tools and languages are rebuilt from fixed lists. A private model shows up as "Another model" |
| **Secrets and code stay out** | It never opens your code, `.env` files or keys. A key pasted into a prompt becomes a word count. Only phrases from a fixed list can ever appear |
| **Only you can read it** | Every file is saved readable only by you, on your Desktop and in `~/agents-wrapped` |

There is a [test for each promise](tests/wrapped.test.mjs). It builds a pretend home folder with every agent, hides a secret word in every private place, plants fake API keys, tokens, passwords, a private key and a `.env` line, and checks that none of them comes out and no history file changes. [SECURITY.md](SECURITY.md) has the detail and how to report a problem privately.

The note from Claude near the end is the only text written about you. Claude writes it from the numbers, and you can skip it.

## Questions

<details>
<summary><b>Which browser do I need?</b></summary>
<br>Any recent one for the story. The video and pictures need Chrome, Edge, Brave or Chromium somewhere on the computer.
</details>

<details>
<summary><b>Can I play it without a mouse?</b></summary>
<br>Yes. Tab to the big button and press Enter: it does each chapter's action, then turns into Next. Every chapter is checked for accessibility on phones and computers, and it respects a device that asks for less motion.
</details>

<details>
<summary><b>Can I send the page to someone?</b></summary>
<br>Yes. It is one file with numbers in it, plus your first name if you gave one. The note near the end is in there too, so read it first, or leave it out with <code>--hide note</code>.
</details>

<details>
<summary><b>How are the numbers counted?</b></summary>
<br>

- **Messages** are what you typed. Commands, tool results and automatic messages don't count.
- **Hours** count every 5 minutes in which you or an agent did something. Two agents at once count once.
- **Kinds of work** and **phrases** come from short word lists in [text.mjs](skills/agents-wrapped/scripts/text.mjs).
- **Scrambled words** are common words with the right letters in the wrong order, like "everyhting".
- **Replies** are steps. One answer can have many.

</details>

<details>
<summary><b>How do I update or remove it?</b></summary>
<br>Update: <code>/plugin marketplace update laxnz</code> in Claude Code, or <code>npx skills update</code>. Your diary stays.<br>Remove: <code>/plugin uninstall agents-wrapped@laxnz</code>, then delete the <code>agents-wrapped</code> folder in your home folder.
</details>

<details>
<summary><b>What's inside the repo?</b></summary>

```
skills/agents-wrapped/
  SKILL.md             what Claude does, step by step
  references/          the import format for other agents
  scripts/
    wrapped.mjs        the command: the setup, reading, the page, the video, where files go
    ui.mjs             how it looks in a terminal: questions, bars, your year drawn in colour
    keep.mjs           how long Claude Code keeps sessions, and keeping them longer if you say yes
    sources.mjs        Claude Code, git and chat exports
    agents.mjs         every other agent
    text.mjs           turns a prompt into counts
    days.mjs           numbers per day, joining them, and the diary
    story.mjs          totals, records, and the receipt's list prices
    person.mjs         what makes someone different: personality, own chapters, colours
    page.mjs           puts it all into one safe HTML file
    export.mjs         makes the video, pictures and track with a browser already there
    card.mjs, duet.mjs, icon.mjs, demo.mjs   the profile card, duet codes, the tab icon, the made up year
  assets/              the strips and every picture they make, the chapters, music, fonts and icons
hooks/hooks.json       the plugin's diary hook, which does nothing unless you switch it on
docs/                  the website and the demo
scripts/site.mjs       rebuilds the website's live numbers (npm run site)
scripts/shots.mjs      remakes the demo, its video and every picture here (npm run shots)
tests/
  wrapped.test.mjs     safety, every agent, every option (npm test)
  terminal.test.mjs    the setup, answered at a real terminal in a made up home (needs python3)
```

No build step and no dependencies. Run `npm test` after a change. To add an agent, write a reader in `agents.mjs` (most are 10 to 30 lines) and add a sample to `tests/home.mjs`. [CONTRIBUTING.md](CONTRIBUTING.md) has the rest.

</details>

## Help it along

- **Vote** on [the roadmap](https://github.com/LaXnZ/agents-wrapped/issues?q=is%3Aissue+is%3Aopen+label%3Aroadmap+sort%3Areactions-%2B1-desc): the most thumbs up get built first.
- **Have an idea?** Post it in [Ideas](https://github.com/LaXnZ/agents-wrapped/discussions/new?category=ideas).
- **Show your year** in [Show and tell](https://github.com/LaXnZ/agents-wrapped/discussions/new?category=show-and-tell).
- **A star** helps other people find it.

Every change is in the [changelog](CHANGELOG.md).

<br>

<div align="center"><sub>

Made by [LaXnZ](https://laxnz.me). Fonts: [Source Serif 4](https://github.com/adobe-fonts/source-serif) and [Instrument Sans](https://github.com/Instrument/instrument-sans) (SIL OFL). Logos from [Lobe Icons](https://github.com/lobehub/lobe-icons) (MIT), only to name the tool you used. [tokscale](https://github.com/junhoyeo/tokscale) helped find where agents keep history.<br>An unofficial project made for fun, not connected to Anthropic, Spotify or any agent it reads. Their names and logos belong to them. [MIT License](LICENSE)

</sub></div>
