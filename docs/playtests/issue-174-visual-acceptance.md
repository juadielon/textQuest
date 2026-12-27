# Issue 174 visual acceptance record

This record covers the responsive and visual acceptance work from issue #174.
It is separate from the blind-playthrough gate for the released story.

## Revision reviewed

- Revision: `1b446bd`
- Related pull request: #185
- Date reviewed: 27 December 2026
- Evidence: automated DOM, keyboard, focus, live-region, contrast and
  narrow-layout tests. Maintainer screenshots were produced during review,
  but their exact browser and viewport were not recorded as a formal pass.

## Recorded manual evidence

| Surface | Wide | Narrow | Result |
|---|---|---|---|
| Start card and story metadata | Reviewed | Not recorded | Screenshots were reviewed, but no durable viewport/device pass exists. |
| Ordinary investigation and command flow | Reviewed | Not recorded | Iterative screenshots were reviewed; a final formal pass is not recorded. |
| Carried items and recorded evidence | Reviewed | Not recorded | Browser review occurred; exact device and result record are missing. |
| Places and travel | Reviewed | Not recorded | Browser review occurred; exact device and result record are missing. |
| Conversation and failed command | Reviewed | Not recorded | Browser review occurred; exact device and result record are missing. |
| Autosave and save management | Reviewed | Not recorded | Browser review occurred; exact device and result record are missing. |
| Ending and recovery | Automated only | Automated only | Manual visual inspection is still required before #174 is closed. |

No final manual pass is claimed here. The implementation was reviewed
iteratively in the browser and several narrow screenshots drove focused
spacing and contrast corrections in PR #185, but a durable matrix still needs
the exact browser, viewport or device and pass/fail result.

No real screen reader was available. The operator accepted the keyboard,
label, focus, announcement and contrast evidence for #174. This record does
not claim or fabricate a screen-reader pass.

## Remaining manual check

Run a final wide and narrow browser pass at the same revision and add:

- exact browser and version;
- desktop viewport and narrow viewport or physical device;
- pass/fail for every row above;
- durable screenshot links that do not reveal hidden story details.

1. Use development solution mode only for the visual acceptance run.
2. Open the ending through the normal controls.
3. Confirm Ending copy, keyboard focus and the restore action are readable.
4. Restore the latest recovery point and confirm the run remains usable.
5. Recheck the ordinary save-error and bulk-delete confirmation surfaces.
6. Record the browser, exact viewport or device, pass/fail and any issue link.

Do not use screenshots that reveal hidden story details in public PR or issue
records. Once every row has exact browser and viewport/device pass evidence,
#174 can be closed.
