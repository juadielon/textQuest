# One-story crime-mystery direction

## Status

Approved design direction. The build contract is in
[`docs/specs/one-story-crime-mystery.md`](../specs/one-story-crime-mystery.md).
The plan is not implemented yet.

This document stays spoiler-free. The authored story, its Clues, Characters,
solution and validation routes belong in implementation content and tests, not
in the plan or in progress reports.

## Player-facing direction

textQuest starts with one complete, authored crime mystery. The player chooses
a story by its title from a story card. The card shows a spoiler-free
description, genre and a qualitative length label: **Brief**, **Standard** or
**Immersive**. The first story is labelled **Crime mystery · Standard**.

There is no separate genre or duration selector, no random story selection and
no short, medium or long version of the same story. Later stories are separate
Adventures rather than resized variants.

The start screen still lists a story card when only one story is available.
Opening a story begins that exact authored Adventure. Sharing words,
Adventure links and the shared-word entry path are removed. Saves may keep a
private stable story ID for deterministic replay, but that ID is not a
player-facing share code.

## Experience

The main interaction is typed investigation. The player explores, questions
Characters, examines small details and compares or presents evidence. The
game should reward intent instead of demanding one exact phrase.

The interface does not provide a case board that teaches the solution. It may
keep discovered Clues, open questions and a readable response history, but the
player must interpret their relationship.

The world reacts as the player proves facts. Characters remember relevant
questions and evidence, and new leads open from discoveries rather than from
an unrelated turn count. The player should never be stranded because a timed
scene passed while they were elsewhere.

The story uses one fair, authored truth. Every fact needed for the ending is
discoverable in the game, and no external specialised knowledge is required.
Each major deduction has more than one supporting route. One wrong or missed
action must not make the case impossible.

Conversations, Hints and wrong conclusions keep the investigation moving.
They can identify a weak relationship or an unresolved question, but they do
not reveal the culprit or the answer before the player proves it.

## Quality bar

This direction combines repeated lessons from acclaimed mystery Adventures and
detective-fiction craft, especially *Deadline* and *Make It Good*, with Ronald
Knox's fair-play rules and Graham Nelson's and Ron Gilbert's Adventure-design
guidance:

1. The opening quickly establishes the player's role, the place, the crime and
   a useful first task.
2. The story itself is the puzzle, rather than a generic puzzle route dressed
   as a mystery.
3. Small physical and spoken Clues become meaningful when they are compared,
   combined or shown to a Character.
4. Every useful answer opens another question or changes the available
   Conversations.
5. Suspects have distinct voices and credible personal secrets. Suspicious
   behaviour is not automatically proof of guilt.
6. Important leads are available through parallel paths. Required Clues and
   parser phrases are not single brittle bottlenecks.
7. Typed investigation uses generous verbs and synonyms for looking,
   examining, asking, showing, comparing, travelling and returning.
8. A wrong theory is an invitation to inspect the case again, not a hidden
   failure or a forced restart.
9. The ending explains how the discovered facts fit together and lets the
   player understand why events happened.

Common failure patterns to reject are guess-the-verb parser traps, one
missable Clue, silent timed events, shallow repeated Character responses,
unexplained red herrings, a new final culprit or fact, unclear required
actions and dead ends that consume the player's progress.

## Story-authoring shape

The first story is a mature crime mystery presented without graphic violence.
It is deliberately compact, with a small suspect group and a high density of
meaningful Clues. Each place, Character and puzzle effect must do at least one
of these jobs:

- establish atmosphere,
- create or test a reasonable hypothesis,
- connect two otherwise separate facts,
- change a Character's testimony, or
- close a contradiction in the final explanation.

Replay value comes from discovering missed layers and understanding the case
better, not from forcing several plot routes. Any consequential treatment
choices can change reactions or the Ending's handling, but not the established
truth or proof.

The first authored outline must map:

- the Story purpose and Objective,
- the opening question,
- each major Story fact,
- two discovery or proof routes for each critical deduction,
- Character motives, secrets and expected reactions,
- knowledge-gated act changes,
- the final deduction interaction, and
- the complete ending explanation.

## Code and product migration

Work is split into focused steps:

1. **Author and test the story privately.** Write the full spoiler-bearing
   content and route proof before replacing the player-facing catalogue.
2. **Replace start settings.** Model new starts by story title and a private
   stable ID. Remove genre, length, random and share-word inputs.
3. **Remove the old catalogue.** Retire the 15 fixed variants and old
   save/share compatibility without migrating development content.
4. **Add reactive investigation.** Make knowledge-gated Conversations and
   scene changes part of deterministic `PlayState`.
5. **Sharpen typed investigation.** Add the verbs, synonyms, error recovery and
   targeted Hints needed by the authored story.
6. **Rebuild the start and play screens.** Present story cards and remove
   controls and panels that teach the deduction.
7. **Prove replay and recovery.** Cover the complete story route, valid
   alternate proof routes, wrong conclusions, undo and save/resume.
8. **Run a blind player check.** The player must complete the story without
   receiving the solution and report confusing, friction-heavy and memorable
   moments. That evidence is required in addition to automated correctness.

Each code step needs its own issue and focused pull request. Implementation
continues to follow the repository's fixed, deterministic authored-content
rules and Docker-only checks.

## Acceptance criteria

The re-architecture is ready when:

- a new player starts the story by selecting its title;
- the card shows the spoiler-free description, **Crime mystery** and a
  qualitative length label without showing minutes;
- no genre, duration, random-start or share-word control appears;
- the selected story is deterministic and saved with a private stable ID;
- every final claim is backed by discoverable Story facts;
- required facts have alternative discovery routes;
- a wrong accusation does not strand the run;
- typed-command failures keep the player's intended action recoverable;
- a blind player can explain the case from in-game evidence;
- Docker lint, unit tests and build pass for each implemented step; and
- the README, roadmap and glossary match the behaviour after migration.

## References

- Jimmy Maher, *Deadline* and the “Ludic Murder” series:
  <https://www.filfre.net/2012/06/ludic-murder/> and
  <https://www.filfre.net/2012/07/deadline/>
- Jon Ingold's *Make It Good* review and player discussion on IFDB:
  <https://ifdb.org/viewgame?id=jdrbw1htq4ah8q57>
- Ronald Knox, *The Ten Rules of Detective Fiction*:
  <https://thrillingdetective.com/2019/01/10/father-knoxs-decalogue-the-ten-rules-of-golden-age-detective-fiction/>
- Graham Nelson, *The Craft of Adventure*:
  <https://archive.org/stream/TheCraftOfAdventure/Craft.Of.Adventure_djvu.txt>
- Ron Gilbert, *Why Adventure Games Suck*:
  <https://grumpygamer.com/why_adventure_games_suck/>
- IFWiki, *Cruelty scale*:
  <https://www.ifwiki.org/Cruelty_scale>

These sources guide craft and evaluation. They do not supply or expose the new
story's plot.
