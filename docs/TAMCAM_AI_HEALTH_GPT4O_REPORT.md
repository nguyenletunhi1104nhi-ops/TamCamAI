# AI health and GPT-4o verification — 2026-12-04

Released commit: `7a50218a2a2de9ab5a00f04df7c6570c8ac10b02`, published to `codex/release-20261203` and Firebase Hosting. The cancelled basic-chat redesign was excluded using a separate clean worktree, `.health-release.local`.

## Requested health:ai check

The original unauthenticated CLI call returned 401 from protected AI endpoints. With the disposable account's Firebase ID token, all three production checks passed. After the model switch, Node health returned 200 in 1555ms, FastAPI health 200 in 497ms, and the real provider probe 200 in 1890ms with `provider=openai`, `model=gpt-4o`, `probe=completed`, response `OK`.

The CLI now has a bounded timeout and reports the missing Firebase token explicitly instead of implying a missing provider key on a 401.

## Direct /health and provider configuration

User approved storing the existing OpenAI key on Render service `TamCamAI-1` (`srv-d9j37dsm0tmc73abl230`). Configured `AI_PROVIDER=openai`, `OPENAI_MODEL=gpt-4o`, and `OPENAI_REASONING_MODEL=gpt-4o`. Other environment settings were preserved. The provider-setting deployment was `dep-dc8rf6vlk1mc73963eag`.

The existing key first passed a direct OpenAI `gpt-4o` request. The deployed authenticated `/health?probe=ai` subsequently reported OpenAI / GPT-4o ready. A real deployed `/chat` response also reported `metadata.provider=openai`, `metadata.model=gpt-4o`, in 3812ms. Credentials were kept out of Git and frontend assets.

## Chat recovery and today's tasks

The frontend previously limited its initial provider probe to 5 seconds, cached a failure for five minutes, and never rechecked after the initial effect. The new authenticated monitor allows a bounded 60-second startup probe, caches only success, automatically retries failure after 15 seconds, and rechecks on focus/online events. The banner shows connection progress and provides a manual retry button. Cache entries are scoped to service URL and user ID; stopped monitors cancel requests and ignore late responses.

The task date query used the server's `date.today()`, while notifications used the browser's local date. This could disagree in Vietnam's early morning while the server was still on the previous UTC date. Relative date queries now use the user timezone from context, defaulting to Asia/Ho_Chi_Minh. The two frontend fallback comparisons also use local calendar dates instead of UTC ISO dates.

Public browser verification: readiness progress disappeared after a successful probe, no unavailable warning remained, and the quick action “Hôm nay cần làm gì?” returned the synthetic “đi thi — kiểm thử hôm nay” task dated 2026-12-04. No existing user task was accessed or modified during verification.

## Regression checks

- ESLint and production build passed.
- AI monitor regression passed: stale failure recovery, timeout, authenticated request, automatic/manual retry, account-scoped cache, overlapping request guard, abort and cleanup.
- Five Python checks passed for Vietnam/UTC date boundaries, invalid timezone fallback, today's task, deadline deduplication and tomorrow's query.
- Existing onboarding/notifications/quick action/greeting checks passed.
- Existing AI review UX checks: 8/8 passed; chat smoke check passed.

Evidence: `artifacts/health-fix.local/api-result.json` and `artifacts/health-fix.local/cleanup-result.json`. The disposable account and test records were removed after verification. Server audit/action logs are intentionally retained.

Render's free-instance cold start can still delay an initial request. The fix handles that delay and recovery; it does not turn the free service into an always-running instance.
