# Changelog

Every release of Agents Wrapped. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/): a new chapter or option is a minor version, a fix is a patch.

## [1.17.3] - 2026-12-05

### Fixed
- Website on phones: the swipe rows in One run makes three things and New lately show a whole card and its title on one screen, inset from the edge, and the video card's sound button fits its card.

## [1.17.2] - 2026-12-05

### Changed
- Website: the hero's command is a small terminal window beside the words, with the facts as a plain row; the star button's ring fills toward the next milestone, with a paper card that explains it; a full screen menu on phones; What's new shows short release titles; the roadmap heading says the whole roadmap is built; Copy buttons fill with gold on hover.
- Website on phones: One run makes three things swipes sideways, and commands stay on one line.

### Removed
- The website's Who helped column and the contributor photos behind it.

## [1.17.1] - 2026-12-05

### Fixed
- The setup's text questions always say what Enter does: keep what is filled in, or skip when the answer is empty and optional. Optional paths show a greyed example, and a skipped one says skipped.
- The history questions are clearly about your history (where your export is, where the copied .claude folder is), and the save question shows the exact folder it will make.
- Every option in a list shows its detail, not only the highlighted one. Found commits and added exports get a tick like the rest.

## [1.17.0] - 2026-12-05

### Added
- **A setup in the terminal.** Run by a person, it asks before making anything: your first name (from git, editable), older history to add, the music, which part of your history (only years with messages), which agents to include, and where to save. It draws your real year in the terminal, then asks Make my wrap or Stop here. Bars fill in place, and it ends with a list of what was made. Run by an agent, it asks nothing, as before.
- **Keep sessions longer, if you say yes.** Claude Code deletes sessions after 30 days. The setup offers 400 days instead (`--keep-sessions` does it without asking). It changes only `cleanupPeriodDays` in your own settings.json, keeps every other setting and saves a copy first.
- **Older history in the setup:** commits made with Claude, a claude.ai or ChatGPT export, or a .claude folder from a backup or another computer.
- **A diary that fills itself in** after each Claude Code session, for plugin users who switch it on. Numbers only, at most once a day. `--no-auto-diary` switches it off.
- Your wrap is saved to a folder on your Desktop by default. The diary stays in ~/agents-wrapped.

### Changed
- **Your year as a book:** the open book fits, with an inside cover and a contents page whose page numbers are real message counts.
- **Your receipt:** till paper from a slot, straight sides, a torn edge, a bold total, and a barcode of every day of the year.
- **Your languages:** a loom with one labelled bundle per language and its share.
- **Juggler:** a real cascade between two hands, balls sized by the shares of your biggest projects.
- **Then and now:** both months on screen, labelled.
- **Time capsule:** each guess is checked against the year only when the numbers can answer it, with what really happened below.
- README, SKILL.md, SECURITY.md and the website say plainly the one setting it can change, and only with a yes.

## [1.16.1] - 2026-12-05

### Fixed
- Your coding age: picking a guess no longer skips counting the rings.

### Changed
- README: a new moving preview with the receipt, the book, the coding age and the see-saw in it.
- The share image matches the website's first screen: the headline over the made up year as a waveform.

## [1.16.0] - 2026-12-05

### Added
- **Your receipt**: a till receipt that prints as you drag. Each Claude model and what it would cost at Anthropic's list prices, then input, output, cache reads, cache writes and the total. Other companies' models are counted, never priced.
- **Your year as a book**: a title from what you did most and when ("Finding Out After Dinner") on a cloth cover in your colours. Open it to a contents page with one part for each quarter, named for what stood out.
- **Your coding age**: guess first, then count the rings of a log. The stage comes from habits that come with practice.
- Your track opens with a rising chord, and the day of your first message rings out.

### Changed
- **Word for word** is a see-saw that their words tip, and **Your longest message** is a coil of words.
- The spark shows your busiest week, since Streak and rest already shows the longest run.
- Your weather leads with sun and doubt; Year over year leads with the change.
- Website: a new hero with the made up year as a waveform you can point at, which bends into the spark as you scroll. The progress line under the header is the same year in miniature.
- README grid: no share card, and see-through gaps for GitHub's dark mode.

### Fixed
- No repeated facts: the manners and "worked all over the place" chapters are never picked when another chapter already tells them.
- Older diary days join cleanly with the new per model token counts.

## [1.15.0] - 2026-12-05

### Added
- **Seasons**: your year in four quarters, opening on the loudest one.
- **Word for word**: for every word you wrote, how many your agents wrote back. Unroll their scroll beside your short note.
- **Your longest message**: one tall column of words, measured in pages of a book.
- **Show, don't tell**: every picture and screenshot you sent, dropped on the table like prints.

### Changed
- README: a centred front page with one grid of every chapter, one table of what a run makes and one table of options.
- Website: the hero plays the real made up year in a phone. Scrolling over it still scrolls the page until you press play.
- `--help` lists every chapter name for `--hide`.

### Fixed
- Saying "not working" is no longer also picked as one of your own chapters, since Things went wrong tells it.

## [1.14.0] - 2026-12-05

### Added
- **Things went wrong**: how often you said "not working" or "try again", and how often your agents said "you're absolutely right". Drag across to strike out the mistakes.
- Every test now runs on each push, on macOS, Windows and Linux with Node 18 and 22.
- Tests for a project story, a month from the diary, a time capsule opened a year later, and square and wide pictures.

### Fixed
- `--project` on Windows: folders are now compared the same way on both sides, ignoring letter case.
- `npm test` works on Node 22.

## [1.13.0] - 2026-12-05

### Added
- **The making of a project**: `--project <folder>` tells the story of one project, even one you have since moved or deleted. Its name never appears.
- **Square and wide pictures**: `--shapes` also makes every chapter at 1080 by 1080 and 1920 by 1080, for feeds, slides and X.

### Changed
- Website: a new hero where real story cards spill out of the parcel, sections that fit the screen, new chapters right after what you get, and no more sound or overlapping label in the header.

## [1.12.0] - 2026-12-05

### Added
- **Your year as a track**: `agents-wrapped-2026-track.wav`, about a minute where every day is a note. Busy days ring higher and louder, days off are rests.
- **Time capsule**: `--capsule` seals up to three guesses. Next year's story opens them, beside what really happened.
- **Your music**: `--music calm`, `bright` or `none`.

## [1.11.0] - 2026-12-05

### Added
- **Your languages**: threads coloured by the kind of file your agents edited, pulled tight into bands. Only file types, never names.

## [1.10.0] - 2026-12-05

### Added
- **A poster to print**: `01-poster.png`, your spark big on cream paper, A4 at print quality.
- **A card for your GitHub profile**: plain SVG with your spark, personality and three numbers. No script, no links.
- **Team wrap**: give `--duet` up to 8 times, and everyone's day becomes rings around yours.
- **Monthly postcard**: `--month 2026-11` for one month's story and card, from the diary too.
- Two chapters: **Work and play** and **Year over year**.
- `--colours 0` to `29` to pick your story's colours yourself.

## [1.9.0] - 2026-12-05

### Added
- **Duet**: every run saves a small code that holds only counts. Swap codes with a friend and add theirs with `--duet`, and your story gets a chapter where your two clocks of the day slide together.
- Four more chapters: **Curious or commanding**, **Plan first**, **Juggler** and **What it co-wrote**.
- `--from` and `--to` make a story for any 7 to 366 days: a sprint, a quarter, a launch.
- `--hide` leaves chapters out of the page, the video and the pictures before you share.
- Website: sound you can turn on, a header that stays and names the part you are in, a progress bar you can click, three facts under the title, and a personality shuffle.

### Security
- A duet code from someone else is checked field by field, so a changed one can't put anything else on your page.

## [1.8.0] - 2026-12-05

### Added
- Five new chapters, each with something to do with your hands:
  - **Your weather**: a sky made from how you wrote. Sun for "perfect", rain for "not working". Only fixed phrases, never your words.
  - **Then and now**: your message from the first month shrinks or grows into the last.
  - **Streak and rest**: light up your longest streak, then flip to your longest break.
  - **Your helpers**: every sub agent you sent, gathered around you until you send them out.
  - **The interrupter**: a reply keeps typing until you stop it.
- A roadmap you vote on: every idea is a GitHub issue, and the most thumbs up get built first.
- Issue forms for ideas, adding an agent, a number that looks wrong, something that broke and sharing your card.
- `SECURITY.md`: what is read, what is never read, what is kept, and how each promise is tested.
- `CONTRIBUTING.md`: how to add an agent or a screen.
- Website: what's next, made with you, five new chapters, help slips beside the questions, a phone menu, and a header that names the part you are in.

### Changed
- The website's safety section now names secrets and code plainly.
- The made up year gets shorter messages through the year, so Then and now has a story to tell.

### Security
- Tests now plant fake API keys, tokens, passwords, a private key, a `.env` line and a code block in every agent's history, and check none of them gets out.
- The no network test covers every script, not only the page.

## [1.7.0] - 2026-12-04

### Added
- Your year in squares: a GitHub style heatmap you colour in yourself, with your strongest weekday.
- The note from Claude is a real letter you open, with your spark on the stamp.
- Real logos for models and agents, and a card pattern for every model family.
- Tips come one at a time, each with its own picture.
- A website with a playable demo.

## [1.6.0] - 2026-12-04

### Added
- Every chapter asks you to do something before the next one opens.
- One run makes three things: the interactive page, a 9:16 video with music, and a picture of every chapter.
- Installing takes one command, with nothing to clone.

[1.17.3]: https://github.com/LaXnZ/agents-wrapped/compare/v1.17.2...v1.17.3
[1.17.2]: https://github.com/LaXnZ/agents-wrapped/compare/v1.17.1...v1.17.2
[1.17.1]: https://github.com/LaXnZ/agents-wrapped/compare/v1.17.0...v1.17.1
[1.17.0]: https://github.com/LaXnZ/agents-wrapped/compare/v1.16.1...v1.17.0
[1.16.1]: https://github.com/LaXnZ/agents-wrapped/compare/v1.16.0...v1.16.1
[1.16.0]: https://github.com/LaXnZ/agents-wrapped/compare/v1.15.0...v1.16.0
[1.15.0]: https://github.com/LaXnZ/agents-wrapped/compare/v1.14.0...v1.15.0
[1.14.0]: https://github.com/LaXnZ/agents-wrapped/compare/v1.13.0...v1.14.0
[1.13.0]: https://github.com/LaXnZ/agents-wrapped/compare/v1.12.0...v1.13.0
[1.12.0]: https://github.com/LaXnZ/agents-wrapped/compare/v1.11.0...v1.12.0
[1.11.0]: https://github.com/LaXnZ/agents-wrapped/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/LaXnZ/agents-wrapped/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/LaXnZ/agents-wrapped/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/LaXnZ/agents-wrapped/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/LaXnZ/agents-wrapped/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/LaXnZ/agents-wrapped/releases/tag/v1.6.0
