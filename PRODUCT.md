# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Players use textQuest in a modern browser to enter one authored crime mystery,
read reactive prose and solve the case through typed commands. They may also
resume a local save later.

## Product Purpose

textQuest makes a deterministic, authored investigation available without a
game server, account or runtime LLM. Success means a blind player can understand
the opening, investigate from discovered facts and reach a fair conclusion.

## Positioning

The player types natural investigation intentions into a complete authored
world. Progress, Conversations, Hints and saves all use the same deterministic
state, while hidden story facts remain withheld.

## Operating Context

The current release contains one private-story catalogue entry. Play happens in
the browser and saves stay in that browser. The story card, one response
history and command field form the main reading path. Evidence,
inventory, map, save and recovery controls support play without solving the case
for the player.

## Capabilities and Constraints

- One selectable story is always presented before play.
- Story metadata is spoiler-safe: title, description, Crime mystery and
  qualitative Standard length.
- Commands, evidence, Conversations, Hints, undo, recovery, saves and Endings
  share one state model.
- Genre, duration, random-start, public share-word and shared-link controls are
  not part of the product.
- Public screenshots, fixtures and copy must not expose hidden story data.
- Project tools and checks run only in Docker.
- The play screen has one narration stream. It is newest first, labelled by
  Place rather than turn number. A first arrival has full atmosphere; later
  `look` actions give a shorter recap of visible targets, people and exits.
- Arrival and `look` do not read documents or record physical evidence.
  Explicit inspect or read actions do. Evidence is not listed in separate
  Things and People panels when authored narration can carry it.
- Physical carried items and notebook evidence records are distinct. The
  Evidence notebook is deliberately taken as a physical tool and gates the
  evidence view. That view holds found records and established facts only,
  never a Story, open-question or next-action checklist.
- A fixed room document is read in place and cannot be taken. Attached records
  are notebook evidence, not loose carried objects. A failed take gets an
  in-world reason.
- Readable items contain concrete authored facts. Each document part gets its
  own paragraph, with attached records named and attributed to their source.
  Taking an item does not read it automatically.
- Read eligibility is exact: a present room document can be read there, a
  carried takeable item can be read anywhere, and a discovered evidence record
  can be reread from the notebook.
- Incidental or unknown visible nouns receive a safe generic observation.
  Errors never expose hidden names, internal IDs or progression advice.
  Recovery suggestions name only current, public targets and are executable.
- Conversation separates its opening prose from a labelled topic group and
  avoids a redundant generic lead-in.
- Current commands, supporting controls and save fields remain compact and
  high contrast in wide and narrow layouts. Labels must stay visible without
  hover.
- Old catalogue and development saves need no compatibility or versioning
  path.

## Brand Commitments

The product name is **textQuest**. Product copy uses simple, natural Australian
English. The interface is an Experience: the story leads and controls recede.
There is no runtime AI authoring, generic dashboard, neon terminal, card grid or
theory-teaching interface.

## Evidence on Hand

The approved one-story contract is in
`docs/specs/one-story-crime-mystery.md`. The current authored metadata and story
are held in the private catalogue. Existing deterministic tests cover the story,
parser, proof, saves and browser flows. No public visual assets or completed
screen-reader audit are available; neither should be invented.

## Product Principles

1. Let the scene and player action lead every screen.
2. Keep support available without assigning importance to evidence.
3. Make failures, saves and recovery plain and recoverable.
4. Preserve the same authored world across play, undo, replay and resume.
5. Withhold every undiscovered or private story detail.

## Accessibility & Inclusion

Keyboard controls, visible focus, labelled inputs and controls, polite
announcements, robust narrow layouts and readable contrast are release
requirements. A real screen-reader check remains unfinished.
