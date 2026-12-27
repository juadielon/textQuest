# Design

<!-- impeccable:design-schema 1 -->

## Visual Thesis

The one-story experience is a late-night transmission log: a paper case file
over an ink-dark field-notes folio. The scene is the artefact, not a dashboard.
One strong story card, a reading-led workspace and a decisive command strip
replace equal panels, neon-terminal styling and a theory board.

## Scene

The visitor sits with a station case file under task light. Warm paper carries
long reading. Ink-dark panels hold supporting material and the map. Signal red
marks the single next action or a problem. The interface is fixed light because
the page itself represents paper, not a category-dark mode.

## Palette

- **Paper** `#fffaf0`: scene, story card and form surfaces.
- **Ground** `#f0e7d8`: desk-like page ground.
- **Ink** `#17252b`: primary copy and rules.
- **Ink soft** `#43565c`: secondary copy on paper.
- **Night** `#183039`: command and field-note surfaces.
- **Night text** `#fffaf0`: primary copy on dark surfaces.
- **Night secondary** `#cfe0e2`: supporting copy on dark surfaces.
- **Signal** `#b63c2b`: primary story action, command prefix, conversation
  state and error border.
- **Signal wash** `#f1d5ce`: inline command-error background.
- **Focus** `#087f8c`: keyboard focus visible on paper.

The dark and light surface pairs are verified at normal text contrast: ink on
paper 15.11:1, soft ink on paper 7.41:1, paper on night 13.27:1, secondary
night text 10.14:1, signal on paper 5.50:1 and error text on its wash 8.21:1.
Secondary ink is blue-green and belongs to the same world rather than acting as
a generic grey.

## Type

The display and long scene voice use the local serif stack `Iowan Old Style`,
Palatino and the system fallback. Product controls and support text use Aptos,
Segoe UI and the system sans-serif stack. Command strings alone use a
monospace stack because they are literal player input, not because the product
is presented as a terminal.

Display type stays below 6rem, scene copy is constrained for reading, and
headings balance rather than relying on an eyebrow.

## Composition

### Start

A compact game wordmark sits beside one full-height story card. The authored
title, spoiler-safe description and metadata carry the view. The start action
is the only filled control. **Your saves** is a quiet route beneath the
introduction.

### Play

The workspace is one newest-first paper stream and the only narration surface.
The opening enters the stream once at its oldest edge. Each accepted action
appears at the top with the Place where that
response happened as its deterministic marker; no wall clock or numeric
countdown competes with the story.
The command strip sits directly above the stream and remains sticky there, so
the latest response and next command stay within reach on desktop and narrow
screens. Authored exit guidance is a separate plain paragraph from the room
prose. Conversation controls remain inside the relevant current-state area, in
a clearly labelled topic group.

On wide screens the quieter field-notes folio holds inventory, the Evidence
notebook, testimony, recovery and the map. Read controls revisit carried items and
recorded Evidence without taking or solving them. The supporting regions use
compact headings and do not acquire card-like emphasis. On narrow screens they
follow the reading stream and can be scanned without interrupting it.

Evidence, carried items, recovery and the map use labelled native
drawers. People and visible room objects are part of the authored arrival and
look narration, not duplicate catalogue panels. Empty drawers stay out of
view. A drawer lists a title and compact
status, then offers an explicit Read control; it never repeats the full
document contents in the sidebar. The Evidence notebook is distinct from
Things carried: the drawer remains hidden until the player
takes the notebook, then becomes the consolidated record of discovered evidence
and established facts with clear source attribution. Physical items remain in
Things carried. Attached records are never inventory items. The notebook never shows unresolved
questions or progress counts. Conversation topics form a separate labelled
choice group and do not repeat dialogue lines already heard in the transcript.

The direction follows durable interaction patterns rather than copied visuals:
one constrained transcript, progressive disclosure, a persistent command edge,
explicit choices and forgiving evidence verbs. The source-backed review plan
covers wide and narrow layouts in two bounded passes: verify one-opening/no
duplicate narration, command adjacency and mobile keyboard order, then check
drawer labels, focus, map labels, live announcements and conversation controls.

The treatment does not rank, group or colour Clues by importance. No theory is
taught by the layout.

### Saves

The saves screen is a ruled ledger rather than a card grid. Import appears as
one compact transfer section; each save presents its name, metadata, times and
actions in a consistent reading row. Empty, unreadable, confirmation and error
states use the same document language.

## Components and States

All controls use the same square, ruled vocabulary. The one filled signal
control starts the story; dark command and field-note surfaces remain
keyboard-native, with visible focus and high-contrast hover states.

The same visual system covers:

- ordinary play;
- active Conversation topic controls;
- failed commands, kept in place with a visible inline explanation;
- optional Hints in the ordinary response history;
- save validation, conflicts and storage errors;
- recovery history and the explicit restore control;
- Ending prose and a distinct success rule.

Loading uses the existing truthful save and import status text. Disabled
controls remain legible. Empty Evidence, inventory and save states do not invent
content. Motion is limited to one story-card unfold and respects reduced-motion.

## Responsive and Accessibility Contract

- Narrow screens preserve this order: one chronological scene/history stream,
  the sticky command control, then supporting material.
- Wide screens give the primary reading sheet more than twice the supporting
  width.
- Inputs have visible labels and status descriptions.
- Focus moves to the new screen heading; failed commands and validation return
  focus to the control that needs correction.
- New responses use one polite live status region.
- Conversation, map travel, save, delete, restore and navigation controls use
  native buttons with specific accessible names.
- Meaning is never carried only by colour.

## Impeccable Review Record

Issue #174 was handled as an Experience-mode replacement world. The incumbent
start, play, saves and responsive surfaces were audited before editing. The
`new-work` and `craft-floor` guidance was applied directly because the skill
reported that Node was unavailable and required its scripts to be skipped.
The approved direction was not changed after build.

The durable checks cover semantic regions, labels, focus, live announcements,
state treatments, keyboard controls, contrast pairs and narrow/wide CSS paths.
No automated browser or screenshot tooling was available in the Docker image,
so desktop and mobile visual inspection is a known handoff caveat rather than a
fabricated pass.
