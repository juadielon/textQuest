# textQuest

textQuest is a text adventure game you play in a web browser. Choose how
long you want to play, explore by typing commands, find items and clues, and
solve puzzles. The game is still in development.

Adventures are built from written content and game rules. They do not use AI
to generate the story while you play.

Choosing a cosy mystery starts one of 15 complete fixed Adventures. The
**Silver Teapot**, disrupted-event, false-accusation, hidden-motive
**Bramble Bell** and altered-record **Borrowed Honey Ledger** Scenario bundles
each have separate short, medium and long mysteries. Each run has authored
Places, Clues, Characters, tasks and an Ending. Nothing moves or changes
inside a selected run.

## Playing

1. Choose a short, medium or long Adventure. Cosy mystery is available now.
   Light fantasy and science fiction are shown as deferred and cannot be
   selected. Select **Cosy mystery** or **Random genre**, then select
   **Start new adventure**. A random new start avoids the immediately previous
   fixed Adventure when another run is available.
2. Type a command in **What do you do?** and press Enter. Try `look` to see
   where you are, `go` followed by a place's name to move, or `pick up` (or
   `take`) followed by an item's name. Natural forms such as `look at`,
   `ask Mabel about the teapot`, `compare X with Y`, `return X to a stand`,
   `ring X`, `show or present X to a Character`, and `use X with Y` use the same
   deterministic game rules. Use `return to X` or `go back to X` to revisit a
   discovered Place. Discovered Characters accept a unique first name, their
   full name or an authored alias. `check`, `grab`, `speak` and `travel` are
   also accepted. A single-character
   typo in a name of at least four letters, digits or spaces can match one
   discovered target; if several match, the game asks which one you mean.
   Type `talk` to speak to the only Character present, or `talk to` followed by
   a discovered name when several Characters are present. The Character's
   opening response appears first. The available story topics then appear as
   buttons and are replaced as the Conversation advances.
   Visible room details described by the Adventure can be examined by `look at`,
   `examine` or `inspect`. Use the names shown in the game.
3. Type `help` for more commands, `hint` for one of three optional hint stages,
   `inventory` to see what you are carrying, or `undo` to go back a turn.

A short adventure has 8 places and 4 required puzzle steps. A medium one has
16 places and 8 steps; a long one has 24 places and 12 steps. There are also
optional discoveries. The screen shows your inventory, found clues and turn
count. A newly found Clue is announced in the same response and recorded in
**Evidence found**. Repeated visits and finding it again after undo do not
announce it as new. **Open questions** shows spoiler-safe questions until their
supporting Story facts are proved. Proved facts appear alongside them, and
**Things carried** lists held items. Readable items show their text when taken
and keep it under **Things carried** for later review. Use `use` to apply an
item, not to read it. The
**Visited Places** map shows every Place you have visited and the open routes
between them. Arrows show the direction of travel; the layout is schematic,
not a compass. Select a directly reachable Place to travel there, or keep
using typed commands. Unvisited Places and locked routes stay off the map.
Each Hint stage adds detail: first the missing case requirements, then a useful
discovered item, Clue, Character or Place, and finally one valid action.
Repeated Hints cycle through those stages without changing progress. Clues are
recorded evidence, not takeable room objects.

The screens have keyboard controls and announce new responses to screen
readers. They have not yet been checked with a real screen reader.

### What's unfinished

The replacement release model now has one privately identified authored story
and a title-selected catalogue boundary with spoiler-safe metadata. The
current start screen still uses the legacy 15-run catalogue until the focused
retirement and interface migration steps are complete.

The play screen shows the authored names and story text. References
to hidden places, people, items and clues stay generic until they are
discovered. Named characters offer authored conversation topics and answer typed
topic aliases; unknown topics receive a safe in-world response without changing the saved command history. Topic
buttons appear after the opening response, use story labels and replace
themselves as the Conversation advances. Conversation text stays in the
response log and does not add found clues. Successful puzzle
completions and the authored Ending also appear in that log. The current
location, history and command box form one play workspace, with the Ending in
a labelled section. Unknown commands and names suggest nearby visible actions
or discovered names. Failed commands remain in the input so they can be
corrected; they do not enter the saved history. Recovery checkpoints are still
planned.
The 15-run cosy-mystery pool still needs one independent blind playtest per
Scenario bundle. The checklist and required record evidence are in
[`docs/playtests/cosy-mystery-pool.md`](docs/playtests/cosy-mystery-pool.md).
Hand-built worlds support mutually exclusive choices and winning endings.
The implemented Silver Teapot, Borrowed Honey Ledger, Marmalade Spoon,
Jam-and-Jingles and Bramble Bell Adventures use three connected, consequential
Character Conversation choices. They change disclosed testimony, later prose
and Ending tone while keeping the same responsible Character, proof, Objective
and share word. The **People involved** list shows only neutral summaries of
testimony the player has disclosed. Older typed topic aliases still work, but
the play log uses the authored spoiler-safe label while a hidden name is
undiscovered. Automated checks and exact-revision desktop browser acceptance
cover the implemented branches. The release-loop test in
`src/release-loop.test.ts` replays every fixed Adventure through its three
choice groups and checks the shared panels, Conversation controls, Ending,
save/resume and undo state. Release acceptance still awaits the required
human blind playtests and checks with a real screen reader.
The private crime-mystery source uses the same deterministic choice state for
an investigation approach and the final treatment of its responsible
Character. Both choices remain replayable and undoable, and its wrong or
incomplete conclusions leave the run open. Its complete case still leads to
the same required proof and every treatment Ending is linked to that proof.
Failure endings remain blocked until checkpoint recovery is available. There
is no turn-based combat.

## Sharing an adventure

The play screen's heading is a readable story title, based on the selected
plot's authored name ([issue #81](https://github.com/juadielon/textQuest/issues/81)).
If the name contains a hidden name or alias, it uses a generic genre title instead.
It stays the same for new and shared adventures, without
revealing hidden discoveries. Titles can repeat: use the exact share word or
link to identify an adventure, not just its title. An unplayable adventure
keeps the fallback heading "Your adventure".

Each adventure has a **Share word** and an **Adventure link**. Give either to
someone else and they can start the same adventure from the beginning. They
will get the same genre, length, places and puzzles, but not your progress.
The fixed catalogue is the only supported format. Canonical words are
lower-case and hyphenated, such as `silverteapot-short` and
`bramblebell-long`. Parser input may use capitals, spaces or hyphens. Old seed
words and save files are not supported.

To open a word, enter it under **Open a shared adventure** on the start
screen. Capitals, spaces and hyphens are fine. To share a link, select
**Copy link** on the play screen, or copy it from the link field yourself.

The link uses the address where you opened the game. If you want someone on
another computer to use it, share a publicly hosted address: a `localhost`
link points to their own computer, not yours.

A share word or link never includes your save. To move your progress to
another browser or device, export a save file instead.

## Saving and resuming

Progress is not saved automatically. Before leaving or reloading:

1. Enter a name on the play screen and select **Save adventure**. Wait for
   the **Saved** message before leaving.
2. After playing further, save again. A save includes commands entered up to
   the moment you pressed **Save adventure**, not commands entered afterwards.
3. To continue later, open **Your saves** on the start screen and select
   **Resume**. Returning to the start screen ends the current play session;
   opening its share word starts again rather than resuming it.

Saves stay in that browser for that site; they are not uploaded to an
account. The save's fixed catalogue identity must still exist when it is
loaded. Seed-only development saves are not accepted. Clearing browser data can remove them. Use **Export** in
**Your saves** to download a `.json` file as a backup, and **Import save** to
add it to another browser. Importing creates a new save without replacing
existing ones. A save file contains your commands and progress, so share it
only if you want the recipient to see them. You can also delete a save from
this screen after confirming.

To keep tabs from overwriting one another, textQuest uses a browser feature
called Web Locks. If it is unavailable, every save creates a new copy and
the game cannot delete saves. For normal updates and deletion, use a browser
that supports Web Locks on an HTTPS address or on localhost. If another tab
changes or deletes a save you are playing, you will see a warning the next
time you try to save. The game will not overwrite the other tab's save; save
again to keep your progress as a new copy.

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

For a new Adventure, the selected length chooses from the fixed catalogue.
**Cosy mystery** and **Random genre** select among the same currently available
fixed runs. The selection avoids an immediately repeated Adventure when another
run is available. Opening a share word or link uses that exact catalogue entry
instead of repeat avoidance. Light fantasy and science fiction are deferred
until complete fixed Adventures exist for them.

A fixed identity combines its Scenario-bundle name and length. The Silver
Teapot words are `silverteapot-short`, `silverteapot-medium` and
`silverteapot-long`. The other families are `disruptedevent-*`,
`falseaccusation-*`, `bramblebell-*` and `alteredledger-*`, followed by
`short`, `medium` or `long`. Each word opens one complete authored run. A
Scenario that later needs more than one run at a length can add a small
explicit suffix.

The game tracks your commands, location and discoveries. A save holds the
starting details and the commands you entered. When you resume, the game
recreates the adventure and replays those commands to restore your progress.
Each saved command keeps its matching mode, so older exact ID and authored-name
histories keep their original meaning and newer forgiving commands replay.

The world rules support mutually exclusive choices and early endings.
The play engine supports these choices and winning endings in hand-built worlds
and all Silver Teapot, Borrowed Honey Ledger, Marmalade Spoon, Jam-and-Jingles
and Bramble Bell runs.
Consequential Conversation topics use the same deterministic choice steps as
other choices, so undo, saves and command replay restore them through normal
PlayState. Jam-and-Jingles connects an early trust choice, a coordination choice
and a final treatment choice at each length without changing its logical route
or repair proof. Successful legacy aliases are logged with the canonical topic
label, so replaying an older save cannot expose an undiscovered Character.
Choices appear only when they are available, can be undone, and do not reveal
hidden outcomes or puzzle answers. The final Hint can name a currently
available Conversation choice only after the checker finds a winning
continuation; it does not predict the outcome or reveal a hidden branch. Worlds
with failure endings are refused until checkpoint recovery
is available. See the roadmap for the related work and current limitations.
Saves retain the catalogue ID alongside the selected genre and length. A save
replays the same pinned catalogue entry and command history. Old development
seeds, share words and saves have no compatibility path. Fixed content is collected by
`src/fixed-adventures.ts` and the Scenario bundle modules under `src/`. Proof
validation rejects a winning route that does not establish its Objective and
Ending claims. It also rejects Ending prose that differs from the proof-linked
parts and Ending names that are not reachable and backed by a Story fact.

The project is written in TypeScript. Vite turns it into the HTML, CSS and
JavaScript files used by the browser. Fixed content is collected in
`src/fixed-adventures.ts` and the Scenario modules under `src/`.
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

From the project folder, install dependencies in Docker and start the
development server:

```sh
docker compose run --rm app npm ci
docker compose up app
```

Open <http://localhost:5173>. Stop the server with `Ctrl+C`. Run `npm ci`
again in Docker if the dependency files change. You do not need to install
Node.js, npm or the project dependencies on your computer.

### Run in solution mode

Solution mode enables Reset, Next and Run controls for the fixed Adventure's
winning route. It is opt-in for builds made with `VITE_SOLUTION_MODE=1`
and remains disabled in normal development and production builds.
If dependencies are not installed yet, install them in Docker:

```sh
docker compose run --rm app npm ci
```

Then start it in Docker with:

```sh
docker compose run --rm --service-ports -e VITE_SOLUTION_MODE=1 app npm run dev
```

Open <http://localhost:5173>. Solution mode does not save progress or expose
Save adventure controls.

To build solution mode for a static host:

```sh
docker compose run --rm -e VITE_SOLUTION_MODE=1 app npm run build
```

### Checks

Run the project's tests, linter and build in Docker:

```sh
docker compose run --rm app npm test
docker compose run --rm app npm run lint
docker compose run --rm app npm run build
```

The linter checks all TypeScript in `src/`, including tests. It uses
TypeScript 6 because its rules do not yet support TypeScript 7; the build
uses TypeScript 7.

For [issue #72](https://github.com/juadielon/textQuest/issues/72), minimatch
11.0.10 is pinned through overrides scoped to the checked versions of ESLint,
`@eslint/config-array` and `@typescript-eslint/typescript-estree`. The latest
supported upstream releases checked on 12 December 2026 still require
vulnerable minimatch 10. There is no global override: a new or older consumer
must be assessed separately. ESLint is pinned to match its scoped override.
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

After installing dependencies as described above, build the site with:

```sh
docker compose run --rm app npm run build
```

The build checks the code and writes the site to `dist/`, replacing that
folder each time. Upload everything inside `dist/` to a static web host,
keeping `assets/` beside `index.html`. The game runs in the browser and
needs no game server, database, account or API key. Use HTTPS for the full
save experience when hosting it online.

By default, the same build can be hosted at the root of a site or in a folder
such as `https://example.com/textQuest/`. Serve `index.html` at that address
and keep `assets/` beside it. Shared links use the same page, so no special
redirect is needed. The host must serve the page even when its address
includes something like `?adventure=silverteapot-short`.

To build specifically for a folder, pass its path with a leading and
trailing slash:

```sh
docker compose run --rm app npm run build -- --base=/textQuest/
```

Upload `dist/` to that folder on the host. This build loads its assets from
`/textQuest/assets/`.

### Preview the build

To build and serve a fresh production image, run:

```sh
docker compose --profile production up --build production
```

Open <http://localhost:8080> and stop it with `Ctrl+C`. This builds a fresh
copy inside the image rather than using your `dist/`, and serves it from the
site root.

To preview the `dist/` you built at a sub-path, run:

```sh
docker compose run --rm --service-ports app npx vite preview --host 0.0.0.0 --port 5173 --strictPort --base=/textQuest/
```

Open <http://localhost:5173/textQuest/>. If you built for a particular folder,
use that same folder in the preview command. For a default build, leave out
`--base=/textQuest/` to preview at <http://localhost:5173/> instead.

Stop the preview with `Ctrl+C`. Stop the development server first if it is
already using port 5173. If the preview container keeps running, find its
name with `docker ps` and stop it with `docker stop <container-name>`.

## More information

See the [roadmap](ROADMAP.md) for what is planned, or
[contributing](CONTRIBUTING.md) to help improve textQuest.
