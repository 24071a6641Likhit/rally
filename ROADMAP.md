# Rally roadmap

## Working in the local demo

- [x] Club proposals, review, discovery, registration and team invitations
- [x] Capacity checks, live schedule conflicts, private academic warnings and shortlist choices
- [x] Personal QR passes, typed pass codes and supervised check-in exceptions
- [x] Read-only instructor lists with dated class matching and corrections
- [x] Automated tests for registration races, eligibility, passes and class overlap

## Next for a judge demo

1. Test the physical camera on a phone with a second device displaying a pass. Check denied camera permission, typed entry, a duplicate scan and a mismatched identity.
2. Rehearse the [walkthrough](README.md#four-minute-walkthrough) on narrow and desktop screens. Verify that registration alone leaves class counts unchanged and that ending the session early shortens the matching lab interval.
3. Work through the remaining [acceptance cases](PRODUCT.md#10-acceptance-tests), especially separate daily sessions, section changes and multiple corrected evidence sources.
4. For a hosted demo, isolate each visitor's fictional records and session. Replace the selectable identity header before exposing the API. Verify that a second visitor cannot edit the first visitor's scenario.
5. Record a 3–5 minute walkthrough, check the repository instructions from a fresh clone and verify submission links.

## Before real campus use

- Verify institutional identity and roles. Agree on who can verify arrivals and correct mistakes.
- Validate dated timetable and enrollment imports, including segment changes, holidays, cancelled meetings and incomplete files.
- Agree on retention, access and correction procedures with the institution before handling real records.
