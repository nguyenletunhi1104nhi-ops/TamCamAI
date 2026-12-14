# Phase 13D — Verification report

08/12/2026, Asia/Ho_Chi_Minh. **LOCAL VERIFICATION PASSED; STAGING NOT RUN; NOT DEPLOYED.**

Implementation and deletion/history decisions: [implementation](TAMCAM_PHASE13D_GROUP_CHAT_IMPLEMENTATION.md). Security matrix, revocation behavior and cloud gates: [security](TAMCAM_PHASE13D_GROUP_CHAT_SECURITY.md).

## Executed checks and evidence

| Test | Actual outcome | Evidence / limits |
| --- | --- | --- |
| `node scripts/group-chat-emulator-test.mjs` | PASS17 integration groups | `artifacts/phase13d.local/emulator-1796725926136/report.json`; real Firestore transactions, client Rules and SDK listeners; identity directory fixture |
| `node scripts/group-chat-browser-test.mjs` | PASS13 multi-account browser groups | `artifacts/phase13d.local/browser-1796726465516/report.json`; actual browser Firebase Auth/Firestore SDK, Auth/Firestore Emulators, real Node router/services; **no fake Firestore listeners** |
| 13B emulator regression | PASS19 integration groups | `artifacts/phase13b.local/emulator-1796726166892/report.json`; actual transaction/Rules checks after shared-authority extraction |
| 13B browser regression | PASS5 groups,9 widths | `artifacts/phase13b.local/browser-1796726271508/report.json`; legacy harness uses fixture signing authority/identity directory/client listeners; do not confuse with 13D real-SDK harness |
| Task/Dashboard sync | PASS | `node --experimental-vm-modules scripts/task-dashboard-sync-test.mjs`; fixtures/component tests, not public end-to-end |
| Personal Calendar interactions | PASS | `node --experimental-vm-modules scripts/calendar-interactions-test.mjs`; component fixtures |
| Personal AI business/provenance/request lifecycle | PASS | `node scripts/ai-chat-business-test.mjs`; `node scripts/ai-chat-provenance-test.mjs`; `node --experimental-vm-modules scripts/chat-request-lifecycle-test.mjs`; mocked provider/transport/component fixtures, not live GPT quality |
| Operational security regression | PASS | `node scripts/ai-operational-security-test.mjs`; real RSA verification fixtures/metrics and secret-format scan of37 built JS assets; scan is not a guarantee against all secret encodings |
| Targeted ESLint | PASS, exit0 | Changed backend service/router, both chat hooks, GroupChat, Workspaces, layout/routes/API client; not a claim that whole dirty-repository lint is clean |
| `npm run build` with local workspace/chat flags true | PASS, exit0 | Diagnostic build; actual cloud `.env`/model/config untouched; not promoted/released |
| Source integrity | PASS for240 baseline source/config hashes | `artifacts/phase13d.local/integrity-report.json`; only eight intended existing hashed paths changed, none missing. Other13D additions/example flags are listed in implementation manifest. HEAD/branch unchanged, no staging/reset/commit/push |

Warnings observed: Node metadata lookup in local Admin emulator setup; expected Rules `PERMISSION_DENIED` assertions; existing experimental VM/react-test-renderer deprecation warnings. These are not treated as cloud outages or hidden failures.

## Group Chat coverage

Firestore17 groups cover:

1. Empty bootstrap without fabricated channel/messages.
2. Actual member listener receives one server-confirmed message under duplicate concurrent send.
3. Concurrent senders get unique consecutive sequences.
4. Sender/scope/metadata injection, blank/oversize body rejection.
5. Anonymous, outsider and cross-workspace reads/mutations denied.
6. Owner cannot edit/delete another sender's message.
7. Concurrent own edit at one revision: one effective winner, live edit time.
8. Same-channel canonical reply; foreign reference denied, no copied source text.
9. Same-workspace task reference; personal/foreign task rejected, no copies.
10. Public deletion tombstone and indefinite private retention; sender/Owner vault reads denied.
11. Private monotonic generation-scoped server-time read cursor.
12. Direct writes, unbounded/limit121 queries and collection-group scans denied by actual Rules.
13. Initial30/history pagination continuity and isolation.
14. Revoke/send race ordering; fresh access/mutations denied; stream denies after subsequent real message change.
15. Rejoin/new member full-history policy, old cursor not inherited.
16. Operation replay across workspace/payload denied without duplicate.
17. Archive/send race; read-only history, mutation denial.

Browser13 groups cover:

1. Separate account contexts, actual Auth SDK tokens, send/receive without reload and no duplicate.
2. Own edit, reply source update, public tombstone plus private retained text; no UI moderation bypass.
3. Visible/latest read cursor reaches channel sequence and shows0 unread.
4. Deliberate lost HTTP response **after database commit**; draft retained, repeated submit reuses operation key and DB has one message.
5. React-escaped XSS/unsafe protocol text, safe link rendering, multiline and Vietnamese IME Enter does not submit.
6.30-slot latest window, older-page load, frozen older reading and true new-message jump control.
7. Actual SDK `disableNetwork` hides cached messages/disables composer; reconnect restores server snapshots exactly once.
8. Canonical Group Task card and detail navigation with current backend authorization; task count unchanged.
9. Ten viewport widths, long unbroken text, composer visible and feed height measured.
10. Workspace navigation unmount and no cross-scope history/content.
11. Membership listener removes UI on revoke **without needing another message write**; reload old URL denied.
12. Archive remains readable with disabled composer; real Auth SDK sign-out removes scoped content.
13. Actual HTTP401, feature-disabled501, authenticated outsider404, per-UID31st send429+Retry-After without writes.

Earlier failed runs were corrected rather than counted as passes. Auth Emulator canonicalizes email casing, so synthetic setup now uses `getUser().email`; security policy was not relaxed. Explicit textarea accessible names fixed value-dependent label lookup. Network-response-loss testing uncovered premature removal of operation metadata when the SDK beat HTTP; fixed by retaining operation keys until HTTP success. Dependent-Rules stream reevaluation limitation is documented in security report rather than claiming instantaneous query termination.

## Responsive measurements

All recorded page widths equal viewport width; no horizontal page overflow. Heights850 except614×678. Measurements from the successful13-group run, not estimated improvement percentages:

| Width | Feed height | Composer bottom |
| --- | --- | --- |
| 320 | 547 | 849 |
| 375 | 547 | 849 |
| 390 | 547 | 849 |
| 430 | 547 | 849 |
| 614 | 403 | 677 |
| 768 | 557 | 849 |
| 1024 | 557 | 849 |
| 1280 | 557 | 849 |
| 1440 | 557 | 849 |
| 1920 | 557 | 849 |

Screenshot `artifacts/phase13d.local/browser-1796726465516/mobile-390.png` captured at390×850 and visually inspected. Headless Chromium resize is not real iOS Safari, physical keyboard, pinch zoom or assistive-technology verification.

## Reproduction and environment safety

Use dedicated local demo emulators. Both runners fail closed without explicit loopback Firestore host; browser runner also requires explicit loopback Auth host. Project IDs are hardcoded `demo-tamcam-phase13d-policy` (integration), `demo-tamcam-phase13d` (browser). Setup/cleanup clear only these demo Firestore projects and synthetic Auth accounts A/B/C. Browser network intercept permits localhost only; no production, OpenAI, xAI or Google cloud requests. No new test dependencies installed.

```powershell
$env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8093'
npm run test:group-chat:emulator
$env:FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9098'
npm run test:group-chat:browser
```

Start Firestore Emulator8093 and Auth Emulator9098 first. Evidence/fixture HTML/JS/CSS/screenshots live under local artifacts, not the product bundle. Test-only Auth Emulator verifier and SDK hooks are never added to production auth code.

## Performance/cost limits

Observed bounds: initial30, window/query limit120, reference queries in chunks10, read debounce5s, synchronous submit lock, cleanup on navigation and HTTP retry using same key. No billing counters, production latency/P95, load ceiling or Firestore cost savings were measured. A normal send logically writes message+channel+claim; edit message+claim; delete vault+tombstone+claim; cursor cursor+claim (no-op may write claim only). These are code-path document counts, **not billed-read/write measurements**; transaction retries and listeners incur additional work. Channel sequence is one contention point; no scale-throughput guarantee.

## Remaining gates / status

| Area | Status |
| --- | --- |
| Human chat MVP code + real local SDK/Rules behavior | IMPLEMENTED / LOCALLY VERIFIED |
| Personal/13B regressions listed above | PASSED within stated fixture/emulator scopes |
| Actual cloud token issuer, IAM/Auth lookup, effective staging Rules/index | NOT VERIFIED in13D |
| Physical devices, accessibility tooling, real cloud offline/reconnect, load/billing | NOT TESTED |
| Indefinite retained data operational IAM/backup/deletion policy | RELEASE REVIEW REQUIRED |
| Clean source/config manifest, compatible flags, reviewed group-only cloud Rules delta | RELEASE GATE; current dirty tree not a release artifact |
| Existing Phase12 live quality/human evaluation | Not repeated/claimed resolved by non-AI chat tests |
| Staging / Production deployment | NOT DEPLOYED; flags default off |

Do not automatically enable Group Chat until 13B foundation cloud gates and relevant staging checks are satisfied. No moderation, AI context ingestion, restore, extra channel types or new file pipeline shipped. No changes to existing personal AI model/chat behavior by this phase.
