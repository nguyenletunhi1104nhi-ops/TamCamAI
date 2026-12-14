# Dashboard task interactions and shared data rules

## Scope

This change updates the existing Dashboard and reuses `/task/:id` and CalendarEventDialog. It does not redesign the Dashboard, change authentication, alter Firestore rules, or deploy the application.

## Data contract

- Tasks and calendarEvents are separate owner-scoped Firestore collections. Both screens subscribe to the same collections through shared hooks; Task Detail now also subscribes to its task document.
- `taskState.js` reads legacy status labels and `completed: true`. Canonical business values for new form writes are `todo`, `in_progress`, `completed`, `cancelled`; Vietnamese labels are a separate mapping.
- Explicit cancellation wins over a stale completed flag. Otherwise a completed status or true flag means completed. Cancellation is excluded from active/overdue counts and completion-rate denominators. Total-record counts still include cancelled records.
- Overdue means an active task with a deadline before the user's current local date. A past startDate alone does not establish an overdue deadline. Tasks without any date remain unscheduled.

## Completion timestamps

- Manual completion and Edit Task use an owner-checked Firestore transaction, which reads current state before applying lifecycle fields. A transition to completed stores a server timestamp in `completedAt`; editing an already completed task preserves that timestamp. Reopening or cancelling clears it.
- Create Task records the timestamp when created in completed state. The server Firestore action adapter applies the same lifecycle rules for AI mutations, retaining legacy requested status spelling for action readback compatibility.
- The existing write paths did not record `completedAt`. Legacy completed tasks still count toward lifetime completion totals, but are excluded from the daily completion graph when the timestamp is unknown. The graph explains the omitted count.
- No timestamp is inferred from deadline, startDate, updatedAt, or deployment time. Historical backfill should only use a trusted audit record with an actual completion transition; otherwise leave the date unknown. No historical data migration is performed here.
- Firestore Timestamp, serialized timestamp, Date, epoch milliseconds and ISO timestamp values can be read. Daily completion buckets use the browser's timezone. No user-selectable timezone setting exists in the current Settings implementation.

## Daily schedule rules

- `dailySchedule.js` is shared by Dashboard, Calendar time grid, month/agenda views and conflict suggestions.
- Scheduled tasks and calendar events are combined and sorted: all-day first, then start time. Calendar month/agenda additionally retains date-only tasks. Completed scheduled tasks remain visible as in Calendar; cancelled tasks/events are excluded.
- A valid linked event (`taskId`) owns the schedule slot and suppresses the duplicate task slot, including after the event moves to another day. Matching titles alone never deduplicate. Multiple separate events linked to one task remain distinct bookings. Linked events inherit task completion/cancellation state.
- Timed events with an IANA timezone are displayed in the browser's timezone; events without timezone keep their legacy wall-clock values. All-day dates remain civil dates and are not shifted across timezones. Multi-day events are clipped per day; timed events ending at midnight do not occupy the following day. Existing endDate semantics for all-day events are inclusive.
- Dashboard task rows open Task Detail using native links. Event rows are native buttons opening the existing dialog, with a separate link to the linked task. All-day events have a dedicated Calendar row and can be edited using the same dialog.
- Loading, unconfirmed cache and subscription errors are displayed separately from a confirmed empty calendar. No new composite Firestore index is required.

## Interaction behavior

- Dashboard task cards are native links with hover, focus-visible and active feedback. Mouse, touch and Enter use native browser navigation; no custom keyboard handler is needed.
- There are no nested action buttons inside the task link. Editing and completion remain in Task Detail, so card navigation cannot intercept those actions.
- Task Detail updates without a full page reload. Dashboard, Analytics, Task List and Calendar consume Firestore snapshots after changes.

## Validation

- `npm run test:dashboard-sync`: status aliases/cancellation, overdue versus no deadline, unknown historical completion dates, timestamp preservation/reopen, timezone date boundaries/DST, all-day and multi-day schedules, linked deduplication, native link semantics, component updates from mocked Firestore snapshots, existing event dialog reuse, unconfirmed cache versus empty state, listener cleanup and server adapter transaction behavior.
- Existing Calendar interaction suite and server AI task/calendar action suites are run as regressions.
- Targeted ESLint and production build are run for the change.

These tests use in-memory Firestore adapters and React component rendering. They do not claim a production Firestore write, real browser keyboard test, or deployment. Before publishing, verify a real signed-in test account through Dashboard → task details → edit/complete → Task List/Calendar, plus a separate all-day event and a linked event moved to another date.
