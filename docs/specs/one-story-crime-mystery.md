# Spec: one-story crime-mystery release

## Status

Approved for implementation. The story itself is deliberately absent from
this spec so the future player can discover it through play.

This spec is the build contract for the direction recorded in
[`docs/plans/one-story-crime-mystery.md`](../plans/one-story-crime-mystery.md).
It does not permit implementation agents to invent a second product direction
or expose the story through progress reports.

## Product goal

Replace the broad, length-variant cosy-mystery pool with one complete, authored
crime mystery of high enough quality to be enjoyable in a blind first
playthrough.

The player chooses the story by title. The story is deterministic, uses no
LLM at runtime and is investigated mainly through typed commands. The mystery
must be fair: every conclusion can be reached from facts discoverable in the
game, while the player still has to interpret what those facts mean.

## Scope

### In scope

- One new, complete crime mystery labelled **Crime mystery · Standard**.
- A start screen that presents the story as a selectable card.
- A spoiler-free title, description, genre and qualitative length label.
- Typed investigation with exploration, examination, questioning, showing,
  comparison and travel.
- Reactive prose and Conversations driven by knowledge and completed actions.
- One objective, fair Adventure proof and complete Ending explanation.
- Recoverable wrong accusations and incomplete conclusions. A deliberate
  wrong accusation may end the current path when the player can Restore to a
  recovery point.
- Deterministic autosaves identified by a private stable story ID, with compact
  Autosave on/off control during play. The browser preference persists;
  switching off keeps progress in memory, while switching on saves it.
  Save details appear only for errors. Delete all saves requires confirmation.
  The Carried items, nested Evidence recorded, map, save and recovery controls
  remain usable in the mobile layout.
- Undo, save/resume and local recovery state for new stories.
- A blind-player quality gate in addition to automated correctness checks.

### Out of scope

- A runtime LLM or generated story.
- Genre selection or random genre/story selection.
- Short, medium and long versions of the same story.
- Share words, public story IDs, share links or opening a shared Adventure.
- The 15 retired cosy-mystery Adventures.
- Compatibility with old catalogue saves or development share words.
- A second story as part of this release.
- A case board, theory-tree UI or auto-selected correct deduction.
- Turn-based combat, health or Character levelling.
- A solution, walkthrough or plot summary sent to the player before the blind
  playthrough.
- Maintaining tests, code, interfaces or documentation solely for backward
  compatibility with retired product behaviour.

## Player-facing model

### Story card

A Story card has:

- an authored title;
- one or two sentences of spoiler-free description;
- a genre label, currently **Crime mystery**;
- one qualitative length label: **Brief**, **Standard** or **Immersive**;
- a primary action that starts the story.

The first card uses **Standard**. The player-facing app must not show minutes,
place counts, puzzle-step counts or a numeric progress estimate on the card.
Those values may be used internally by authors and tests.

If only one story exists, the start screen still shows its card. It must not
skip directly to play.

The card is the story-selection moment, not a settings form. Its title must
lead, metadata must scan at a glance, and its description must create interest
without exposing plot facts, Characters or the crime's solution. The primary
action must be the clear next step.

### Story catalogue

The catalogue contains complete authored stories. Each entry owns:

- its private stable story ID;
- player-facing metadata;
- world;
- Objective and Story purpose;
- Clues, Characters and Places;
- Adventure proof;
- Ending and reaction rules.

A selected story never changes at runtime except through the deterministic
effects of player commands. New stories are new catalogue entries, not new
length variants of an existing entry.

## Gameplay contract

### Opening

Within the opening sequence, the player must be able to understand:

- who they are in the story;
- where they are;
- what has happened;
- why they are involved;
- the first useful thing they can investigate.

The first action must be evident from authored prose and clear in-world
context, not from a list of exact commands.

### Typed investigation

The parser must accept a small, intelligible set of core intentions:

- examine the current Place;
- examine a visible or discovered target;
- travel to an available Place;
- ask a discovered Character about an available topic;
- show a discovered item or Clue to a Character;
- compare two distinct discovered facts, items or Clues;
- take or use an item where the authored world permits it;
- return to a previously visited Place by an available route;
- request help, a Hint, inventory, discovered Clues and undo.

Curated ordinary forms and authored aliases must resolve to the same action.
Discovered Characters accept a unique first name, full name or authored alias.
Successful typed wording remains in accepted history. This is deterministic
grammar, not open-ended language understanding. A typed command is rejected only when the world does not support the
intended action or the named target is not yet discoverable. The parser must
not require an unannounced exact phrase.

The play interface is an **Experience** surface: the story leads and controls
recede. One newest-first response history and the command field form the
primary reading path. The opening and first arrival keep the full scene;
later `look` actions give a concise recap. All body narration uses one type
size and line height. Secondary information such as discovered evidence in a compact **Carried items**
panel, physical inventory state through the typed `inventory` command, the map and
save controls must remain available without competing with the
scene or making the correct deduction visually obvious.

### Failed input

When a command cannot run, the game must:

- leave play state unchanged;
- keep the input available for correction;
- explain the failure in plain language;
- give one complete Parser suggestion when a verified recovery exists, keeping
  the attempted action and target kind where practical and using only the
  current discovered state;
- avoid revealing hidden names, Places, Clues or solution steps;
- avoid adding the failed input to successful progress history.

If one target can be inferred safely from a minor spelling error, the game
may correct it. If several targets match, it must ask which target the player
means.

### Clues and notebook

A Clue is an authored fact the player has discovered. It is not the same as a
Hint, item or optional detail.

The player-facing evidence view is **Evidence recorded** beneath a carried item
that records Clues. It may list discovered Clue names and their known text.
It may also list confirmed case facts once their required evidence step is
complete. It must not:

- mark which Clues are more important;
- group Clues into an implied correct theory;
- expose undiscovered facts;
- reveal hidden connections automatically.
- show People or pending Story questions;
- replace typed reads with per-record action buttons.

Arrival and `look` may name visible physical targets, present Characters and
available exits, but must not read their records or reveal their evidence.
Explicit inspect or read actions record physical Clues. The Evidence notebook
is one physical item in **Carried items** and gates the evidence view.
**Evidence recorded** appears beneath it and shows only records currently in
the notebook. Evidence remains internal and that subsection does not render
when the notebook is absent. The UI derives its list from physical carried
items and discovered Clues, without story-specific item IDs. Taking something
never reads it. Fixed room
documents are read in place; takeable readable items must be carried before
they can be read; and discovered records can be reread by the typed `read`
command. A record attached to a physical source is not a direct read target
until that source has been inspected. Comparison responses must
include the concrete authored result before sanitising, paragraph construction
and live announcement, not only repeat the action.
Comparing an operand with itself must leave play state unchanged and cannot
complete a puzzle step.
After a takeable item is carried, it is absent from current-room scene copy and
target lists as a physical item there. It remains available to inspect, read or
use only through held inventory.
Portable physical evidence follows take-then-examine terminology; carrying the
object does not reveal its record. The visible cassette target is **Tape
recorder**, with `voice recorder`, `listening machine` and `listening device`
as aliases. Player-facing clocks use explicit `am` and `pm`, preserving
authored seconds.

The Places view must fit its narrow supporting area, preserve complete Place
labels and connectors, and distinguish Travel here and Explore here actions
from Current or Visited status. It includes visited Places and only the current
Place's directly reachable open frontier. Locked and otherwise unreachable
Places stay hidden. It may use vertical overflow only when the graph genuinely
cannot fit.

### Reactive world

The story advances when the player proves knowledge or completes an authored
action. It must not rely on a silent event that happens only after a fixed
number of turns.

Knowledge can change:

- what a Character will say;
- which Conversation topics are available;
- which Places or objects can be examined;
- which in-world questions can be asked;
- later scene prose;
- the choices available in the Ending.

Each reactive effect is deterministic and belongs to normal PlayState, so
undo, save/replay and Hints see the same world.

### Characters

Every Character must have:

- a distinct voice;
- a clear reason to know or hide something;
- testimony that can be re-examined after new evidence is found;
- at least one visible source of motive or tension;
- authored reactions to relevant evidence.

Characters may have ordinary secrets and red herrings, but suspicious
behaviour must not be treated as proof of the crime.

### Hints

Hints are optional and use the player's current discovered state.

Hint stages must:

1. name the unresolved question or contradiction;
2. point to a useful discovered relationship, Place, Character, Item or Clue;
3. give one exact action that is executable from that unchanged state.

A Hint must never name an unproved culprit, motive, method or correct final
accusation. Repeated Hints cycle or remain safe and must not change play
state.
The proof validator must reject ordinary non-Ending Blocked states. A
deliberate failure Ending with a recovery point is recoverable and is not a
Blocked state.

### Accusations and conclusions

The player completes the mystery by forming an explicit explanation from
supported game concepts, rather than by the engine declaring victory after a
checklist of unrelated actions.

An incomplete accusation remains playable. The deliberate final accusation of
Mara Fen ends the current path with a clear in-world consequence and a
recovery point. The game must explain the failure without revealing a new
hidden fact, then Restore must return to the state before the accusation.

The final explanation must cover the accepted Outcome condition and provide
the player with a coherent account of the crime using facts already
discovered. It must not introduce a new culprit, motive or key fact in the
Ending.

### Consequential choices

Choices can change:

- disclosed testimony;
- Character reactions;
- later scene prose;
- who receives information;
- the treatment or collateral consequences of the Ending.

Choices must not change:

- the established truth of the case;
- the required proof facts;
- the responsible party;
- the selected story ID.

Any genuinely irreversible final choice creates a recovery point first.

## Story-authoring requirements

The story content must pass the following authoring checks before the player
faces it:

1. **Fair-play rule:** every fact required by the Objective or Ending is
   discoverable in play.
2. **No outside answer:** no required deduction depends on specialist
   knowledge not taught or demonstrated in the story.
3. **Clue redundancy:** every critical deduction has at least two valid
   discovery or confirmation paths.
4. **No false prerequisite:** optional atmosphere and red herrings are never
   required to prove the case.
5. **Early presence:** any responsible Character or indispensable fact is
   available early enough to investigate through ordinary play.
6. **No sudden solution:** the Ending cannot introduce a hidden witness,
   unknown capability or new fact required to understand the case.
7. **Relational evidence:** important Clues gain meaning through interaction
   with testimony, another Clue or the world.
8. **Reactive cast:** Characters do not repeat an unchanged response after
   the player presents materially relevant evidence.
9. **Visible recovery:** the game never silently strands the player behind a
   missed event, false accusation or hidden lockout.
10. **Complete explanation:** the final prose names and explains every
    material fact claimed by the accepted Outcome condition.

All plot, solution and authored validation data remain in implementation
content and tests. Progress reports, issue comments, the story card
description, release notes and this spec must stay spoiler-free.

## Start screen requirements

- [SS-1] New starts are listed as story cards.
- [SS-2] The first card displays a title, spoiler-free description,
  **Crime mystery** and **Standard**.
- [SS-3] Selecting the card starts the exact catalogue entry.
- [SS-4] The screen contains no genre selector, length selector or random
  option.
- [SS-5] The screen contains no share word, Adventure link or
  “Open a shared Adventure” input.
- [SS-6] The story card remains selectable when there is only one story.
- [SS-7] The existing saves entry remains available without exposing save
  or story internals.

## Save and resume requirements

- [SV-1] A save stores the private stable story ID and the complete command
  history or equivalent deterministic progress needed to reconstruct play.
- [SV-2] A save never contains a public share word or Adventure link.
- [SV-3] Resuming selects the exact saved catalogue entry.
- [SV-4] Undo, choices, reactive prose, recovery points and disclosed
  testimony restore to the same state.
- [SV-5] A damaged or unsupported save is reported clearly and not silently
  replaced.
- [SV-6] Development saves for the retired catalogue are rejected or
  ignored; no compatibility migration is required.
- [SV-7] Restoring or creating a save never silently overwrites a different
  saved run.
- [SV-8] Export/import remains available only if it continues to satisfy the
  new private-story-ID format without exposing plot information.

## Internal interfaces

Implementations may change concrete file locations, but these domain contracts
must exist.

### Story identity

An authored story ID is:

- stable for that complete story;
- private to implementation and save data;
- independent of genre and qualitative length;
- sufficient to select exactly one catalogue entry.

### Story metadata

Story metadata exposes:

- title;
- spoiler-free description;
- genre label;
- qualitative length label;
- no minutes, share word or public selection token.

### PlayState

PlayState must represent everything needed to replay:

- current Place;
- successful commands;
- discovered Clues and items;
- completed deterministic steps;
- knowledge-gated state;
- choices and their consequences;
- recovery points, when enabled.

No second hidden relationship, clue or morality state may disagree with
PlayState.

### Proof

The Adventure proof must link:

- Story facts to the Story purpose and Objective;
- each accepted Ending claim to the facts that establish it;
- each final deduction requirement to an in-game way to establish it;
- each required story entity to a reachable discovery.

Proof validation must reject an unreachable Ending entity, unsupported claim
or winning route that does not establish the Outcome condition.
Winnability validation must model the actual read, use and compare actions a
player can run. Carrying or reading a records item is not by itself a
corroborating comparison, and genuine action routes must remain winnable.

## Accessibility requirements

- Every new action is keyboard accessible.
- Story cards and game controls have clear accessible names.
- Navigation moves focus to the new screen heading.
- New responses are announced once and do not repeat on undo or replay.
- State changes, Hint responses, failed commands, recovery and save errors
  remain understandable without relying on colour.
- Narrow and wide layouts keep the response, command field and important
  discovered evidence usable.
- The blind human playtest is about story comprehension and entertainment;
  it does not replace a screen-reader check.

## UI design requirements

The UI is refactored with the `/impeccable` design process as part of the
implementation, not as a final cosmetic pass. The implementation ticket must
use `new-work`/replacement-world guidance because the old UI is organised
around the retired settings, sharing and multi-panel catalogue model.

The design work must:

- audit the incumbent start, play, saves and responsive surfaces;
- replace the current generic form-and-panel presentation with a coherent
  visual world grounded in reading and investigation;
- preserve keyboard operation, semantic structure and screen-reader flow;
- give story selection, scene reading and typing strong visual hierarchy;
- make discovered information useful without turning it into an answer board;
- keep the command input immediately recognisable and stable as content
  changes;
- handle empty, failed-command, Hint, save-error, recovery and Ending states
  with the same visual system;
- work as one composed experience at narrow and wide sizes;
- avoid generic dashboard, neon-terminal, card-grid and fantasy-book clichés
  unless a documented design direction genuinely justifies them;
- use restrained motion only where it helps orientation or acknowledges an
  action;
- record durable product and visual decisions in `PRODUCT.md` and `DESIGN.md`
  if the redesign establishes them;
- verify the implemented start and play surfaces at desktop and mobile sizes.

Automated narrow-layout coverage does not complete the human desktop and mobile
visual acceptance gate. A real screen-reader check remains separate. It was
unavailable during issue #174, and the operator chose not to make it a blocker
for that issue; keyboard semantics, names, focus, announcements and contrast
still require automated verification. The completed #174 visual matrix,
including Ending and recovery, is in
`docs/playtests/issue-174-visual-acceptance.md`.

The final visual review must include at least:

- one start-screen composition with the story card;
- one ordinary investigation scene;
- one Conversation or failed-command state;
- one save screen or save/error state;
- one final or recovery state;
- desktop and narrow-screen checks for all primary flows.

Visual design must never expose hidden story information to make a state look
complete. Screenshots and test fixtures use spoiler-safe names and copy in
public review material.

## Automated verification

Every implementation step must include focused unit coverage. The final
release additionally requires:

- catalogue validation for one complete story;
- proof validation for every valid Ending;
- at least one winning route;
- tests for every critical deduction's alternate evidence path;
- wrong-accusation failure/recovery and incomplete-accusation recovery;
- parser synonym and typo recovery;
- knowledge-gated Conversations and scene changes;
- undo before and after consequential choices;
- save/resume and import/export consistency;
- no hidden-name or solution exposure before discovery;
- start-screen controls and story-card semantics;
- Docker lint, unit tests and production build.

The migration must also review every existing unit test against the new
contract. Tests that only preserve retired genre, duration, random selection,
share-word, public-link, old-catalogue or old-save behaviour must be removed.
Tests that cover reusable parser, play, save, accessibility or storage behaviour
must be kept or rewritten around the new story model. A removed test must not
leave an untested requirement in the replacement behaviour.

Required checks remain:

```sh
docker compose run --rm app npm run lint
docker compose run --rm app npm test
docker compose run --rm app npm run build
```

## Human verification

The first blind player playthrough is an acceptance gate.

The player receives:

- the built game;
- the normal Help and Hint behaviour;
- no walkthrough;
- no hidden story file;
- no solution data.

Afterward, collect:

- whether the player could explain what happened and why;
- the first moment the player understood the Objective;
- commands or interactions that caused avoidable frustration;
- Hints used and why;
- moments that felt memorable, surprising or emotionally effective;
- any point at which a wrong theory felt impossible to test;
- an overall pass, fail or revise result.

Do not report the solution in the playtest record if that would spoil a future
player. The record can store a private reviewer assessment separately when
needed.

## Migration contract

The migration is intentionally breaking:

- old story variants are removed from new starts;
- old story content is not adapted into new-length entries;
- old catalogue IDs are not exposed as public fallbacks;
- old share words and links stop opening stories;
- old development saves need no migration;
- old documentation examples are updated with each migration step.

The story ID format, save schema and deterministic replay rules must be
changed together or behind an explicit private version marker. A partially
migrated state must not silently recreate the wrong story.

The implementation must delete code, types, interfaces, data, assets and tests
that exist only to support the removed product model. This includes dead
compatibility branches, legacy command replay modes, generated development
stories, public sharing code, length variants and compatibility validation.
Refactoring is complete only when lint, tests and production bundling no longer
exercise or require those paths.

## Delivery boundaries

The work should be split into tickets at these seams:

1. **Private story specification and proof**  
   Author and validate the full story without exposing plot details in public
   documentation.
2. **Story catalogue and start settings**  
   Replace genre, length, random and share-word settings with story metadata
   and private IDs.
3. **Retire old catalogue and public sharing**  
   Remove old entries, links, parsing and compatibility branches.
4. **Reactive investigation state**  
   Support knowledge-gated scenes, testimony and consequential choices.
5. **Typed investigation and parser recovery**  
   Support story-specific investigation verbs, generous synonyms and
   spoiler-safe failures.
6. **Recoverable conclusions and checkpoints**  
   Keep wrong theories playable and protect irreversible final choices.
7. **Story selection and play UI**  
   Use `/impeccable` to audit and redesign the start, play and saves surfaces.
   Add story cards, remove controls or panels that teach the deduction, and
   verify the replacement visual world at desktop and narrow sizes.
8. **Private save migration**  
   Move saves to stable story IDs and preserve deterministic replay.
9. **Dead-code and test audit**  
    Remove obsolete code and tests, then verify the replacement suite covers
    only current behaviour and active interfaces.
10. **Integrated verification and blind playtest**  
     Prove the complete release and gather human quality evidence.

Tickets 1, 2 and 3 establish the story and data boundary. Tickets 4–8 can
proceed only where their dependencies are met. Ticket 9 runs after the
behaviour migration. Ticket 10 is the release gate.

## Definition of done

The one-story release is complete only when:

- the story is selected by title from a card;
- the player sees **Crime mystery · Standard**, without minutes;
- the start, play, saves and Ending surfaces share a deliberate visual system;
- the UI passes the `/impeccable` review and responsive verification;
- no length, genre, random, share-word or share-link control remains;
- the exact story can be saved and resumed through a private stable ID;
- typing is sufficient to investigate and finish the case without exact
  phrase guessing;
- every required conclusion is discoverable and redundantly supported;
- wrong or incomplete conclusions do not strand the player; a wrong final
  accusation must provide a working recovery point;
- the Ending explains the established truth using no new final evidence;
- the Ending uses a readable newspaper hierarchy of publication line,
  headline, byline, section labels and short paragraphs;
- automated proof, replay, save, accessibility and UI checks pass in Docker;
- tests for retired product behaviour and dead compatibility code are removed;
- no active code path exists only for old catalogue, sharing or save support;
- a blind player completes the story and its quality feedback is recorded;
- the README, roadmap, glossary and ADRs describe the new model honestly.
