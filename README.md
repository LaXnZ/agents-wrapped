# Agents Wrapped

[![Tests](https://github.com/LaXnZ/agents-wrapped/actions/workflows/test.yml/badge.svg)](https://github.com/LaXnZ/agents-wrapped/actions/workflows/test.yml) [![Latest release](https://img.shields.io/github/v/release/LaXnZ/agents-wrapped?label=release&color=d97757)](https://github.com/LaXnZ/agents-wrapped/releases) [![MIT licence](https://img.shields.io/badge/licence-MIT-788c5d)](LICENSE) [![Node 18 or newer](https://img.shields.io/badge/node-%E2%89%A518-6a9bcc)](#install) [![Nothing leaves your computer](https://img.shields.io/badge/nothing%20leaves-your%20computer-c46686)](SECURITY.md)

**Your year with Claude Code, Codex, Cursor, Copilot and other coding agents, as an interactive story, a video and pictures.** Like Spotify Wrapped, but for the year you spent talking to AI. It is free, it runs on your computer, and nothing is sent anywhere.

**[Play a made up year in your browser](https://laxnz.github.io/agents-wrapped/)** | [Install](#install) | [What it can read](#what-it-can-read) | [Safe to use](#safe-to-use) | [What's next](#whats-next) | [Questions](#questions)

```bash
npx github:LaXnZ/agents-wrapped --name Nilu
```

[![The story playing: someone pulls the bow, drags the sun up, shakes the messages loose, colours in the year and tears open a pack of model cards](docs/story.webp)](https://laxnz.github.io/agents-wrapped/)

Every day of your year is one strip of paper. The same 366 strips become a parcel, a sunrise, a heap, a spark, a shelf of books, a GitHub style heatmap, a letter and, at the end, a picture of who you are. The shape of your spark comes from your own days, so no two look the same.

**You make it happen.** Every chapter asks you for something before the next one opens: pull the bow, drag the sun up out of the night, brush a sheet of paper until a picture appears, tear the pack open. Do it with your hand on the artwork, or press the button, which turns into Next when it is done.

![Twelve chapters: messages, every day as a spark, words, a year in squares, the busiest hour, your weather, streak and rest, your helpers, then and now, top models, agents and a personality](docs/chapters.png)

**New lately.** Things went wrong, Curious or commanding, Juggler, Your languages, Then and now, and more. Every change is in the [changelog](CHANGELOG.md).

<table><tr><td align="center" width="20%"><img src="docs/picture-oops.webp" width="150" alt="Things went wrong"><br><sub><b>Things went wrong</b></sub></td><td align="center" width="20%"><img src="docs/picture-curious.webp" width="150" alt="Curious or commanding"><br><sub><b>Curious or commanding</b></sub></td><td align="center" width="20%"><img src="docs/picture-juggler.webp" width="150" alt="Juggler"><br><sub><b>Juggler</b></sub></td><td align="center" width="20%"><img src="docs/picture-langs.webp" width="150" alt="Your languages"><br><sub><b>Your languages</b></sub></td><td align="center" width="20%"><img src="docs/picture-then.webp" width="150" alt="Then and now"><br><sub><b>Then and now</b></sub></td></tr></table>

## What you get

| | File | What it is for |
|---|---|---|
| **The story** | `agents-wrapped-2026.html` | To play with. Music, a heatmap to colour in, a dial to guess with, a pack of cards to tear open |
| **The video** | `agents-wrapped-2026.mp4` | To post. 9:16, 1080 by 1920, about 50 seconds, cut to the beat, with the words kept clear of the buttons in TikTok, Reels and Shorts |
| **The pictures** | `agents-wrapped-2026-pictures/` | To post or send. Your card and one picture for every chapter, also 9:16 |

They all land in `~/agents-wrapped`. The video and the pictures are drawn by a browser you already have (Chrome, Edge, Brave or Chromium), in a hidden window with no internet. If you have none of those, the story still works, and **Save video** in its last chapter makes the same video.

## No two are the same

The story is built around the person, not only filled in with their numbers.

- **Chapters only you get.** It looks for what stands out in your year: working at night, sending pictures instead of words, disappearing for two months, asking everything, never working on a weekend, and more. Your two strongest get their own chapter, with their own picture.
- **What you and your agents are.** Housemates, pen pals, sparring partners, partners in crime, good neighbours, party hosts and others.
- **Who you are.** 28 personalities, from the Midnight Builder to the Early Storyteller, each with a second side.
- **Your colours, your spark and your tab icon** all come from your year.

Nothing is random. The same year always tells the same story, and every sentence is a fact from your own numbers. A test builds 300 made up people and checks that their stories really differ.

## Install

You need [Node](https://nodejs.org) 18 or newer. Pick **one**. Nothing has to be cloned or built.

**Claude Code**, as a plugin that can be updated later. Type these two lines inside Claude Code:

```
/plugin marketplace add LaXnZ/agents-wrapped
/plugin install agents-wrapped@laxnz
```

**Any agent that uses skills** (Claude Code, Codex, Cursor and others), in your terminal:

```bash
npx skills add LaXnZ/agents-wrapped
```

**No agent at all.** This runs it once and installs nothing:

```bash
npx github:LaXnZ/agents-wrapped --name Nilu
```

After that, ask for it in your own words: "make my Claude Wrapped", "show my year with Codex" or "my coding agents wrapped" all work.

**Note:** the package called `agents-wrapped` on npm is someone else's project. Use the commands above, with `LaXnZ/` in them.

## Use it

Start a new session and say:

> make my Agents Wrapped

**1. It looks first.** You get a table like this before anything is made, so you can change things:

| Agent | Prompts in 2026 | Days | All prompts found | From | To |
|---|---:|---:|---:|---|---|
| Claude Code | 4,908 | 259 | 5,310 | 19 Nov 2025 | 31 Dec 2026 |
| Codex | 1,301 | 253 | 1,301 | 6 Jan 2026 | 31 Dec 2026 |
| Cursor | 291 | 118 | 702 | 3 Jun 2025 | 29 Jun 2026 |

Leave an agent out, pick another year, add your name, or add an export.

**2. Then it wraps.** The page opens in your browser. Turn the sound on. The story is always a tall 9:16 picture, so it looks the same on a phone, on a big screen and in a screen recording. A little later the video and the pictures are ready next to it. Every chapter can also be saved from the page itself.

The reading is done by a script, not by Claude, so thousands of prompts cost almost no tokens. Claude only sees the table.

### Without an agent

```bash
npx github:LaXnZ/agents-wrapped --look                  # see what was found, make nothing
npx github:LaXnZ/agents-wrapped --again --name Nilu     # make everything from it
npx github:LaXnZ/agents-wrapped --again --no-video      # the page only, in a second
npx github:LaXnZ/agents-wrapped --demo                  # a made up year
npx github:LaXnZ/agents-wrapped --month 2026-11                  # one month, a postcard of it
npx github:LaXnZ/agents-wrapped --from 2026-03-01 --to 2026-05-31   # any dates: a sprint, a quarter, a launch
npx github:LaXnZ/agents-wrapped --again --hide note,typos # leave chapters out before you share
npx github:LaXnZ/agents-wrapped --help                  # everything else
```

### A poster to print

The pictures folder also has `01-poster.png`: your spark big on cream paper, with your personality and four numbers, at 2480 by 3508 pixels. That is A4 at print quality, and it scales up cleanly to A3 or A2.

### Your year as a track

Next to the video there is `agents-wrapped-2026-track.wav`: about a minute of music where every day is one note. Busy days ring higher and louder, days off are rests, and a soft bass marks each week. Your year, as something to listen to.

### A time capsule

At the end of the year, seal up to three guesses for the next one:

```bash
npx github:LaXnZ/agents-wrapped --again --capsule "More than 5,000 messages | Fewer late nights | I'll try Codex"
```

They are kept in `capsule.json` next to your page, on your computer only. Next year's story opens with an envelope from your past self, beside what really happened.

### The making of a project

```bash
npx github:LaXnZ/agents-wrapped --project ~/code/my-app --name Nilu
```

A story of one project: only the messages and replies from inside that folder, its days, hours, streak, kinds of work, models and, with `--git`, its commits. The folder's name never appears; the page calls it your project. Your diary is left alone. Messages from agents that don't record a folder are left out rather than guessed.

### A card for your GitHub profile

Every run also saves `agents-wrapped-card-2026.svg`: your spark, your personality and three numbers. Put it in your profile repository (the one named after you) and add `![My year](agents-wrapped-card-2026.svg)` to its README. It is plain SVG with no script and no links, and it loads nothing.

![A profile card: Nilu's 2026, The Evening Explorer, 6,500 messages, 259 days together, 1,047 hours](docs/profile-card.svg)

### Duet: compare with a friend

Every run saves a small duet code next to your page, in `duet-code-2026.txt`. It holds only counts: messages, days, hours, your 24 hour clock, your top kind of work, your streak and your personality name, plus your first name if you gave one. Never words, projects or paths. Swap codes with a friend, then:

```bash
npx github:LaXnZ/agents-wrapped --again --name Nilu --duet AW1.eyJu...
```

Your story gets a Duet chapter: your two clocks of the day slide together, with who is the night owl, who interrupts more and how much you sent together. Give `--duet` up to 8 times for a **team wrap**: everyone's clock of the day as rings around yours, who starts the day and who closes it, and the team's busiest hour. Each person's history stays on their own computer. A code from someone else is checked field by field, so a changed one can't put anything else on your page.

`--shapes` also makes every chapter as a square picture (1080 by 1080, for feeds) and a wide one (1920 by 1080, for slides and X). `--music calm` makes the music slower and softer, and `--music none` starts the page quiet and leaves the video without music. `--colours 0` to `--colours 29` picks your story's colours yourself; by default they come from who you are. `--hide` leaves chapters out of the page, the video and the pictures, so what you share has only what you chose. `--help` lists every chapter name.

The tab icon is a small spark made from your own year. Your page is saved as `~/agents-wrapped/agents-wrapped-2026.html`. It is one file that works without the internet.

## What it can read

It looks for all of these by itself and puts them into one story.

| Agent | Checked on |
|---|---|
| Claude Code, Cursor, GitHub Copilot in VS Code, Gemini CLI, Qwen Code, Factory Droid | Real history |
| Codex, Copilot CLI, OpenCode, Cline, Roo Code, Kilo Code, Pi, Goose, Continue, Aider | Sample files in their format |
| claude.ai and ChatGPT chats, from their data export | Sample files in their format |
| **Anything else**, through a [simple import format](skills/agents-wrapped/references/import-format.md) | Sample files |

If your agent isn't in the list, tell Claude which one you use. The skill explains how to convert its history on your computer.

Found something that doesn't add up for your agent? Please [open an issue](https://github.com/LaXnZ/agents-wrapped/issues) with the numbers you expected. Don't attach your history.

## "But my old sessions are gone"

Claude Code deletes session files after 30 days by default. This skill doesn't stop there:

- **Your prompt history** normally goes back much further than the sessions, so your messages, days, hours, words and streaks can cover the whole year.
- **A diary.** Each time you run it, it keeps the numbers for each day. Run it every few weeks and next year's story has every month in it, even after the sessions are deleted.
- **Exports.** `--chat` adds all your claude.ai or ChatGPT chats. On claude.ai, go to Settings, Privacy, Export data.
- **Other computers and backups.** `--also <folder>` adds a copied `.claude` folder. Nothing is counted twice.
- **Git.** `--git` counts commits that credit Claude, for as long as the repo exists.

Chapters that need the session files, such as models and tools, say how many days they cover.

It works with what is already on your computer. It never changes your settings, your sessions or anything else.

## Safe to use

It is built to run on your real history, the one with pasted API keys, passwords and client names in it.

| Promise | How it is kept |
|---|---|
| Your history is never changed | Files are opened for reading only. Databases are opened in a mode that can't create extra files. It refuses to save inside an agent's folder |
| Nothing is sent anywhere | The scripts have no network code. The page has a security policy that blocks every request. The hidden window that draws the video can't reach the internet and is thrown away after |
| Your words stay private | Prompts are turned into counts and thrown away. The page has no prompts, replies, file names, project names or paths |
| Names can't leak | Models, tools and languages are rebuilt from fixed lists. A private model shows up as "Another model" |
| Secrets and code stay out | It never opens your code, `.env` files or keys. A key or password you pasted into a prompt becomes a word count and is gone. Only phrases from a fixed list can ever appear |
| Only you can read what it makes | Every file is saved readable only by you |
| You can delete it | Everything it makes is in `~/agents-wrapped` |

There is a [test for each of these](tests/wrapped.test.mjs). It builds a pretend home folder with every agent in it, hides a secret word in every private place, plants fake API keys, tokens, passwords, a private key and a `.env` line, and checks that none of them comes out and that no history file changes. [SECURITY.md](SECURITY.md) has the full detail, and how to report a problem privately.

The note from Claude near the end is the only text written about you. Claude writes it from the numbers. You can skip it.

## How the numbers work

<details>
<summary>Open</summary>

- **Messages** are what you typed. Commands, tool results and automatic messages don't count.
- **Hours** count every 5 minutes in which you or an agent did something. Two agents at once count once. On days without session files only your messages are known, so the real number is higher.
- **Kinds of work** and **phrases** come from short word lists in [text.mjs](skills/agents-wrapped/scripts/text.mjs).
- **Scrambled words** are common words with all the right letters in the wrong order, like "everyhting".
- **Replies** are steps. One answer from an agent can have many.

</details>

## What's inside

<details>
<summary>Open</summary>

```
skills/agents-wrapped/
  SKILL.md                 what Claude does, step by step
  references/              the import format for other agents
  scripts/
    wrapped.mjs            the command: look, wrap, save
    sources.mjs            Claude Code, git and chat exports
    agents.mjs             every other agent
    text.mjs               turns a prompt into counts
    days.mjs               numbers per day, joining and the diary
    story.mjs              totals, records and what to try
    person.mjs             what makes someone different: personality, own chapters, colours
    page.mjs               puts it all into one safe HTML file
    export.mjs             makes the video and the pictures with a browser that is already there
    icon.mjs               the tab icon, drawn from the person's own year
    demo.mjs               the made up year
  assets/
    strips.js              the 366 strips and every picture they make
    chapters.js            the chapters
    touch.js               how the paper answers, and how the colour pours
    sound.js               the music, made in the browser
    film.js                the video: every frame, the music and the MP4 file
    app.js, style.css      moving around, saving pictures, the look
    icons.json             one set of line icons, for buttons and artwork
    logos.json             the logos of models and agents
    fonts/                 Source Serif 4 and Instrument Sans
docs/                      the website and the demo (`npm run site` rebuilds its artwork)
tests/                     npm test
```

There is nothing to build and there are no dependencies. Run `npm test` after a change. To add an agent, write a reader in `agents.mjs` (most are 10 to 30 lines) and add a sample to `tests/home.mjs`.

If someone's device asks for less motion, the pouring and the springs are switched off. Slower computers get fewer pixels instead of a stutter.

</details>

## Questions

**Which browser do I need?** Any recent one for the story. The video and the pictures need Chrome, Edge, Brave or Chromium somewhere on the computer.

**Can I play it without a mouse?** Yes. Tab to the big button and press Enter: it does each chapter's action, then turns into Next. Every chapter is checked for accessibility on phones and computers, and it respects a device that asks for less motion.

**Can I send the page to someone?** Yes. It is one file with numbers in it, and it has your first name if you gave one. The note near the end is in there too, so read it first.

**How do I update?** In Claude Code, `/plugin marketplace update laxnz`. With skills, `npx skills update`. Your diary stays.

**How do I remove it?** `/plugin uninstall agents-wrapped@laxnz`, then delete the `agents-wrapped` folder in your home folder.

## What's next

You decide. Every idea is a GitHub issue: give the ones you want a thumbs up, and the most wanted get built first.

- **New screens:** plan first, juggler, what it co-wrote, your languages, curious or commanding.
- **Make it yours:** your colours, hide a chapter before you share, any dates, square and wide shapes, a card for your GitHub profile, year over year, work and play, your music, your language.
- **New things:** Duet (compare two people from count only codes), the making of a project, team wrap, a poster, a monthly postcard, a time capsule, your year as a track.

**[Vote on the roadmap](https://github.com/LaXnZ/agents-wrapped/issues?q=is%3Aissue+is%3Aopen+label%3Aroadmap+sort%3Areactions-%2B1-desc)** or [suggest your own](https://github.com/LaXnZ/agents-wrapped/discussions/new?category=ideas).

## Help it along

A star helps other people find it. Beyond that:

- **Have an idea?** Post it as [an idea](https://github.com/LaXnZ/agents-wrapped/discussions/new?category=ideas), or give a thumbs up to one on [the roadmap](https://github.com/LaXnZ/agents-wrapped/issues?q=is%3Aissue+is%3Aopen+label%3Aroadmap+sort%3Areactions-%2B1-desc). The most wanted get built first.
- **Show your year.** Post your card in [Show your year](https://github.com/LaXnZ/agents-wrapped/discussions/new?category=show-and-tell).
- **Agent missing, or a number looks wrong?** [Open an issue](https://github.com/LaXnZ/agents-wrapped/issues/new/choose). There's a form for each.
- **Want to add an agent or a screen yourself?** See [CONTRIBUTING.md](CONTRIBUTING.md).

Never attach your history anywhere. We never need the words.

Made by [LaXnZ](https://laxnz.me).

## Credits

- Fonts: [Source Serif 4](https://github.com/adobe-fonts/source-serif) and [Instrument Sans](https://github.com/Instrument/instrument-sans), both under the SIL Open Font License.
- Logos of models and agents from [Lobe Icons](https://github.com/lobehub/lobe-icons) (MIT). They are only there to say which tool you used, and they belong to their owners.
- [tokscale](https://github.com/junhoyeo/tokscale) was a helpful reference for where different agents keep their history.

An unofficial project made for fun. It isn't connected to Anthropic, Spotify or any of the agents it reads, and their names and logos belong to them.

[MIT License](LICENSE)
