# The Last Broadcast blind playthrough

**Date:** 28 December 2026  
**Tester:** Copilot running as a fresh player through the rendered game  
**Environment:** Docker Vitest with the Happy DOM rendered play screen  
**Tested revision:** `43925eac0d9cd191d56d910a19a968c51301399d`  
**Result:** **Pass after revision** for the simulated blind command loop  

This was not an independent human playtest or a real screen-reader check. Those
release gates remain open.

## First run

The player understood the Objective from the opening scene and reached the
complete Ending through typed commands and normal Hints. The run completed, but
three visible evidence sources did not match their parser names. The third Hint
stage could also name corroborating evidence after the main case fact was already
proved, which did not help with the remaining requirement.

The player used several full Hint cycles. No wrong theory became impossible to
test or recover from. The linked evidence, reactive scene prose and final
explanation were clear enough to support a consistent account from in-game
facts.

Result: **Revise**.

## Follow-up run

The visible evidence names were aligned with their parser targets, and the final
Hint now follows the next unproved case fact. A fresh rendered-screen replay used
only typed commands and the visible source names, with no Hints or walkthrough.
It completed the investigation and displayed the authored Ending in 32 turns.

The player could explain the conclusion from the timing, access, physical trace,
financial and recorded-warning evidence without receiving new evidence in the
Ending. The connected scene changes, notebook and final explanation made the
investigation feel coherent.

Result: **Pass** for this command-level simulation. This record does not replace
the independent human playtest required by the one-story release.

## Observations

- The opening gave the Objective before any command.
- Direct commands with names shown in scene prose worked after the revision.
- The wrong-conclusion choices remained visible and recoverable.
- The save-shaped command replay reconstructed the same completed state.
- Keyboard layout, narrow-screen presentation and real assistive technology were
  not assessed by this run.
