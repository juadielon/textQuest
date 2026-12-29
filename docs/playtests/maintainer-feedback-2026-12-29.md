# Maintainer playthrough feedback

- **Date:** 29 December 2026
- **Player:** Project maintainer
- **Environment:** Deployed browser build
- **Result:** Revise

This was not an independent blind acceptance playtest. It was a maintainer
playthrough intended to find wording, discovery and interaction problems.

## Confusion and friction

- The opening explained too much of the opening contradiction.
- Visible evidence records were not all included in the concise `look`
  recap, so one important source was only discoverable through a Hint or
  prior knowledge.
- Some Hints named recorded evidence without giving an executable route to
  missing physical evidence.
- The tape-archive note was described as readable text even though it was
  meant to be a recording for the listening machine.
- Conversation topic buttons produced awkward typed-command history.
- A direct read could render the same physical record twice.
- A fixed drawer and the Interview-room purpose were not clear.
- Some Character answers described conclusions instead of giving a
  player-verifiable statement.
- Showing relevant evidence did not produce a Character-specific reply.
- `use Evidence notebook` could be suggested without changing state.
- The evidence notebook did not show which case facts had already been
  proved.
- The displayed conversation and conclusion choices were not consistently
  available as buttons.

## Follow-up

The follow-up makes opening prose imply rather than solve, lists visible
physical evidence in `look`, separates exit guidance, removes duplicate
record text, and routes Hints to missing evidence and an executable action.
The voice note now needs the listening machine, topic buttons submit valid
`choose` commands, world choices also have buttons, and relevant evidence
gets an authored Character reply.

The notebook and first Hint stage now show only confirmed case facts. Room,
record and Character copy has been rewritten for clearer actions and
dialogue, and the money records use one consistent currency.

The final Interview now gives the player a clear false-lead twist: accusing
Mara Fen, the journalist, commits the case to her and ends that path with a
newspaper report. A replacement investigator removes the accusation, lists
only the correctly established facts and reconsidered assumptions, and reports
the original investigator’s loss of public confidence without naming the real
culprit or explaining why the assumptions failed. The failure creates a
recovery point, and Restore returns to the final choice without changing the
established evidence. The normal complete-case action remains the winning path
and now produces a full, lightly humorous newspaper article praising the
evidence-led investigation. The article is split into a publication line,
headline, byline and short paragraphs so the result is easier to scan rather
than appearing as one dense block.

Wrong and incomplete conclusions remain recoverable under the existing
Adventure contract. Undo and recovery remain available for deterministic
replay and authored consequential choices; Hints recommend Undo only when no
other route is available.

The independent blind human gate and the real screen-reader check remain
open.
