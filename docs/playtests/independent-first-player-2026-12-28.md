# Independent first-player playthrough — 28 December 2026

## Result

**Revise.** The case was completed from player-visible evidence. The core
investigation was understandable, but a few responses made ordinary command
entry and the final reveal feel rougher than the rest of the story.

## Method

The playthrough began with the title card and one fresh run. During play, only
the rendered title card, Help, Hints and normal player-visible responses were
used. Commands were entered into the public screen through a temporary DOM
harness. No implementation, authored solution data, tests, prior notes or
walkthrough were read until the run ended. The harness and command log were
removed after the review.

The player completed the run with 54 accepted commands. Hints were optional and
used several times when evidence was in hand but the intended next interaction
was not clear.

## First-player account

The opening was clear and atmospheric. The first room gave enough named
objects and routes to begin without a tutorial. `look`, reading documents and
moving between locations felt natural. Taking the notebook made the growing
evidence easy to review.

The people, records and physical evidence provided distinct kinds of support.
Comparing records made the investigation feel earned rather than like a guess.
The place map and concise revisit text reduced unnecessary rereading. The
memory of discovering how several apparently separate records converged on one
explanation was the strongest moment.

The final account could be explained from in-game evidence. No hidden
implementation knowledge was needed to identify the responsible explanation.

## Command and friction summary

- Natural exploration covered Help, Look, Read, Take, Examine, Travel, Talk,
  Compare and Use commands, plus the visible conversation controls.
- Typing `choose <visible topic>` failed even while the topic button was
  visible. The player had to click the button or use the longer conversation
  form. The follow-up accepts visible topic labels through `choose`.
- Several plausible uses and comparisons returned only “Nothing happens” or a
  generic “does not offer a clear comparison” response. These attempts did not
  damage progress, but they made evidence combinations feel less discoverable.
- Hint stages helped locate the broad next area and useful carried evidence.
  Repeated Hints were sometimes needed to reach a specific action, especially
  near the end.
- The ending replaced a valid piece of discovered evidence with the generic
  phrase “some evidence”, producing “torn some evidence”. The follow-up prose
  now names the player-visible evidence without exposing hidden names.

## Verification

The follow-up adds regression coverage for typed `choose` conversation topics
and spoiler-safe ending prose. Its lint, full unit-test and build results are
recorded with the change.
