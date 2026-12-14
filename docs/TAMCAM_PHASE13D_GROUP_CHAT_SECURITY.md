# Phase 13D — Group Chat security

08/12/2026. Local implementation and emulator verification; **no cloud security claim or deployment**. [Implementation](TAMCAM_PHASE13D_GROUP_CHAT_IMPLEMENTATION.md), [evidence](TAMCAM_PHASE13D_GROUP_CHAT_TEST_REPORT.md).

## Authorization matrix

| Operation | Active Owner | Active Leader | Active Member | Outsider/revoked |
| --- | --- | --- | --- | --- |
| Read complete human history, including pre-join/rejoin | Yes | Yes | Yes | No |
| Send/reply/share canonical same-workspace task | Yes | Yes | Yes | No |
| Edit/delete own message | Yes | Yes | Yes | No |
| Edit/delete another sender's message | No | No | No | No |
| Read own/update own cursor via backend | Yes | Yes | Yes | No |
| Read/write another user's read state | No | No | No | No |
| Read deleted-content vault via app/SDK | No | No | No | No |
| Direct client writes | No | No | No | No |

Archived workspace + active membership: history reads only, every mutation denied. Fixed roles and canonical `workspace.ownerId` are inherited from 13B. No client-provided `senderId`, UID, workspace, channel, sequence, time, revision override or derived metadata accepted. Endpoint scope is validated before DB path construction. Task and reply IDs are looked up under that workspace's canonical paths, not client-supplied resource paths. Shared task viewing does not expand assignment-only editing rights.

Every write reuses `createWorkspaceTransactions`: read workspace + active membership + operation claim, validate target and revision, write mutation + receipt atomically. Revocation/archive competes with these reads in the same transaction: a send can validly commit **before** revoke/archive, but not using authority already revoked in its committed serialization. Current authorization is rechecked before returning an idempotent result. Receipt keys bind authenticated UID + workspace + operation kind/target + canonical payload fingerprint. Same-revision edit permits one effective winner. Retried deletion cannot overwrite the private original with blank content.

## Firestore client boundary

Only `general` channel supported. Active members can get channel/messages, list messages with explicit limit <=120, read their own cursor. Channel listing, collection-group scans, foreign/non-general scopes, all direct writes and private-vault/operation-claim access deny. Existing workspace/member/task read rules remain, personal rules are not broadened for chat.

Own membership and workspace listeners run alongside channel/message/cursor listeners. UI invalidates epoch, aborts pending API operations, clears displayed messages/outbox/draft/references, unsubscribes and disables composer on authority failure. Switching account/workspace also cleans subscriptions and guards render itself by scope. Cache snapshots cannot repopulate displayed history offline. No persistent group caching was added.

Emulator observation: a dependent `Rules get(membership)` change did not always immediately close an otherwise unchanged message query. The Rules test triggers a subsequent real message update to verify the stream then denies. Separately, the actual browser membership listener was verified to remove messages immediately after revoke **without posting another message**. Fresh SDK/backend reads deny after revoke. This does not prove identical timing on cloud or revoke information already read/saved by a person.

## Deleted content — explicit user policy

User approved indefinite backend retention. Deletion transaction stores the deletion-time content/references in `workspaces/{wid}/chatRetention/{mid}` and blanks public content/references, then commits both together. Public history and live reply previews show tombstones. No restore, archive export, moderation or retention-vault read API exists; SDK vault reads deny even for workspace Owner and original sender. A workspace Owner is not a cloud IAM administrator.

Private vault has no TTL or expiry. It retains the final text at deletion, not every prior edit. Admin SDK/cloud IAM operators with sufficient privileges can still access it; this is not end-to-end encryption or guaranteed physical erasure. Cloud IAM, backups, account/workspace deletion handling, retention exceptions and operational access auditing must be reviewed before release. Do not silently treat indefinite retention as approval for public restore, extra logging or AI ingestion.

## Content and abuse controls

Messages are plain React text nodes. Only validated http(s) links without embedded credentials become clickable, using `noopener noreferrer`; javascript/data/HTML/script text cannot execute. No user code or Markdown HTML rendered. Same renderer is used for temporary outbox. Reply text is React-escaped and truncates preview; task title/status similarly escaped. Input <=4,000 code units; backend rejects unknown fields and invalid refs; existing server JSON body limit remains. Route-level authenticated-UID limits protect send/change/read, return429+Retry-After and do not trust body UID/IP headers. Limits are process-local; multi-instance deployment requires an evaluated shared limiter/abuse policy, not a claim of distributed enforcement.

Group Chat service has no AI imports/calls, prompt execution, arbitrary DB query, personal collection access or file attachment pipeline. Existing group AI/RAG/action deny boundary remains. No token, plaintext message or retained text is written by these handlers to application logs or operation receipts. Test reports contain synthetic fixture text only. No new API keys/secrets/dependencies; Firebase browser config is not an AI API key. Retained message text is intentionally private database content, not diagnostic logging.

## Release gates

- Preserve 13B canonical rules and cloud isolation; group-only reviewed Rules deployment, no permissive wildcard to resolve access errors.
- Audit effective staging Rules/IAM/current Firebase token and Auth identity lookup. Test-only Auth Emulator verification is never installed in Production.
- Clean source manifest and compatible frontend/backend flags; no promotion of the existing dirty checkout/diagnostic dist.
- Real staging revocation/rejoin/account switch, archived writes, original task rights and personal regression. Physical devices, weak networks, concurrent load and rate-limit topology remain unverified.
- Verify no logs expose token/invitation/message/vault data, backup/retention access policy and rollback including direct Firestore reads.

Moderation/reporting/restore/AI integration and message-search infrastructure remain outside MVP. They require separate approved policies and implementation rather than silently inheriting Owner privilege.
