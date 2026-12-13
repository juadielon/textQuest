# Cosy-mystery blind playtest checklist

The five Scenario bundles are not release-complete until a fresh player has
tested one run from each Story purpose without seeing the solution data,
proofs or expected commands.

Automated checks prove that the 15 fixed Adventures are deterministic,
shareable, saveable and winnable. `src/release-loop.test.ts` also checks one
complete three-choice route for every fixed Adventure, including coherent
Conversation, map, case, testimony, Ending, save/resume and undo state.
Exact desktop browser checks do not replace testing with a real screen reader.

These checks do not prove that a new player can understand the mystery and
explain what happened and why. A coding agent cannot provide that independent
evidence. Generated development stories, shares and saves are not supported
release paths and are excluded from this playtest.

## Record requirements

For each record, use a fresh tester who has not read the solution data, proof,
content source or another tester's expected Ending. Record:

- tester name or initials, date and tested commit;
- share word and length;
- browser, screen size and assistive technology if used;
- full route or any commands the tester abandoned;
- tester's explanation of what happened;
- tester's explanation of why it happened;
- where the tester needed Hints, guessed, felt blocked or misunderstood prose;
- pass, fail or follow-up needed, with a linked issue for each problem.

Do not mark a record complete from an automated test, source review or a
playthrough by the author.

## Scenario bundle records

| Scenario bundle | Blind playtest share word | Record status |
| --- | --- | --- |
| Silver Teapot | `silverteapot-short` | Pending human tester |
| Jam-and-Jingles disrupted event | `disruptedevent-short` | Pending human tester |
| Marmalade Spoon false accusation | `falseaccusation-short` | Pending human tester |
| Bramble Bell hidden motive | `bramblebell-short` | Pending human tester |
| Borrowed Honey Ledger altered record | `alteredledger-short` | Pending human tester |

Each row needs one completed record with the evidence above. A medium or long
run may replace the suggested short run when the tester chooses it before
reading the expected route. Add completed records below the table and replace
the row status only after the evidence is linked.

## Acceptance decision

The code and automated checks for the 15-Adventure pool are complete. The
remaining acceptance check is five independent blind playtest records, one
for each Scenario bundle. Issue #132 must stay open until all five records
pass or any linked fixes are resolved.
