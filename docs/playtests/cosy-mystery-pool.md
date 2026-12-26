# Private story blind playtest

This procedure is the human quality gate for the one released private story.
It checks whether a fresh player can understand and enjoy the investigation
without a walkthrough. Keep every public record free of the solution, hidden
story content and a winning command route.

This is separate from the automated release checks in `CONTRIBUTING.md`.
Tests can prove that authored content, commands, saves, recovery and UI wiring
behave consistently, but they cannot show whether a new player understands the
case or feels able to continue. A screen-reader check is also separate and is
not satisfied by this playtest.

## Prepare

Use a tester who has not read the story source, proof data, expected ending,
another tester's notes or prior playthrough. Record the tested commit, date,
browser and screen size. The tester should receive only:

- the built game;
- its normal Help and Hint behaviour;
- a request to report confusion and moments that stand out.

Do not coach the tester, reveal a plot fact or provide a walkthrough. If a
reviewer must stop the run to prevent repeated access to solution data, record
the intervention and mark the run incomplete.

## Play and observe

Ask the tester to select the story by title and play through normal commands.
Let them choose whether and when to use Hints. Do not steer them towards a
route or tell them that an untested theory is right or wrong.

Record the following without publishing solution details:

- the point where the player first understood the Objective;
- the player's explanation of what happened and why, in their own words;
- commands, prose or interactions that caused confusion or avoidable
  friction;
- each Hint requested, the stage reached and the reason given for using it;
- any wrong theory the player could not test or recover from;
- memorable, surprising or emotionally effective moments;
- where the player stopped, if they did not finish;
- any separate issue filed for a comprehension, progression or usability
  problem.

## Decide

Choose one result:

- **Pass** — the tester finishes without a walkthrough and can explain the case
  from in-game evidence, with no unresolved comprehension or progression
  failure.
- **Fail** — the tester cannot finish, the investigation gives misleading
  evidence, or the final explanation cannot be understood from play.
- **Revise** — the tester finishes or remains able to continue, but confusion,
  friction or Hint use shows that the story needs a focused improvement.

Record the result, the evidence above and links to any follow-up issues in a
spoiler-free playtest note. Keep private solution analysis in a separate
reviewer-only place when it is needed. Do not mark the human gate complete
until an independent pass exists for the current story.
