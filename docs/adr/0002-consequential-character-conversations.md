# 0002: Keep Character consequences inside deterministic PlayState

## Status

Accepted

## Context

The private crime mystery needs consequential Character Conversations.
Those choices may change disclosed testimony, later scene and Conversation
prose, and the tone of the Ending. They must not change the responsible
Character, required Story facts, Objective, logical proof or private story ID.

A second relationship or morality state would make undo and save replay
harder to audit and could let presentation disagree with the world rules.

## Decision

Consequential Conversation topics name one existing world choice step. The
player completes that step through `playCommand`, so the selected topic lives
in normal `stepsDone` progress. Mutually exclusive alternatives, availability,
turns, undo, hints, solution search and save replay all use that same state.
Successful topic aliases are logged with the canonical authored label.
Hidden-name aliases therefore cannot expose a Character through the command
history before discovery.

Conditional scene and Conversation prose may read those steps. Ending
variants may use them as conditions, but every displayed Ending variant must
link the full, unchanged Story proof. Any treatment-only claim must link a
separate consequence fact backed by its selected choice step, rather than
borrowing a logical case fact. People involved may show only authored neutral
testimony whose disclosed source step is complete.

The private story ID, responsible Character and required proof facts remain
unchanged. The game must not show scores, morality labels, predictions or
hidden branch and step names.

## Consequences

- Character choices remain replayable and undoable without a parallel state
  channel.
- Content authors can vary testimony and presentation while retaining one
  logical solution.
- Every Conversation choice step and every Ending variant need private-story
  proof and winnability coverage.
- The one private story uses this model for its connected investigation and
  treatment choices.
- New command histories can select a presentation variant only when replayed
  state contains the matching choice.
