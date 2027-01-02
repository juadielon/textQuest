# textQuest roadmap

This roadmap shows the intended order of work. It has no delivery dates.
Features stay marked as planned until they are built and checked.

## Goal

Make one privately identified, replayable text adventure from authored content
and game rules. It must work without an LLM at runtime, and all development
tools must run in Docker.

## Milestones

### 1. Project rules and overview

**Status:** Done — [issue #1](https://github.com/juadielon/textQuest/issues/1),
[pull request #4](https://github.com/juadielon/textQuest/pull/4). A code review skill was added in
[pull request #7](https://github.com/juadielon/textQuest/pull/7).

**Outcome:** Contributors can understand the project, plan work through
issues, make small Conventional Commits and prepare focused pull requests.
The README and roadmap clearly separate plans from working features.

**Includes:** README, contribution guidance, Copilot instructions, issue
templates and pull request template.

### 2. Docker development setup

**Status:** Done — [issue #2](https://github.com/juadielon/textQuest/issues/2),
[pull request #5](https://github.com/juadielon/textQuest/pull/5). ESLint was added in
[pull request #24](https://github.com/juadielon/textQuest/pull/24).

**Outcome:** Contributors can install project dependencies, run the browser
placeholder, build it and run tests through Docker, without installing
Node.js or npm on the host.

**Depends on:** Milestone 1.

The Docker-based TypeScript and Vite shell, production container and tests
are in place. The start and play screens now use this setup.
The lint dependency patches for
[issue #72](https://github.com/juadielon/textQuest/issues/72) and
[issue #202](https://github.com/juadielon/textQuest/issues/202) use
version-scoped minimatch 11.0.25 overrides and regression checks, pending an
upstream dependency update. They do not change adventure generation or player
saves.

### 3. Repeatable private story selection

**Status:** In progress — the historical adventure settings and share words from
[pull request #11](https://github.com/juadielon/textQuest/pull/11)
([issue #3](https://github.com/juadielon/textQuest/issues/3)). Follow-up fixes merged:
exact large-count picks in [pull request #17](https://github.com/juadielon/textQuest/pull/17) and pinned
share-word lists in [pull request #18](https://github.com/juadielon/textQuest/pull/18).

**Outcome:** A title selection starts the exact private story. Personal
progress stays in the player's own save.

**Depends on:** Milestone 2.

The historical settings and sharing model has been retired. The release model
contains the privately authored story from
[issue #170](https://github.com/juadielon/textQuest/issues/170) and the
title-selected catalogue boundary in
[issue #171](https://github.com/juadielon/textQuest/issues/171). This boundary
uses a private stable story ID and spoiler-safe card metadata without genre,
duration, random or share-word settings. The browser start screen now offers
the exact private story as a card. Save replay tests cover the supported
private-ID path.

### 4. Stories, places and puzzles

**Status:** In progress — world model and winnability checker merged in
[pull request #13](https://github.com/juadielon/textQuest/pull/13)
([issue #12](https://github.com/juadielon/textQuest/issues/12)). A search limit for large
worlds merged in [pull request #22](https://github.com/juadielon/textQuest/pull/22)
([issue #16](https://github.com/juadielon/textQuest/issues/16)). The light fantasy content pack
([issue #26](https://github.com/juadielon/textQuest/issues/26)) is implemented in
[pull request #30](https://github.com/juadielon/textQuest/pull/30).

**Outcome:** Adventures have connected places, story goals, clues, items and
several kinds of solvable puzzles. The player can find optional details and
make choices that change routes or endings.

**Depends on:** Milestone 3.

The first step provides plain data and a pure route search, checked
against hand-built worlds. Puzzle solutions are separate from discoverable
data. The winnability search models actual read, use and compare actions.
Carrying evidence alone cannot complete a corroborating comparison, while
real action routes remain reachable. Portable physical evidence is taken and
examined to reveal records. Player-facing times use `am` and `pm`. Earlier
generated packs and placement work remain part of project history, but
they are not a live product path. The current release pool is fixed authored
content: every selected world is complete before play starts, and item and Clue
placement cannot vary at runtime. The browser resolves names and story text
from that selected pack after an entity is discovered. Saves keep the command
history and replay it through the current private-story parser.

World rules and checks for mutually exclusive choices and early win or failure endings
are prepared ([issue #79](https://github.com/juadielon/textQuest/issues/79)),
building on [pull request #89](https://github.com/juadielon/textQuest/pull/89).
Play supports choices and winning endings in those worlds. Failure endings stay
refused until checkpoint recovery
([issue #82](https://github.com/juadielon/textQuest/issues/82)). This play
support is in [pull request #93](https://github.com/juadielon/textQuest/pull/93).
Conversation choices change testimony, scene prose and Ending treatment
without changing the Required proof. The Interview room offers five
Accusations. Each button and typed label uses the Character's full name and
role.

Only the responsible Accusation with every part of the Required proof wins.
Every other Accusation becomes a distinct recoverable newspaper failure. A
responsible Accusation without full proof also fails. Restore returns the
player to the decision. Catalogue and proof checks keep each required Story
fact reachable and link every Ending claim to supporting facts.
Historical generated packs and the former multi-length scenario bundles are
retired from product data and the production entry point.

### 5. Commands and recovery

**Status:** In progress — pure typed command parser
([issue #27](https://github.com/juadielon/textQuest/issues/27)) is implemented in
[pull request #29](https://github.com/juadielon/textQuest/pull/29). Running parsed
commands against a world ([issue #36](https://github.com/juadielon/textQuest/issues/36)) is implemented
in [pull request #42](https://github.com/juadielon/textQuest/pull/42).

**Outcome:** Players can act through typed commands with suggestions, request
hints, undo actions and return to checkpoints. Occasional non-graphic violent
choices can change the story; there is no turn-based combat system.

**Depends on:** Milestones 3 and 4.

The parser returns structured actions or clear errors using only discovered
names supplied by its caller. It handles the planned verbs and common short
forms without changing state. It also accepts natural pickup, conversation,
evidence presentation, comparison, Place return, item return, ring, place and
`use ... with ...` forms. The private story also includes one deterministic
five-chain investigation sequence, with clear blocked-item feedback, useful
Hints, Undo and save replay through the same Step state. Every Item chain is a
required part of the case, and the sequence mixes carried-item combinations
with use of carried items on fixed station targets. The five-chain Clues and
Character testimony now spread plausible suspicion across the full cast
without naming an early sole culprit. Complete proof still resolves one
Character, while the fixed story identity, replay path and consequential
Conversation rules remain unchanged. Discovered
Characters accept unique first names, full names and authored aliases, while
meaningful visible room details can use `look at`, `examine` or `inspect`.
Unknown names and unsupported commands offer recovery using the current
authored prompt and currently discovered targets. Unique one-character name
typos can resolve to discovered targets; ambiguous matches ask the player to
choose. Failed input stays in the command field and out of new saved histories.
Successful commands retain the player's exact typed wording in rendered and
accepted save history, subject to spoiler-safe rendering. Current-schema saves
replay their accepted commands through the current private-story parser.
Parser suggestions keep the attempted action and target kind, use only
discovered targets, and are verified as executable from the unchanged
PlayState before display.
The visible cassette target is Tape recorder, while `voice recorder`,
`listening machine` and `listening device` remain accepted aliases.
Retired save schemas and old catalogue saves are
rejected rather than supported through a compatibility mode. A pure play
module runs those actions against a world with turn counting, hints and undo,
following the winnability checker's rules. It can show and accept content-pack
names and aliases, and lets the player talk to people at their place. Hint
stages now state the next unanswered case question, point to a useful
discovered Item, Clue, Character or Place, then give one exact command that
works from the current state without choosing an Ending. Asking again cycles
those useful stages. Hints stay optional, free, undo-safe and spoiler-free. The
play screen keeps Story progress in authored narration rather than presenting
open questions or established-fact checklists. Authored irreversible choices and failure
endings create recovery
points before their state change. The play screen keeps those points visible
and offers an explicit restore control; command replay, undo and local saves
retain the history. Restoring uses the existing checked-save path, so another
tab's changed run is not overwritten. This work is tracked in
[issue #82](https://github.com/juadielon/textQuest/issues/82).
The #212 acceptance seam excludes autosave ownership changes and the mismatch
between a deployed build and later live releases.

### 6. Saves

**Status:** In progress — save storage wrapper implemented
([issue #34](https://github.com/juadielon/textQuest/issues/34)); saving,
listing, resuming, deleting, exporting and importing in the browser implemented
([issue #43](https://github.com/juadielon/textQuest/issues/43)).

**Outcome:** Players can save several adventures in their browser and export
or import save files. Invalid files and storage errors are reported clearly.

**Depends on:** Milestones 3 and 5.

A save stores the private story ID and typed commands. Replaying commands into
the selected story is covered by unit tests.
Successful commands autosave during play, including undo and restore, while failed
commands leave the save unchanged. Players see their saves listed and resume
one by replaying its commands. Delete
asks first, and unreadable saves are listed and kept. Export downloads a JSON
file. Import validates files and adds a new save without overwriting others;
bad files and storage problems show clear messages. Pre-execution command-count
and serialised-size checks reject commands or undo that would exceed save
limits without changing play state.
The list shows Last played and Last saved, most recently played first. Last
played is kept in separate browser metadata, so Resume and play never change
stored progress or exported files.

### 7. Browser game

**Status:** In progress — start and play screens are connected
([issue #54](https://github.com/juadielon/textQuest/issues/54)); authored
names and prose are implemented for
[issue #56](https://github.com/juadielon/textQuest/issues/56).
The historical start screen for new adventures and share words
([issue #41](https://github.com/juadielon/textQuest/issues/41)) is implemented
in [pull request #46](https://github.com/juadielon/textQuest/pull/46).
is now retired. The active screen presents the available story as a card
without genre, length, random or sharing controls.
The play screen is implemented in
[pull request #52](https://github.com/juadielon/textQuest/pull/52).
Play saves automatically, and saves can be listed, resumed, deleted, exported and imported.

**Outcome:** A responsive, accessible browser app brings together story
selection, play, clues, inventory and saves.

**Depends on:** Milestones 2–6.

`renderPlayScreen` starts the selected story and plays typed commands with one
newest-first response log, one carried-items panel, help, hint, undo and an ending. It
works by
keyboard, announces responses to screen readers and fits narrow and wide
screens. A story card opens play directly, with a way back to start.
Navigation focuses the new heading. Returning to start ends the session.
Production assets use
relative URLs for static sub-path hosting.
Named characters appear at their authored places, offer keyboard-accessible
conversation topics and answer typed topic aliases without an LLM. Unknown
topics use a safe in-world fallback without entering command history.
Conversations start with the Character's opening response before showing story
topic controls. Those controls replace themselves as pure topics are used, and
clicked choices follow the same action as typed aliases. Conversation responses
stay in the response log and do not create found-clue entries; undo and replay
keep their state coherent. The private story's consequential topics use the
same controls and are recorded as normal mutually exclusive choices. People
testimony stays in the narration log rather than a separate People panel. Scene prose and Ending tone
update from the same saved PlayState, without showing scores, predictions or
hidden branch names. Replayed command history records the canonical
spoiler-safe topic label.
Puzzle completions and the authored Ending are appended to the response log.
The current location, history and command form share one workspace, with a
separately labelled Ending. The private story presents that Ending as a
newspaper article with a distinct publication line, headline, byline and short
paragraphs. The sidebar has no People involved or pending
Story-fact panel. One **Carried items** drawer lists physical items and nests
**Evidence recorded** under a carried notebook item. A **Confirmed case facts**
subsection lists only facts already proved by completed evidence, while
pending questions and next actions remain hidden. Evidence records are not
shown as carried objects and remain hidden without that notebook.
Newly found Clues
are announced in the command response with their authored names, including
after save replay, while revisits do not announce them again.
The Places map uses a compact coordinate graph for visited Places and the
current Place's open, directly reachable frontier, with complete labels and
keyboard-accessible Travel here and Explore here actions using the normal
command path. Current and Visited remain non-action statuses.
Undo and save replay restore the map without changing the save format
([issue #148](https://github.com/juadielon/textQuest/issues/148)).
Invalid settings or worlds show the accessible unplayable message; unexpected
errors while opening play are rethrown
([issue #74](https://github.com/juadielon/textQuest/issues/74)).
Taking a readable item keeps its contents closed. Its authored text opens with
`read` or `look at`; takeable items must be carried first. Attached records
must be found by inspecting their physical source, and identical comparison
operands leave state unchanged. Discovered records use the same command. Ordinary items
retain their concise take response. These responses use the same live
announcement and save replay as other commands.
The play heading uses the selected plot's authored name. The play screen shows
matching pack names and prose, withholding hidden
references until discovered. The saves screen resumes, deletes, exports and
imports saved adventures using the current command grammar. Issue
#174 replaces the old multi-panel shell with one Experience-focused visual
world: the story card, current scene and command field lead, while notebook
evidence, map, saves and recovery remain secondary. Opening, arrival and
command responses share narration typography, and comparisons show their
concrete result before announcement. The mobile layout keeps the command,
Carried items, nested **Evidence recorded**, map, autosave and recovery
controls usable. The Saves screen keeps the guarded Delete all action, and
the Autosave switch persists in the browser. Keyboard semantics and unit
coverage are verified. Manual start, play, Conversation/failure and save
checks are recorded in
[`docs/playtests/issue-174-visual-acceptance.md`](docs/playtests/issue-174-visual-acceptance.md).
The wide and narrow visual matrix, including Ending and recovery, is now
complete. A real screen-reader pass was unavailable and is not a blocker for
issue #174.

### 8. Release checks and hosting guide

**Status:** In progress — the historical fixed-catalogue checks are being
replaced by private-story release coverage.

**Outcome:** Docker checks cover repeatable generation, puzzle solvability,
saves and main browser flows. The README explains how to run and host the
finished static app.

**Depends on:** Milestone 7.

The README explains how to build, preview and host the static app, including
from a sub-path ([issue #49](https://github.com/juadielon/textQuest/issues/49)).
[Issue #215](https://github.com/juadielon/textQuest/issues/215) adds a working
local commit and pull request metadata validator. It uses only explicit local
Git, pull request body and command-evidence input, with fixture tests in the
normal test command. Docker lint, tests and build checks pass.
Development starts and non-Docker builds read the current Git `HEAD` and show
its short commit ID and commit date in a page footer. Production Docker builds
receive only those two values from the host or CI, without copying `.git`; when
release metadata is unavailable, the build records deterministic `unknown`
values.
The private story has proof, replay, save and winnability coverage. Its
catalogue and save boundaries reject retired IDs, sharing data and old
settings. A real screen reader check is still needed. Generated development
stories, shares and saves remain unsupported product paths, as recorded by
the accepted fixed-catalogue decision in
[`docs/adr/0001-fixed-authored-adventure-catalogue.md`](docs/adr/0001-fixed-authored-adventure-catalogue.md).
The automated first-player command-loop playtest reaches the Ending and explains
the case from rendered, player-visible evidence. It recorded a Revise result
for typed topic selection and ending prose; the
[spoiler-free record](docs/playtests/independent-first-player-2026-12-28.md)
includes the follow-up fixes. This simulation does not replace the independent
human blind playtest. The later
[maintainer feedback record](docs/playtests/maintainer-feedback-2026-12-29.md)
captures discovery, dialogue and interaction problems found in deployed
browser play and their follow-up. Release acceptance still needs that human playtest and
the real screen-reader check required by the one-story specification.

## Out of scope for launch

- LLM use while playing.
- Accounts, cloud saves or a game server.
- Turn-based combat, health bars or character levelling.
- Runtime story generation.
- Automatic deployment.

## Keeping this roadmap current

Each milestone should have a clear result and its own issues. Link real issues
and pull requests when they exist. Update a milestone when its scope or
verified progress changes. Do not mark it complete until its outcome has been
checked.

Follow the
[pull request policy](docs/agents/pull-request-policy.md) when splitting
logical steps or using an intentionally designed integration pull request.
Keep implemented steps distinct from work that has been merged.
