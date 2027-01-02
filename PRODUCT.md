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
- Curated ordinary commands, evidence, Conversations, Hints, undo, recovery,
  saves and Endings share one deterministic state model. Authored aliases and
  discovered Characters' unique first names, full names and authored aliases
  resolve through the same grammar; it is not open-ended language
  understanding.
- Successful command history keeps the accepted typed wording, with
  spoiler-safe rendering. Refused commands remain editable and out of history.
- Genre, duration, random-start, public share-word and shared-link controls are
  not part of the product.
- Public screenshots, fixtures and copy must not expose hidden story data.
- Project tools and checks run only in Docker.
- The play screen has one narration stream. It is newest first, labelled by
  Place rather than turn number. A first arrival has full atmosphere; later
  `look` actions give a shorter recap of visible targets, people and exits.
- Arrival and `look` do not read documents or record physical evidence.
  Explicit inspect or read actions do. Visible physical sources are named in
  the concise room recap so the player does not need a Hint to discover them.
- Physical carried items and notebook evidence records are distinct. One
  compact **Carried items** panel lists physical items. The Evidence notebook
  is one such item. Its **Evidence recorded** subsection appears only while
  that item is carried and holds discovered records. A separate **Confirmed case
  facts** section lists only claims proved by completed evidence; it never
  lists pending questions or the next action.
- A fixed room document is read in place and cannot be taken. Attached records
  are notebook evidence, not loose carried objects. The player must inspect
  their physical source before the record itself becomes a read target. A
  failed take gets an in-world reason.
- A recorded voice note is a physical cassette. The player carries it and uses
  it with the visible Tape recorder before its warning becomes evidence. The
  `voice recorder`, `listening machine` and `listening device` names remain
  authored aliases.
- Readable items contain concrete authored facts. Each document part gets its
  own paragraph, with attached records named and attributed to their source.
  Taking an item does not read it automatically.
- Read eligibility is exact: taking an item does not read it. A present room
  document can be read there, a takeable readable item must be carried before
  it can be read, and a discovered evidence record can be reread with the typed
  read command.
  Once carried, a takeable physical item leaves the Place's visible scene copy
  and remains available only through held inventory.
  Typed `inventory` remains available and reports the same physical items.
- Portable physical evidence is taken, then examined to reveal attached
  records. Carrying an object is not a read. Player-facing clock text uses
  `am` and `pm`, retaining authored seconds.
- Incidental or unknown visible nouns receive a safe generic observation.
  Errors never expose hidden names, internal IDs or progression advice.
  Parser suggestions are complete commands, preserve the attempted action and
  target kind where practical, use only current public targets and are verified
  executable from the unchanged state.
- Conversation separates its opening prose from a labelled topic group and
  avoids a redundant generic lead-in. An ordinary topic disappears after a
  successful answer; asking it again gives an already-discussed response
  without changing state, even after leaving and returning to the Character.
  Consequential authored choices retain their normal mutually exclusive rules.
- Current commands, supporting controls and save status remain compact and
  high contrast in wide and narrow layouts. Labels must stay visible without
  hover.
- Opening, arrival and command-response body text shares one size and line
  height. The Places graph fits its narrow sidebar, preserves complete labels
  and connectors, and separates Travel here or Explore here actions from
  Current and Visited statuses. Only visited Places and directly reachable
  open frontier Places are shown.
- Successful comparisons include their concrete authored result in the visible
  response and live announcement, not only an action echo.
- Identical comparison operands leave state unchanged and cannot complete a
  step. The winnability checker models actual read, use and compare actions,
  never treats carrying a records item as proof and keeps genuine routes
  reachable.
- Three concrete Hint stages move from the next unanswered case question, to
  useful discovered state, to one exact executable action. All ordinary
  non-Ending states keep a winning continuation; deliberate recoverable
  failure Endings are not accidental Blocked states.
- Save forms, plain recoverable errors, safe Hints and direct travel actions
  keep high-contrast focus, hover and active states.
- Successful commands autosave by default. Play shows only an Autosave on/off
  control beside Back to start and an error when saving fails; naming and save
  management belong on the Saves screen. The choice persists in this browser.
  Off keeps progress in memory; switching on saves it again.
- The Saves screen includes Delete all saves, guarded by confirmation and the
  same Web Lock and storage-error safety as individual deletion.
- Mobile play keeps the command, narration, Carried items, map, autosave and
  recovery controls usable at narrow widths. The manual Ending and recovery
  visual gate is complete and recorded for wide and narrow viewports. A real
  screen-reader pass was unavailable and is not a blocker for issue #174.
- The private story Ending reads as a newspaper article. Its publication line,
  headline, byline and short body paragraphs use a clear reading order in the
  same visual system as the rest of play.
- Every page has a quiet release footer showing the current build's short Git
  commit ID and commit date. The values are read from `HEAD` when the app
  starts or is built.
- Old catalogue and development saves need no compatibility or versioning
  path.
- Autosave ownership and a live build's version mismatch with later releases
  remain outside the fair-play integration boundary.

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
screen-reader audit are available; neither should be invented. The #174
desktop and mobile evidence record is in
`docs/playtests/issue-174-visual-acceptance.md`.

## Product Principles

1. Let the scene and player action lead every screen.
2. Keep support available without assigning importance to evidence.
3. Make failures, saves and recovery plain and recoverable.
4. Preserve the same authored world across play, undo, replay and resume.
5. Withhold every undiscovered or private story detail.

## Accessibility & Inclusion

Keyboard controls, visible focus, labelled inputs and controls, polite
announcements, robust narrow layouts and readable contrast are release
requirements. Keyboard semantics, labels, focus, announcements and contrast
are verified automatically. A real screen-reader check was unavailable and is
recorded as unperformed rather than fabricated.
