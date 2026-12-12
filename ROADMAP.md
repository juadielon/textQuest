# textQuest roadmap

This roadmap shows the intended order of work. It has no delivery dates.
Features stay marked as planned until they are built and checked.

## Goal

Make a text adventure game that builds replayable, shareable adventures from
authored content and game rules. It must work without an LLM at runtime, and
all development tools must run in Docker.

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
The lint dependency patch for
[issue #72](https://github.com/juadielon/textQuest/issues/72) uses
version-scoped minimatch overrides and regression checks, pending an upstream
dependency update. It does not change adventure generation or player saves.

### 3. Repeatable adventures and sharing

**Status:** In progress — adventure settings and share words merged in
[pull request #11](https://github.com/juadielon/textQuest/pull/11)
([issue #3](https://github.com/juadielon/textQuest/issues/3)). Follow-up fixes merged:
exact large-count picks in [pull request #17](https://github.com/juadielon/textQuest/pull/17) and pinned
share-word lists in [pull request #18](https://github.com/juadielon/textQuest/pull/18).

**Outcome:** A shared game code recreates the same starting adventure. The
creator's personal progress stays in their own save.

**Depends on:** Milestone 2.

The first step provides adventure settings (seed, length and genre) and
two-word share words such as `silverlantern`, with unit tests. The start
screen ([issue #41](https://github.com/juadielon/textQuest/issues/41)) opens
play for new adventures or share words, and play shows the share word
([issue #54](https://github.com/juadielon/textQuest/issues/54)).
Play also shows the selected plot's readable title beside the share word
([issue #81](https://github.com/juadielon/textQuest/issues/81)).
Names containing a hidden name or alias use a generic genre title instead.
Titles can repeat, so only the share word identifies the exact starting adventure.
The settings generate
repeatable engine worlds ([issue #31](https://github.com/juadielon/textQuest/issues/31)),
implemented in [pull request #35](https://github.com/juadielon/textQuest/pull/35).
[Issue #40](https://github.com/juadielon/textQuest/issues/40) extends this to the
cosy mystery and science fiction genres.
New adventures now use deterministic seeded placement
([issue #51](https://github.com/juadielon/textQuest/issues/51)).
Share words recreate the same starting world.
Exhaustive share-word round-trip tests and browser saving and resuming are implemented.
Shareable links ([issue #80](https://github.com/juadielon/textQuest/issues/80))
now open the exact starting adventure without player progress.
They keep the hosting sub-path and report invalid or unsupported words through
the start screen. A labelled link field, clipboard feedback and a normal
new-tab link keep sharing usable when clipboard access is unavailable.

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
data. The light fantasy pack is implemented
in [pull request #30](https://github.com/juadielon/textQuest/pull/30).
The pack includes three plot dependency graphs, four puzzle
families, short/medium/long selections, optional route choices and endings.
Unit tests check the authored plans against the world model and winnability
checker. Deterministic light fantasy world generation is implemented for
[issue #31](https://github.com/juadielon/textQuest/issues/31) in
[pull request #35](https://github.com/juadielon/textQuest/pull/35). The seed chooses a plot, and length selects
its fixed 8/16/24-place and 4/8/12-required-step plan. Tests cover all nine
plot/length combinations, optional routes, winnability and repeatability.
The world contains engine rules, not rendered story text or player progress.
These engine worlds can be played in the browser with the matching pack's
names and story text; the browser resolves prose references only after an
entity is discovered.
The science fiction pack ([issue #33](https://github.com/juadielon/textQuest/issues/33))
and the cosy mystery pack
([issue #32](https://github.com/juadielon/textQuest/issues/32)) follow the same
format and checks. The generator builds worlds from both
([issue #40](https://github.com/juadielon/textQuest/issues/40)), with the same
tests and pinned worlds for each genre. Commands run through the play module.
The browser screen shows matching pack names and story text, resolving
references only after the player discovers the entity.
Seeded item and clue placement
([issue #51](https://github.com/juadielon/textQuest/issues/51)) is now playable
using the final matching wording prepared in
[pull request #63](https://github.com/juadielon/textQuest/pull/63).
Its complete content, word lists and representative worlds are pinned
separately. Representative legacy seeds at every genre and length remain
covered for deterministic regeneration, share round trips and winnability.
Short and medium worlds are checked with and without optional steps; long
worlds use the bounded required-step route because full optional-route search
is combinatorial. Places, routes and prose are still authored, not unique for
every seed. The browser uses the released authored names and prose.
Saves keep an ID or content-name replay mode for every command.
Released generated worlds only add progress. World rules and checks for
mutually exclusive choices and early win or failure endings
are prepared ([issue #79](https://github.com/juadielon/textQuest/issues/79)),
building on [pull request #89](https://github.com/juadielon/textQuest/pull/89).
Play supports choices and winning endings in those worlds, but no adventure
generates them, and failure endings stay refused until checkpoint recovery
([issue #82](https://github.com/juadielon/textQuest/issues/82)). This play
support is in [pull request #93](https://github.com/juadielon/textQuest/pull/93).

The complete fixed Silver Teapot Scenario bundle is built from
[issue #125](https://github.com/juadielon/textQuest/issues/125) and
[issue #131](https://github.com/juadielon/textQuest/issues/131). Its
separately authored short, medium and long catalogue entries own complete
worlds and stories, causal Adventure proofs and direct share identities.
Longer runs add broader, converging evidence and never move or substitute
content at runtime. Selection validates that every winning route establishes
the Story facts claimed by each Objective and Ending.

The disrupted-event Scenario bundle from
[issue #126](https://github.com/juadielon/textQuest/issues/126) adds complete
short, medium and long Jam-and-Jingles Adventures. They explain the cake
trolley accident, prove why the bandstand crank moved and require explicit
repair and restoration actions. The longer runs add programme, timing and
Character-coordination threads rather than extra unconnected travel.
[Issue #127](https://github.com/juadielon/textQuest/issues/127) adds the
Marmalade Spoon false-accusation Scenario bundle. Its short, medium and long
Adventures have separately authored routes: a compact proof, two converging
evidence threads, and three converging threads. All clear Ada only after the
player explicitly tests Mr Bramble's accusation, recovers the spoon and makes
the fair ruling.

The hidden-motive Bramble Bell Scenario bundle is implemented for
[issue #130](https://github.com/juadielon/textQuest/issues/130). It adds
complete short, medium and long runs. The medium and long plans test separate
motive threads before the evidence converges on the responsible Character,
the reason for the action and an explicit final player action.

The Borrowed Honey Ledger altered-record Scenario bundle from
[issue #129](https://github.com/juadielon/textQuest/issues/129) adds complete
short, medium and long cosy mysteries. Longer runs converge independent
delivery, recipient, route and print records before the player files the
correction. Proof validation also keeps every named Ending entity reachable
and attached to an established Story fact.

Together, these five Scenario bundles provide 15 complete fixed cosy-mystery
Adventures. Genre selection includes a random option, and a random new start
avoids the immediately previous fixed Adventure. Every fixed run has catalogue,
proof, winnability, share, save replay and story-view tests. The pool still
needs one independent blind playtest for each Scenario bundle; the records
and acceptance steps are in
[`docs/playtests/cosy-mystery-pool.md`](docs/playtests/cosy-mystery-pool.md).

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
forms without changing state. A pure play module runs those actions against a
world with turn counting, hints and undo, following the winnability checker's
rules. It can show and accept content-pack names and aliases, and lets the
player talk to people at their place. Hints progress through a gentle nudge,
a clue-direction hint and a final discovered-action hint; they stay optional,
free, undo-safe and spoiler-free. Suggestions and checkpoints are not
implemented; checkpoint recovery is tracked in
[issue #82](https://github.com/juadielon/textQuest/issues/82).

### 6. Saves

**Status:** In progress — save storage wrapper implemented
([issue #34](https://github.com/juadielon/textQuest/issues/34)); saving,
listing, resuming, deleting, exporting and importing in the browser implemented
([issue #43](https://github.com/juadielon/textQuest/issues/43)).

**Outcome:** Players can save several adventures in their browser and export
or import save files. Invalid files and storage errors are reported clearly.

**Depends on:** Milestones 3 and 5.

A save stores the settings, typed commands and one ID/content replay mode per
command. Saves retain mixed histories, including failed commands. Replaying
commands into regenerated worlds is covered by unit tests. Players save during
play, see their saves listed and resume one by replaying its commands. Delete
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
A start screen for new adventures and share words
([issue #41](https://github.com/juadielon/textQuest/issues/41)) is implemented
in [pull request #46](https://github.com/juadielon/textQuest/pull/46).
Players can choose any supported genre or random genre. Random new starts
avoid the immediately previous fixed Adventure when another run is available,
while shares open their exact encoded run
([issue #128](https://github.com/juadielon/textQuest/issues/128)).
The play screen is implemented in
[pull request #52](https://github.com/juadielon/textQuest/pull/52).
Play can be saved, and saves can be listed, resumed, deleted, exported and imported.

**Outcome:** A responsive, accessible browser app brings together adventure
creation, play, clues, inventory, sharing and saves.

**Depends on:** Milestones 2–6.

`renderPlayScreen` generates a world and plays typed commands with a response
log, inventory, found clues, help, hint, undo and an ending. It works by
keyboard, announces responses to screen readers and fits narrow and wide
screens. New adventures and share words open play directly; play shows the
share word and a way back to start. Navigation focuses the new heading.
Returning to start ends the session, and reopening a word starts fresh.
Play also offers an adventure link with accessible copy feedback and manual
copying. Incoming links open fresh play, never a save. Production assets use
relative URLs for static sub-path hosting.
Named characters appear at their authored places, offer keyboard-accessible
conversation topics and answer typed topic aliases without an LLM. Unknown
topics use a safe in-world fallback. Conversation responses stay in the response
log and do not create found-clue entries; undo and replay keep their state
coherent. All three supported genres use the same authored conversation format.
Invalid settings or worlds show the accessible unplayable message; unexpected
errors while opening play are rethrown
([issue #74](https://github.com/juadielon/textQuest/issues/74)).
The play heading uses the selected plot's authored name beside the exact
share word. The play screen shows matching pack names and prose, withholding hidden
references until discovered. The saves screen resumes, deletes, exports and
imports saved adventures, while preserving each command's replay mode.

### 8. Release checks and hosting guide

**Status:** Planned

**Outcome:** Docker checks cover repeatable generation, puzzle solvability,
saves and main browser flows. The README explains how to run and host the
finished static app.

**Depends on:** Milestone 7.

The README explains how to build, preview and host the static app, including
from a sub-path ([issue #49](https://github.com/juadielon/textQuest/issues/49)).
The complete fixed cosy-mystery pool has automated proof, replay, share, save and
winnability coverage. Release acceptance for
[issue #132](https://github.com/juadielon/textQuest/issues/132) remains blocked
on five human blind playtests, one for each Scenario bundle. The checklist is in
[`docs/playtests/cosy-mystery-pool.md`](docs/playtests/cosy-mystery-pool.md).

## Out of scope for launch

- LLM use while playing.
- Accounts, cloud saves or a game server.
- Turn-based combat, health bars or character levelling.
- A promise that every generated story uses wholly original wording.
- Automatic deployment.

## Keeping this roadmap current

Each milestone should have a clear result and its own issues. Link real issues
and pull requests when they exist. Update a milestone when its scope or
verified progress changes. Do not mark it complete until its outcome has been
checked.

Open a focused pull request after each completed logical step, rather than
one pull request for the whole milestone or game. Keep implemented steps
distinct from work that has been merged.
