# Calendar interaction fixes

Released to https://tamcam---ai.web.app/calendar on 2026-12-03.
Commit: `161f6ae` on `codex/release-20261203`.

## Changes

- Mini calendar uses the selected month and correct weekday offsets; month arrows and date buttons navigate the main week. Main-week day buttons select the day for the sidebar.
- Calendar search filters task and event titles/descriptions, including Vietnamese text without accents.
- Empty hour cells and “Tạo lịch” open an editable form with the chosen date/time. Opening or cancelling the form does not save.
- Standalone events open a dialog to edit or delete through the existing authenticated server action API. Delete requires a separate confirmation; duplicate submission is guarded synchronously.
- Each manual save intent has its own idempotency key, retained for retries. This permits changing an event back to earlier values after subsequent edits.
- Event layers pass clicks to empty cells; overlapping blocks use consistent widths. Multi-day events are displayed on each visible day, including across years.
- Priority and progress cards use actual tasks for the selected day. Priority links, all-tasks and AI Chat links navigate to their real destinations; placeholder tasks and fixed 75% progress were removed.
- Calendar reports subscription errors and resubscribes when authentication changes. The redundant page-level task subscription was removed.
- The current-time marker is restricted to today in the current week and does not intercept clicks.

## Verification

- `npm run lint`: passed.
- `npm run build`: passed.
- `npm run test:calendar-ui`: passed. Covers leap-year month navigation, exact grid date/time, multi-day events, selected-day task data/progress, duplicate submit guard, explicit delete confirmation and invalid time rejection. Actions are mocked in this component test.
- `npm run test:ai-calendar-actions`: passed.
- Public browser with a separate disposable account: selected January 2, 2027 from the mini calendar; main week and sidebar updated; Today and week navigation worked; searching unmatched text removed blocks.
- Public real-service flow: clicked December 3 at 09:00; created a new event; reopened it; changed its title and end time to 11:00; reopened the persisted change; changed back to the original title and 10:00; verified persistence. Invalid end time was rejected by the form.
- “Giữ lại” retained the event. Explicit delete removed it. The priority link navigated to the actual task route; the top create button opened a correctly prefilled form.
- The two seeded tasks produced 50% progress and only the unfinished task in priorities. No sample tasks appeared.
- Public HTML and Calendar bundle exactly matched the release build after deploy.

## Cleanup

Disposable user `0mr8XXDjWmQRBruH239ez3P9rn13` was deleted. Independent cleanup found zero documents, vectors, tasks, calendar events, conversations and feedback for that UID; temporary login credentials were removed from disk. Server action/audit history is intentionally retained.

Local cleanup evidence: `artifacts/calendar-ui.local/cleanup-result.json`.
Existing Firestore rules and backend permissions were not widened for this change.
