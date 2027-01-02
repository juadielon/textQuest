# textQuest

textQuest is a text adventure game you play in a web browser. Choose an
authored story, explore by typing commands, find items and clues, and solve a
puzzle. The game is still in development.

Adventures are built from written content and game rules. They do not use AI
to generate the story while you play.

The current release contains one privately identified crime mystery with
spoiler-safe card metadata. Its Places, Clues, Characters, tasks and Ending are
authored and deterministic.

## Playing

1. Select the story card and start the exact catalogue entry. The story card
   shows its title, spoiler-free description, genre and qualitative length.
2. Type a command in **What do you do?** and press Enter. Try `look` for a
   concise recap of visible targets, Characters and exits, `go` followed by a
   place's name to move, or `take the recording`. Curated forms such as
   `read the Duty log`, `listen to the voice note`, `look at the locker photo`,
   `compare the service key tag with the Duty log`,
   `ask Nia about tonight's handover`, `return X to a stand`, `ring X`,
   `show or present X to a Character`, and `use X with Y` use the same
   deterministic game rules. These examples are authored grammar, not
   open-ended language understanding. Use `return to X` or `go back to X` to
   revisit a discovered Place. Carried equipment can be prepared by naming
   the two discovered items in a natural command such as `load X into Y`. The
   prepared item can then be used on its intended target. Discovered
   Characters accept a unique first name, their full name or an authored
   alias. `check`, `grab`, `speak` and `travel` are also accepted. A single-character
   typo in a name of at least four letters, digits or spaces can match one
   discovered target; if several match, the game asks which one you mean.
   Type `talk` to speak to the only Character present, or `talk to` followed by
   a discovered name when several Characters are present. The Character's
   opening response appears first. The available story topics then appear as
   buttons and are replaced as the Conversation advances.
   Present room documents can be read in place. Carried takeable items can be
   read anywhere. Discovered evidence records can be reread with `read`.
   A takeable readable item must be carried first. A record attached to a
   physical source cannot be read by its record name until that source is
   inspected. Comparing a record with itself does not advance the story.
   Visible room details described by the Adventure can be examined by `look at`,
   `examine` or `inspect`. Use the names shown in the game.
3. Type `help` for more commands, `hint` for one of three optional hint stages,
   `inventory` to see what you are carrying, or `undo` to go back a turn. The
   Last Broadcast has five required Item chains
   in one fixed sequence: prepare a source rubbing, play the recovered
   recording, preserve the rail fibre, compare the key tag with the Duty log,
   and compare the altered payment sheet with its clean original. Each result
   opens the next useful investigation step, while optional flavour remains
   separate from Required proof. Major Clues and testimony give different
   Characters plausible reasons to come under suspicion, while the complete
   proof still leaves only one explanation.

Optional discoveries sit alongside the main investigation. The first arrival
uses full scene prose; later arrival and `look` responses stay concise. They
list visible room targets, Characters and exits without recording physical
evidence. The `inventory` command reports physical items. The compact **Carried items**
drawer lists those items only. The Evidence notebook is one carried item. While
it is carried, **Evidence recorded** appears beneath it and lists discovered
records currently in the notebook. Discoveries made before taking it appear
once it is carried. If the notebook is absent, those records remain internal
and the subsection stays hidden. A separate **Confirmed case facts** section
lists only Story facts the player has proved; it does not show People, pending
questions, hidden claims or action hints. A newly found Clue is
announced in the response with its source when one was inspected. Repeated
visits and finding it again after undo do not announce it as new. Taking a
readable item keeps its contents closed. Type `read` or `look at` to read a
carried item, a present fixed document or a discovered record. A Recorded voice
note is a cassette: carry it, place or use it on the Tape recorder, then
listen to the authored warning. The older `voice recorder`, `listening machine`
and `listening device` names remain aliases. Portable physical evidence is
taken and examined to reveal records; carrying it is not a read. Player-facing
clock evidence uses `am` and `pm`, preserving authored seconds. The notebook
has no per-record read buttons. Use `use` to apply an item, not to read it.
Successful comparisons show their concrete authored result in the response
before it is announced. The winnability checker models real `read`, `use` and
`compare` actions; merely carrying records or reading a notebook does not
complete a corroborating comparison. Scene prose and `look` stop listing a
takeable physical item after it moves to carried inventory. The
**Places** map shows every visited Place and the current Place's directly
reachable open frontier. Arrows show the direction of travel; the layout is
schematic, not a compass. Select Travel here for a visited destination or
Explore here for a frontier Place. Locked routes and hidden or unreachable
Places stay off the map.
Each Hint stage adds detail: first the next unanswered case question and the
facts already confirmed, then a useful discovered Item, Clue, Character or
Place, and finally one exact action that works in the current state. Hints
never choose an Ending or a responsible Character for the player.
Repeated Hints cycle through those stages without changing progress. Clues are
recorded evidence, not takeable room objects.

The screens have keyboard controls and announce new responses to screen
readers. Opening, arrival and command-response body text uses the same size and
line height. The replacement visual world is a late-night transmission log:
the story and command lead, with the carried-items panel, map, save and recovery held
as quieter field notes. Travel here is clearly styled as an action, while
Current and Visited remain statuses. The completed issue #174 wide and narrow
manual visual record is in
[`docs/playtests/issue-174-visual-acceptance.md`](docs/playtests/issue-174-visual-acceptance.md).
A real screen-reader pass was unavailable and is not claimed.

### What's unfinished

The start screen now uses the one-story, title-selected catalogue boundary
with spoiler-safe metadata. Genre, length, random and public sharing controls
have been retired.

The play screen shows the authored names and story text. References
to hidden places, people, items and clues stay generic until they are
discovered. Named characters offer authored conversation topics and answer typed
topic aliases; unknown topics receive a safe in-world response without changing the saved command history. Topic
buttons appear after the opening response, use story labels and replace
themselves as the Conversation advances. Ordinary topics disappear after they
are answered; asking again says they were already discussed without changing
progress, including after leaving and returning to the Character. Consequential
choices still follow their authored one-time rules.
Conversation text stays in the
response log and does not add found clues. Successful puzzle
completions and the authored Ending also appear in that log. The current
location, history and command box form one play workspace, with the Ending in
a labelled section. Every successful and failed Accusation uses the same
semantic newspaper article: a publication masthead, headline, byline and
labelled article sections in a responsive two-column layout on wide screens
and a single reading column on narrow screens. Unknown commands and names suggest nearby visible actions
or discovered names. Failed commands remain in the input so they can be
corrected; they do not enter the saved history. Accepted commands are saved
automatically in this browser. An irreversible authored choice creates a
recovery point first. **Recovery points** keeps the history visible and offers
**Restore latest recovery point** as a keyboard-accessible button. The command
also replays from a save.
Hand-built worlds support mutually exclusive choices and recoverable endings.
The private story uses connected, consequential Character Conversation
choices. They change disclosed testimony, later prose and Ending tone while
keeping the same responsible Character, proof and Objective. Conversation
testimony appears only in the narration log. Showing available evidence gets
an authored Character account even when it does not advance the case.
Comparisons describe physical evidence as physical evidence, and the live
scene stops describing carried objects as though they remain in place. Older
typed topic aliases still work. Successful typed wording stays exact in the
visible log and accepted save history, with the existing spoiler-safe hiding
applied before it is rendered. An automated first-player command-loop playtest
completed the
case from rendered, player-visible evidence and recorded a Revise result for
visible topic selection and ending-prose friction. Its
[spoiler-free record](docs/playtests/independent-first-player-2026-12-28.md)
documents the simulation and follow-up fixes. This does not replace the
independent human acceptance playtest. A later
[maintainer feedback record](docs/playtests/maintainer-feedback-2026-12-29.md)
covers discovery, dialogue and interaction friction found during deployed
browser play. Release acceptance still needs that
human playtest and the required check with a real screen reader.
The Interview room gathers all five Suspects. The player can click or type
these choices:

- `Accuse Nia Bell, the producer`
- `Accuse Ivo Hart, the engineer`
- `Accuse Mara Fen, the journalist`
- `Accuse Owen Reed, the accountant`
- `Accuse Edie Moss, the caretaker`

Each choice shows a full name and role. It does not reveal which Character is
responsible. The responsible Accusation wins only when every part of the
Required proof is present. Any other Accusation ends in a distinct recoverable
newspaper article. A responsible Accusation without the Required proof does
the same.

Every Accusation creates a recovery point. A successful Accusation can be
undone. A failure waits for the player to choose **Restore**. Every Ending
uses the same proven facts and the same replayable command history. There is
no turn-based combat.

This fair-play integration does not change autosave ownership rules or solve
the live-deployment mismatch between an already running build and later
releases.

Parser suggestions preserve the attempted action and target kind. Each one is a
complete command built from discovered targets and verified against the current
play state before it is shown. A suggestion never requires a missing
prerequisite or an Item the player does not hold. Failed input stays editable
and is not saved. For example, after `take Duty log` is refused, the fixed
response can offer `Try: examine Duty log.` because that command works here at
once. The suggestion repairs that refused command; type `hint` instead when you
want optional help choosing the next case action.

The play screen's heading is a readable story title, based on the selected
plot's authored name ([issue #81](https://github.com/juadielon/textQuest/issues/81)).
If the name contains a hidden name or alias, it uses a generic genre title instead.
It stays the same throughout the run without revealing hidden discoveries.
An unplayable story keeps the fallback heading "Your adventure". Public story
IDs, share words and Adventure links are not part of this release.

## Saving and resuming

After the first accepted command, progress saves automatically in this
browser. Each later accepted command, including undo, updates that run. Failed
commands stay in the command field and do not change the save. If storage
cannot save, the message on the play screen explains the problem and you can
keep playing without losing the current screen.

The play screen shows a compact **Autosave on** or **Autosave off** control and
beside it, an equally sized **Back to start** control. It only displays save
text when an operation fails. The setting is kept in this browser. With
autosave off, progress continues in memory without being saved. Turning it on
again saves the current run. A new run starts with the story title as its name.
Naming, export, import and deletion stay on **Your saves**. The empty Saves
screen has no Delete all control or confirmation. To continue
later, open **Your saves** on the start screen and select
**Resume**. Returning to the start screen ends the current play session.

Saves stay in that browser for that site; they are not uploaded to an
account. The save's private story identity must still exist when it is
loaded. Old catalogue and development saves are not accepted. Clearing browser data can remove them. Use **Export** in
**Your saves** to download a `.json` file as a backup, and **Import save** to
add it to another browser. Importing creates a new save without replacing
existing ones. A save file contains your commands and progress, so share it
only if you want the recipient to see them. You can delete one save after
confirming, or use **Delete all saves** and confirm the whole set.

To keep tabs from overwriting one another, textQuest uses a browser feature
called Web Locks. If it is unavailable, every save creates a new copy and
the game cannot delete saves. This means each autosave may create another
copy. For normal updates and deletion, use a browser
that supports Web Locks on an HTTPS address or on localhost. If another tab
changes or deletes a save you are playing, you will see a warning on the next
autosave. The game will not overwrite the other tab's save. Keep playing after
the warning to save the current progress as a new run.

Very long adventures have a limit of 10,000 typed commands and a limit on
save size. If a command would exceed a limit, the game rejects it but lets
you save your existing progress. A shorter command may fit the size limit.

**Your saves** also shows **Last played** and **Last saved** times, with the
most recently played save first. Last played is stored separately from save
progress: Resume and commands update it without changing saved commands,
deletion checks or exported files. A later Last played time means the save was
resumed or played after its last save; it does not show whether that play was
saved. Older saves and saves with missing or damaged times show **Not
recorded**. If the browser cannot read the separate time, it is labelled
unavailable; Last saved is never used as a substitute. Tracking problems do
not stop play. Without Web Locks, play times are not recorded.

## How it works

The title-selected story card opens one exact catalogue entry. The entry has a
private stable ID used by saves, not by a public link or selection token.

The game tracks your commands, location and discoveries. A save holds the
starting details and the commands you entered. When you resume, the game
recreates the adventure and replays those commands to restore your progress.
Each saved command is replayed with the current named-world parser, including
its authored aliases and safe spelling recovery.

The five-chain revision has a new private story ID because old same-title
saves cannot reproduce the new required investigation. Those old saves are
rejected rather than replayed into a different run.

The world rules support mutually exclusive choices and early endings.
The play engine supports these choices, winning endings and recoverable
failure endings in hand-built worlds and the current private story.
Consequential Conversation topics use the same deterministic choice steps as
other choices. Ordinary choices still use undo. Irreversible choices keep a
recovery history through later undo, save and replay. The private story's
connected investigation choices can change testimony, later prose and treatment
without changing its proof. Successful commands retain the player's typed
words in the accepted history, so replay follows the same deterministic
grammar without exposing an undiscovered Character.
Choices appear only when they are available and do not reveal
hidden outcomes or puzzle answers. The final Hint can name a currently
available Conversation choice only after the checker finds a winning
continuation; it does not predict the outcome or reveal a hidden branch.
Restoring only changes the current run and uses the normal save-conflict checks,
so a run changed in another tab is never silently overwritten.
A save retains the private story ID and command history. Old development
words, old catalogue saves and commands outside the first release's strict
current parser have no compatibility path. The current story is collected in
`src/story-catalogue.ts`. Proof
validation rejects a winning route that does not establish its Objective and
Ending claims, or an ordinary action that leaves a Blocked state with no
winning continuation. It also rejects Ending prose that differs from the
proof-linked parts and Ending names that are not reachable and backed by a
Story fact.

The project is written in TypeScript. Vite turns it into the HTML, CSS and
JavaScript files used by the browser. Authored content is collected through
`src/story-catalogue.ts`.
Command handling and play are in `src/engine/`. The browser screens and save
storage are also in `src/`. Docker supplies the development and build tools;
an optional production container serves the finished files with nginx.

## Run locally

You need Docker with Linux containers and Docker Compose, plus a web browser.
You need Git if you are cloning the repository. The first setup downloads
container images and dependencies, so it needs an internet connection.

If you do not already have a copy of the project, clone it:

```sh
git clone https://github.com/juadielon/textQuest.git
cd textQuest
```

From the project folder, install or refresh dependencies and start the normal
development server in one command:

```sh
./scripts/dev-docker.sh
```

Open <http://localhost:5173>. Stop the server with `Ctrl+C`. Run `npm ci`
through the wrapper whenever you start; the named npm cache and
`node_modules` volumes are retained between removable one-off containers. You
do not need to install Node.js, npm or the project dependencies on your
computer.

### Run in solution mode

Solution mode enables Reset, Next and Run controls for the fixed Adventure's
winning route. It remains disabled in normal development and production builds.
Install or refresh dependencies and start solution mode with:

```sh
./scripts/dev-solution-docker.sh
```

Open <http://localhost:5173>. Solution mode does not save progress or expose an
automatic save status.

### Run npm commands directly

In a Node.js environment where the project dependencies are already installed,
the public npm interface has four outcomes:

| Outcome | Command |
| --- | --- |
| Normal development | `npm run dev` |
| Solution development | `npm run dev:solution` |
| Normal static build | `npm run build` |
| Solution static build | `npm run build:solution` |

Append a deployment base path once to either build command. For example:

```sh
npm run build -- --base=/textQuest/
```

### Checks

Run the project's tests, linter and build in Docker:

```sh
docker compose run --rm app npm test
docker compose run --rm app npm run lint
docker compose run --rm app npm run build
```

Vitest runs with `maxWorkers: 4` by default and runs test files in parallel.
Tests inside one file stay serial, so a slow file can still leave the other
workers idle. Keep unusually expensive checks in separate test files and reuse
stable fixtures rather than repeating the same search.

If a constrained Docker host requires an exception, override the worker limit
for one run:

```sh
docker compose run --rm app npm test -- --maxWorkers=1
```

The linter checks all TypeScript in `src/`, including tests. It uses
TypeScript 6 because its rules do not yet support TypeScript 7; the build
uses TypeScript 7.

### Validate commit and pull request metadata

Run the metadata validator with the base revision and the issue for the
current change:

```sh
docker compose run --rm app npm run validate:metadata -- \
  --base origin/main --issue 215
```

The command reads local Git data only. It checks every non-merge commit in
`<base>..HEAD`. Each commit must have a Conventional Commit title, a readable
explanatory body, a `Refs: #<issue>` or `Closes #<issue>` line for the supplied
issue, valid UTF-8 text and no literal `\n` or `\r\n` line-separator markers.
It fails without changing the repository when a commit cannot be read.

Pull request validation is optional. Add `--pr-body <path>` and
`--command-evidence <path>` together to check it. The body must reference the
supplied issue with `Refs: #<issue>` or `Closes #<issue>`. Inside `## Checks`,
every checked item must name an exact Docker `npm` command in backticks. The
evidence file must contain an exact `PASS <command>` line for every checked
claim. For example:

```text
PASS docker compose run --rm app npm run lint
PASS docker compose run --rm app npm test
PASS docker compose run --rm app npm run build
```

Unchecked items are not claims, and the validator never fetches a pull
request or guesses which remote checks ran. `npm test` runs the public command
against temporary local Git fixtures.

For [issue #72](https://github.com/juadielon/textQuest/issues/72) and
[issue #202](https://github.com/juadielon/textQuest/issues/202), minimatch
11.0.25 is pinned through overrides scoped to the checked versions of ESLint,
`@eslint/config-array` and `@typescript-eslint/typescript-estree`. Those pinned
upstream releases still declare minimatch 10. There is no global override: a
new or older consumer must be assessed separately. ESLint is pinned to match
its scoped override.
`npm test` also runs the Vitest checks in
`scripts/lint-tooling.test.mjs`, checking every locked minimatch copy and
each actual consumer's installed version, file selection, negated ignores,
nested and dot paths, braces, extglobs and the TypeScript parser service.

The checked consumers use `Minimatch`, `match`, `pattern` and `minimatch()`,
not v11's removed regular-expression or internal APIs. V11 is not a general
drop-in replacement: it changes empty extglob path portions and fixes complex
globstar and Windows path matching. These do not change this project's
Docker-run `src/**/*.ts` selection; representative consumer behaviour was
compared with v10 before applying the overrides. Reassess compatibility when
upgrading these packages or changing lint patterns, run
`docker compose run --rm app npm audit --json`, and remove the overrides when
a supported upstream chain includes the patch.

## Build and host

For a direct npm build, run the normal or solution static-build outcome:

```sh
npm run build
```

The build checks the code and writes the site to `dist/`, replacing that
folder each time. A footer at the bottom of the page shows the build's Git
commit and commit date. Vite first uses `VITE_RELEASE_COMMIT` and
`VITE_RELEASE_DATE` when they are provided. Otherwise it reads the current
`HEAD` and its date from Git. If neither source is available, both values are
deterministically recorded as `unknown`.

Build the production image through the host wrapper:

```sh
./scripts/build-production.sh
```

The wrapper reads only the commit and commit date on the host, including from a
linked worktree, and passes them into Docker. CI can provide the same two
environment values directly. The production Docker context and build stages do
not contain `.git`; Docker does not use Git to build the release assets. This
command builds the production image rather than the host's `dist/` folder.

Restart the development server or rebuild after committing new work. Build and
deployment are two separate steps: create `dist/` first, then run the existing
command for your static host. Upload everything inside `dist/`, keeping
`assets/` beside `index.html`. The game runs in the browser and needs no game
server, database, account or API key. Use HTTPS for the full save experience
when hosting it online.

By default, the same build can be hosted at the root of a site or in a folder
such as `https://example.com/textQuest/`. Serve `index.html` at that address
and keep `assets/` beside it. No special route, query-string handler or
redirect is needed because story selection happens inside the page.

To build specifically for a folder, pass its path with a leading and
trailing slash:

```sh
npm run build -- --base=/textQuest/
```

Upload `dist/` to that folder on the host. This build loads its assets from
`/textQuest/assets/`.

## More information

See the [roadmap](ROADMAP.md) for what is planned, or
[contributing](CONTRIBUTING.md) to help improve textQuest.
