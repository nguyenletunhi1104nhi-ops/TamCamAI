# Phase 13D — Group Chat implementation

08/12/2026. **IMPLEMENTED AND LOCALLY VERIFIED; NOT DEPLOYED; CLOUD RELEASE GATED.**

## Foundation and approved product policy

Read Phase13A current-state/policy/rollout/verification and Phase13B implementation/security/tests/release-readiness. DEC01–08 approval comes from Phase13A §13 ledger. Workspace, membership, group tasks, canonical authority, revision and operation claims exist locally. Re-ran 13B integration/browser regression; evidence in [test report](TAMCAM_PHASE13D_GROUP_CHAT_TEST_REPORT.md). No Phase13C documents exist; human messaging has no dependency on group AI.

Additional user decisions for **human Group Chat only**:

1. New/rejoining members can view the entire history while canonical membership is active. Pagination remains mandatory; full-history entitlement does not mean loading all messages at once.
2. Own deleted messages display **“Tin nhắn đã xóa”**. Content is retained **indefinitely in backend**, inaccessible to members and workspace Owner through the MVP app. No restore/export/moderation API.

These decisions do not alter the generation-scoped private AI history or 30-day proposal for future 13C in DEC05. No role gains moderation rights. Owner/Leader cannot edit/delete others' messages. Own historical messages remain editable/deletable after rejoining while membership is active. There is no edit time window or edit-history retention in this MVP.

## Actual architecture

```text
Firebase Auth → existing authenticated /api/workspaces router
  → feature gate → per-UID route limiter → GroupChatService
  → shared 13B authority + Firestore transaction + operation claim
  → workspace-scoped channel/message/read-state documents

Browser → authenticated bootstrap GET /:wid/chat
  → real Firestore SDK listeners: own membership, workspace,
     channel, own read cursor, bounded message window
  → batched same-workspace task/reply/member references → React UI
```

No WebSocket service, dependency, AI provider call, AI conversation collection, personal-task copy, file-storage pipeline or personal schema change. All writes go through Node; client Rules are read-only. Backend checks current membership/workspace even for operation retries. Archive permits history reads and disables every write, including read cursor.

## Stored schema

| Path | Actual fields/contract |
| --- | --- |
| `workspaces/{wid}/channels/general` | `workspaceId,name:"Chung",type:"general",state:"active",createdBy,createdAt,schemaVersion:1,lastSequence,updatedAt`; created atomically on first send, not GET |
| `.../messages/{mid}` | `workspaceId,channelId:"general",senderId,senderName,type:text\|task_reference,content,taskId,replyTo,clientRequestId,sequence,revision,createdAt,updatedAt,editedAt,deletedAt` |
| `.../readStates/{uid}` | `userId,generation,lastReadSequence,lastReadMessageId,lastReadAt`; own UID only |
| `workspaces/{wid}/chatRetention/{mid}` | Private deletion-time `workspaceId,channelId,senderId,content,replyTo,taskId,revision,retainedAt,retention:"indefinite"`; no expiry/TTL |
| `workspaceOperationClaims/{hash(uid:operationId)}` | Existing 13B claim: scope/kind/canonical payload hash/minimal result/time; no plaintext message |

`mid = SHA256(uid + ':' + operationId)`. IDs are validated. `sequence` is a channel-local server-assigned contiguous position, not a timestamp invented by the client. All stored mutation times use server timestamps. Sender name comes from membership; avatar is a local initial, not an external profile lookup. Task and reply previews are live references, not copied content. Deleted public records blank content, null references, set tombstone time and increment revision in the same transaction as private retention.

## API

Prefix `/api/workspaces`, parent authentication required; all responses `private, no-store`.

| Method/path | Body | Authorization/result |
| --- | --- | --- |
| GET `/:wid/chat` | — | Current active member, active/archived workspace; bootstrap channel/read state, not history dump |
| POST `/:wid/chat/messages` | `operationId,content,replyTo?,taskId?` | Active workspace/member, canonical same-channel reply/task; returns message ID/sequence/revision |
| POST `/:wid/chat/messages/:mid/edit` | `operationId,expectedRevision,content` | Own undeleted message; revision checked |
| POST `/:wid/chat/messages/:mid/delete` | `operationId,expectedRevision` | Own message; private retention + public tombstone |
| POST `/:wid/chat/read` | `operationId,messageId` | Own generation-scoped monotonic cursor derived from actual stored message |
| GET `/:wid/tasks/:tid` | — | Added to existing workspace service to revalidate current task access on detail navigation |

Unknown/protected fields reject; content <=4,000 UTF-16 code units and nonblank for text. Task-only messages are allowed. Send limit30/min/UID, edit+delete share30/min/UID, read20/min/UID, plus existing Node global limiter. Limits are process-local, not distributed.

## UI and lifecycle

Route `/workspaces/:wid/chat`; navigation from existing Workspaces page, task-sharing link and return links. Existing AI `/chat` remains separate. Composer auto-expands with bounded height; Desktop Enter sends, Shift+Enter and mobile Enter insert newline; composing/IME Enter never sends. Synchronous lock prevents repeated submit. Draft is kept on recoverable request failure and scoped/reset on account/workspace changes. Pending outbox keys survive a database listener arriving before an HTTP failure; retry reuses the exact key/payload. Only backend acknowledgement sets local `sent`; persisted message acknowledgement comes from server SDK snapshot.

Initial message window30, server query maximum120, at most120 rendered records. Older loads expand30 until120; subsequent loads switch to the preceding30-slot page. Existing loaded messages stay live for edits/deletes. Reading old messages freezes the upper sequence bound and shows the true number of newer positions; explicit latest button restores latest30. No persistent group cache. Cleanup/epoch/account/workspace guards prevent late results crossing scopes. Offline/cache snapshots hide stale messages until a server snapshot returns; own-membership listener clears the UI promptly on revoke.

Unread is `lastSequence - own lastReadSequence`, including own/deleted message positions, disclosed in tooltip. No aggregate unread listener for every workspace. Read cursor updates after5s visible/connected/near-latest-bottom, uses current message sequence and server time, and never moves backward. Archive leaves the cursor unchanged.

Task sharing reads current same-workspace task/status/deadline/assignment generation in batches of up to10 IDs. Opening the card uses existing Workspaces task/progress UI filtered to the canonical task, with a fresh backend authorization check. Missing/denied task shows unavailable. Reply source edits/deletes propagate without retaining copied snippets. Safe text rendering allows only http(s) links without credentials; no HTML execution.

Layout uses existing tokens/soft pink, flex/min-height, `dvh`, current visual viewport and safe area. A single feed scrolls; input may scroll at its height cap. No fixed viewport canvas or forced fixed column count. Browser widths and actual feed measurements are in the test report; physical mobile keyboard and pinch zoom still require staging/device checks.

## Changed files

- Backend: `server/utils/groupChatService.js` (new); `server/utils/workspaceService.js` (export shared transaction authority; task read); `server/routes/workspaces.js` (chat routes/limits/feature gate); `firestore.rules` (additive group-chat reads only).
- Frontend: new `src/hooks/useGroupChat.js`, `src/hooks/useGroupChatReferences.js`, `src/pages/GroupChat/GroupChat.jsx`, `GroupChat.css`; existing `Workspaces.jsx`, `MainLayout.jsx`, `AppRoutes.jsx`, `src/services/workspaceApi.js` (flag and localized errors).
- Examples: `.env.example`, `server/.env.example`; `package.json` adds two local test commands. No package/lockfile dependency changes in 13D.
- Verification: `scripts/group-chat-emulator-test.mjs`, `scripts/group-chat-browser-test.mjs`; only these three Phase13D documents. Existing dirty changes from earlier phases are preserved.

## Enablement and staging preparation

Defaults remain `VITE_GROUP_CHAT_ENABLED=false` / `GROUP_CHAT_ENABLED=false` in examples; both workspace flags must also be enabled. Real `.env`, cloud config, model, database and deployments were not modified. Local diagnostic build with flags true is not a release artifact.

Before authorized staging release: satisfy 13B clean-source/config/IAM/effective-Rules gates; review group-only Rules/index delta without overwriting drifted personal rules; verify actual Firebase issuer/token, current Auth directory lookup, real network SDK delivery/revoke, multi-tab account changes, device keyboard, load/transaction contention, logs/redaction and rollback. Use synthetic staging data only. Do not infer effective cloud security or readiness from emulator success or a reachable URL. Existing Phase12 live quality/human review dependencies remain independent of this non-AI module.

Rollback: stop frontend/backend flags, unsubscribe clients and use reviewed canonical membership/Rules controls if cloud reads must stop. Backend flag alone does not disable Firestore reads. Preserve committed chat/claims/private retention; do not delete history as rollback. No Production deployment is authorized by this implementation request.
