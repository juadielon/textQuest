# Private crime mystery blind playtest

This is a historical hand-testing procedure for the one released story,
**The Last Broadcast**. Automated tests cover deterministic play, winnability,
save/replay behaviour and the browser wiring. They do not prove that a new
player understands the mystery or that the rendered experience works with a
real screen reader.

Use a fresh tester who has not read the solution data, proof, content source,
another tester's route or the expected Ending. The tester should choose the
story from its card and play without author help.

## Automated acceptance

Before a blind playtest, run the Docker checks recorded in `CONTRIBUTING.md`.
The current checks that matter to this playtest include:

- `src/private-crime-mystery.test.ts` for deterministic content and winnability;
- `src/play-screen.test.ts` for rendered commands, replay, disclosure, Ending
  and save limits;
- `src/main.test.ts` for start, save, resume and return wiring.

These checks reduce regression risk. None replaces an independent human run.

## Blind playtest record

Record:

- tester name or initials, date and tested commit;
- browser, screen size and assistive technology if used;
- full route or every command used before the tester stopped;
- tester's explanation of what happened;
- tester's explanation of why it happened;
- where the tester needed Hints, guessed, felt blocked or misunderstood prose;
- pass, fail or follow-up needed, with a linked issue for each problem.

Do not mark a run complete from an automated test, source review or a
playthrough by the author.

## Acceptance decision

| Story | Record status |
| --- | --- |
| The Last Broadcast | Pending independent human tester |

Replace the row status only after the evidence above is linked. An unresolved
accessibility, comprehension or progression failure keeps the story from
being accepted.
