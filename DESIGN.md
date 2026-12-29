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
screens. On mobile it becomes a compact single-row control with the visible
label removed, a `Type a command` placeholder, a flexible input and 44px Go
action. The label remains linked and available to assistive technology.
Helper copy becomes visually hidden while the full input description remains
available. The narrow layout reduces outer, title, masthead, section and drawer
rhythm while retaining the 1rem narration size and 44px controls. The history
heading follows the workspace divider with only a thin gap. Clear rules, the
workspace edge and compact cards still separate each level. Authored exit
guidance is a separate plain paragraph from the room prose. Conversation
controls remain inside the relevant current-state area, in a clearly labelled
topic group.

On wide screens the quieter field-notes folio holds **Carried items**,
recovery and the map. Physical carried items are the only entries in that
panel's main list. The supporting regions use
compact headings and do not acquire card-like emphasis. On narrow screens they
follow the reading stream and can be scanned without interrupting it.

Carried items, recovery and the map use labelled native drawers. Recovery is
conditional: its drawer, history and restore action are absent from the DOM
until an authored irreversible choice creates a recovery point. People and visible
room objects stay in authored arrival and `look` narration rather than duplicate
catalogue panels. Empty drawers stay out of view. The Carried items drawer
appears after the player takes a physical item. If that item records Clues,
an **Evidence recorded** subsection nests beneath it and lists only discovered
records, with source attribution. A separate **Confirmed case facts** section
lists only proved facts, not pending questions, hidden claims, progress counts
or a next-action checklist. Without a notebook-like carried
item, the subsection is absent. Attached
records are never physical inventory items. Taking a readable item does not
read it; the typed `read` command opens fixed room documents in place, carried
items anywhere and discovered records from the notebook. A takeable item must
be carried first. Attached records become direct read targets only after the
player inspects their visible physical source.
Ordinary Conversation topics disappear once answered; consequential choices
still follow their authored one-time decision rules. Clicked topics submit a
grammatical `choose` command, and available non-Conversation choices use the
same button treatment and remain keyboard accessible.

The Places graph keeps its compact coordinate layout and visible route
connectors. Compact card padding, a narrower canvas, tight 1.15 line height and
regular-weight 13px labels fit the sidebar without clipping or horizontal
overflow. Complete labels wrap naturally. The graph
shows visited Places plus only the current Place's directly reachable open
frontier. Current and Visited are quiet statuses. Travel here and Explore here
are distinct signal-bordered, underlined buttons with hover, active and
focus-visible states.

The direction follows durable interaction patterns rather than copied visuals:
one constrained transcript, progressive disclosure, a persistent command edge,
explicit choices and forgiving evidence verbs. The source-backed review plan
covers wide and narrow layouts in two bounded passes: verify one-opening/no
duplicate narration, shared opening/response typography, command adjacency and
mobile keyboard order, then check drawer labels, focus, map labels, concrete
comparison results, live announcements and conversation controls.

The treatment does not rank, group or colour Clues by importance. No theory is
taught by the layout.

### Saves

Play shows autosave as compact truthful text in the masthead rather than a name
field or Save adventure action. **Your saves** owns naming and save management.
The only normal autosave copy is the on/off control; save text appears only
for a real error.
The metadata band is one tight row: Story, Genre and Length at left, automatic
save status and Back to start as directly aligned siblings at right, with the
progress note immediately below. Autosave is a compact labelled switch and
Back to start is a text action. Both keep a 44px touch area without large
bordered button boxes. A shared single-line row places Autosave at the left and
Back to start at the right; at 320px the navigation label shortens visually to
Back while its accessible name stays Back to start. The history heading follows
without a separate spacer or static scene band; supporting drawers align at the
top of the content grid instead of stretching the reading column.
The saves screen is a ruled ledger rather than a card grid. Import appears as
one compact transfer section; each save presents its name, metadata, times and
actions in a consistent reading row. Empty, unreadable, confirmation and error
states use the same document language. Bulk delete controls are absent when
there are no saves, including after the last save is deleted.

## Components and States

All controls use the same square, ruled vocabulary. The one filled signal
control starts the story; dark command and field-note surfaces remain
keyboard-native, with visible focus and high-contrast hover states.

The same visual system covers:

- ordinary play;
- active Conversation topic controls;
- failed commands, kept in place with a visible inline explanation;
- optional Hints in the ordinary response history;
- automatic save status, validation, conflicts and storage errors;
- recovery history and the explicit restore control;
- Ending prose with a distinct success rule;
- a newspaper-style hierarchy for the private story Ending, with a publication
  line, headline, byline, section labels and short body paragraphs.

The page footer is deliberately quiet. It shows the current release commit and
commit date below the main content without competing with story text or play
controls.

Failed identical comparisons stay in that ordinary failure treatment and do
not change the narration state. The mobile arrangement keeps story, command,
Carried items, Evidence recorded, map, save and recovery controls available.
The final manual wide and narrow visual matrix, including Ending and recovery,
is recorded in
[`docs/playtests/issue-174-visual-acceptance.md`](docs/playtests/issue-174-visual-acceptance.md).
A real screen-reader pass was unavailable and is not claimed here.

Loading uses the existing truthful save and import status text. Disabled
controls remain legible. Empty Evidence and save states do not invent content.
Motion is limited to one story-card unfold and respects reduced-motion.

## Responsive and Accessibility Contract

- Narrow screens preserve this order: one chronological scene/history stream,
  the sticky command control, then closed supporting drawers.
- At the narrowest breakpoint, compact vertical rhythm minimises scrolling
  without shrinking narration or touch targets, and leaves no empty title,
  header or divider spacer.
- At the narrowest start-screen breakpoint, the case-file decoration is hidden
  after the card becomes height-auto, so it cannot cover the Start story action.
- Wide screens give the primary reading sheet more than twice the supporting
  width.
- Inputs have visible labels and status descriptions.
- Opening, arrival and command-response narration uses one 1rem body size and
  1.7 line height at every breakpoint.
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
so maintainer browser review and screenshots are supporting visual evidence.
The acceptance record now includes exact desktop and narrow pass/fail rows for
all required surfaces. The team
did not have a real screen reader, so that unavailable check is recorded rather
than treated as a completed or fabricated pass.
