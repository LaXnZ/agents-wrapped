# Helping Agents Wrapped

Thank you for wanting to help. There are four easy ways in:

| You want to | Do this |
|---|---|
| Suggest a new screen or a new thing to make | Post [an idea](https://github.com/LaXnZ/agents-wrapped/discussions/new?category=ideas), or give a thumbs up to one on [the roadmap](https://github.com/LaXnZ/agents-wrapped/issues?q=is%3Aissue+is%3Aopen+label%3Aroadmap+sort%3Areactions-%2B1-desc). The most wanted get built first |
| Show your year | Post your share card in [Show your year](https://github.com/LaXnZ/agents-wrapped/discussions/new?category=show-and-tell) |
| Get your agent read | Open [Add my agent](https://github.com/LaXnZ/agents-wrapped/issues/new?template=1-add-my-agent.yml), or write the reader yourself (below) |
| Report a number that looks wrong | Open [A number looks wrong](https://github.com/LaXnZ/agents-wrapped/issues/new?template=2-numbers-look-wrong.yml) |

## The one rule

**Never share your history.** Not your prompts, session files, the story page or anything from an agent's folder, in an issue, a discussion or a pull request. We never need the words. Counts, dates, agent names and the shape of a record (its keys and types) are enough.

## Adding an agent

Most readers are 10 to 30 lines.

1. Find where the agent keeps its history. Look at its documentation first, then in `~/.<name>`, `~/.config/<name>`, `~/.local/share/<name>`, or on a Mac `~/Library/Application Support/<Name>`.
2. Learn the shape without reading the content: print the keys and types of one record, never the values.
3. Write the reader in `skills/agents-wrapped/scripts/agents.mjs` and add it to `AGENTS`. Look at a reader for a similar format first; several are shared, like `messageLog` or `cline`.
4. Add a sample in the agent's own format to `tests/home.mjs`. Put the word `ZEBRA` in every private place (prompts, file names, project names, paths). The tests check that it never comes out.
5. Run `npm test`. Every test must pass, including the ones that check nothing private leaves and no history file changes.

The reader only ever reads. Open files for reading, open databases read only, and never write inside an agent's folder.

## Adding a screen

Chapters live in `skills/agents-wrapped/assets/chapters.js`. A screen:

- uses only counts from the per day numbers (`scripts/days.mjs`), never words, names or paths,
- asks the person to do something with their hands before Next appears (drag, hold, tear, brush), with a button that does the same for keyboards,
- works with reduced motion, and on a phone,
- can be finished with the keyboard alone (the main button does the action, then turns into Next), and has no accessibility errors in a checker like axe,
- hides itself when the person has no data for it, and says how many days it covers when it needs session files.
- shows only what the numbers can answer. If a claim can't be checked (like a guess about late nights with no earlier year), leave it out rather than guess.

Try it with `npm run demo`, which plays a made up year.

## The terminal setup

When a person runs it in a terminal, `scripts/wrapped.mjs` asks its questions with the helpers in `scripts/ui.mjs` (`text`, `select`, `pick`). Every question needs a default, because without a terminal (an agent, a script, CI) it takes the default and asks nothing.

If you add or move a question, update `tests/terminal.test.mjs`. It answers the setup with real key presses at a pseudo terminal, in a made up home, through `tests/drive.py`. It needs `python3` and skips on Windows.

Anything that changes a setting must ask first, default to no, keep every other setting, and save a copy first, like `scripts/keep.mjs`. The tests check that only that file writes there.

## Words

Plain and short. No hyphens inside sentences, no em dashes. Say "your history", not "telemetry".

## Before a pull request

- `npm test` passes.
- `npm run site` if you changed anything the website shows.
- One change per commit, with a message that says what changed in plain words.
