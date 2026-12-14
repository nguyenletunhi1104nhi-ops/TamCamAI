# Phase 13B — Security implementation và giới hạn

08/12/2026. Policy: [DEC approval ledger](TAMCAM_PHASE13A_ARCHITECTURE_POLICY.md#13-approval-ledger-hiện-hành--08122026). Implementation source: [report](TAMCAM_PHASE13B_IMPLEMENTATION.md). Đây không phải chứng nhận Production security.

## RBAC/field flow

Firebase token verifier → req.authUser.uid/claims → group feature gate → strict body allowlist → workspace/member canonical authority trong transaction → role/resource/assignee generation → expectedRevision/business validation → atomic resource+receipt commit. Admin SDK không chịu client Rules; không bỏ bước authorization do token đúng. Unknown role/scope/state không cấp quyền.

| Operation | Owner | Leader | Member |
| --- | --- | --- | --- |
| Group/task read | Allow active membership | Allow | Allow chung |
| Create/invite/assign | Allow | Allow; invite Member only | Deny |
| Progress | Allow | Allow | Chỉ assigneeId + generation hiện tại |
| Revoke | Non-owner target only | Deny | Deny |
| Role/archive/leave/transfer/editor/delete | Chưa expose trong slice | Chưa expose | Chưa expose |
| AI/RAG/calendar/doc actions nhóm | Deny | Deny | Deny |

Progress chỉ status todo/in_progress/completed **hoặc** existing itemId + completed boolean. Không cả hai loại operation; không whole checklist objects hoặc nested title/id/order changes. Top-level completed/completedAt/progress/title/deadline/priority/assignee/owner/scope/updatedBy/revision patch deny. expectedRevision là precondition, không giá trị revision mới. Status completed → reopen đặt completedAt null; complete transition tạo server timestamp; same value no resource update. Checklist không auto-complete task, task complete không auto-check items. Cancelled progress deny. Shared `taskLifecycleFields` giữ logic personal/legacy không sửa.

## Invitation/identity

32 random bytes/256 bits; server chỉ SHA-256 hash; 48h expiry server clock. Email normalize trim, domain lowercase, local-part giữ nguyên, không plus/dot alias. Không public email lookup. Accept dùng signed token claims **và** current Firebase Admin Auth getUser(uid): exists, not disabled, verified, email matches token+recipient. req.authUser.claims.email_verified được đọc đúng shape verifier. Lookup thất bại trả 503, không chuyển sang weaker identity path. Auth lookup ngoài transaction, không tuyên bố cross-service atomicity với Firebase Auth: current account có thể đổi sau lookup; đây là residual boundary cần staging/account lifecycle review.

Transaction đọc workspace, invite, actor target membership, current issuer membership và recipient invite epoch. Không grant theo role client; active existing target không bị overwrite. Hai accept đồng thời chỉ một generation; replay accepted link chỉ trả alreadyAccepted nếu UID/generation vẫn active, không tăng revision/grant. Revoke tăng email epoch, invalidate pending link cũ; old accepted link không resurrect membership. Rejoin tạo generation mới, assignment cũ không cấp quyền lại tới khi manager assign lại. Không xóa tài nguyên nhóm khi revoke.

Không gửi email invite tự động. UI chỉ gọi Firebase sendEmailVerification khi người nhận yêu cầu; “đã yêu cầu gửi” không chứng minh email đã tới. Cần Firebase Auth user-read IAM tối thiểu và delivery/refresh tests ở staging, chưa cấp thêm IAM trong đợt này.

Automatic Firebase Analytics không initialize trên invitation entry; fragment token không đợi React mount mới được bảo vệ khỏi automatic page-location collection. UI bỏ fragment khỏi address và không persist token. Browser harness redacts 64-hex invite token trong failure message trước lưu/in console; không sửa outcomes của failed runs cũ. Chưa chứng nhận extension/proxy/browser-history bên ngoài ứng dụng không ghi thông tin người dùng đã mở.

## Transactions/revision/idempotency

- Mọi business write dùng db.runTransaction, đọc authority và các dependent records trước writes. Revocation đọc/ghi member canonical; memberCount/workspace revision thay đổi atomic với accept/revoke. Pessimistic conflict/retry của Firestore sẽ chạy lại authorization; không cached role.
- expectedRevision mismatch → 409, không last-write-wins. Same operationId khác workspace/kind/target/payload → 409; same valid retry đọc receipt sau authorization hiện tại, không nhân đôi record.
- Receipt và domain write commit cùng transaction; callback không gọi email/LLM/HTTP/log transport. Audit tối thiểu nằm ở receipt; không log body/token/credential/private document.
- Task write đã commit trước revoke/downgrade/archive hợp lệ theo thứ tự commit; không tự undo. Tests race so server timestamps; cancellation frontend không bảo đảm chưa có DB write.
- Group operations default off; backend flag không thay Rules hoặc thu hồi byte đã đọc. Kill flag dừng API writes nhưng client read listeners vẫn theo Rules, cần policy riêng khi rollback.

## Firestore Rules

Chỉ thêm local group matches; không deploy. Group workspace get và member/task read yêu cầu active member, workspace active/archived, effective role valid. Client writes deny cho cả Owner. Task query cần workspaceId filter để thỏa Rules; foreign ID/member/unknown-role denies đã thử emulator. Invitations/memberSecrets/inviteEpochs/operationClaims client deny nhờ catchall. workspaceRefs read own UID chỉ ID discovery, không authority. Private recipient hash ở memberSecrets, không members directory.

Phần personal local Rules được giữ nguyên; đã khác snapshot Production từ trước: calendar local CRUD vs snapshot read-only; feedback/local logs-memory read vs catchall denies; vectors/execution cùng effective deny. Không bulk-promote local Rules hoặc sửa snapshot Production. Trước release cần lấy effective target Rules/index và review **group-only delta** cùng personal behavior được chủ sở hữu chấp nhận.

## AI boundary và cache

Node reject mọi `/api` personal endpoint có explicit group scope từ query/header/body/nested context/action, trừ group router; multipart kiểm lại sau parse trước extraction/provider. Python ASGI giới hạn body 256KB, đánh dấu raw unknown scope trước Pydantic; Firebase dependency xác thực trước trả 501, không provider call. Client không thể dùng scope invalid để fallback thành personal. Collections group tách nên UID-only personal readers không lấy group task mới.

Không thể nhận diện nội dung người dùng chủ động copy/paste như là “dữ liệu nhóm” nếu họ gửi nó thành văn bản personal không có scope; boundary bảo vệ truy xuất và hành động server, không tuyên bố phân loại nguồn gốc mọi ký tự. Documents text không được parse như instruction để cấp quyền.

UI group không persist data/permissions/invite token vào local/sessionStorage. Stored view được bind actor UID+workspace ngay trong render; subscriptions cũ unsubscribe, controller abort và epoch drop late replies. Native fields/buttons có disabled/read-only phù hợp; API vẫn là authority. Revoke khi listener nhận thay đổi xóa view; offline/Rule error fail closed view. Browser harness dùng fixture listeners, chưa chứng minh delivery realtime trên cloud; emulator đã chứng minh fresh client read bị deny sau revoke.

## Rủi ro còn lại / không tự khắc phục ngoài slice

Current cloud Auth IAM/verification email, effective deployed Rules/index, UI true Firebase listeners nhiều thiết bị, owner identity bị xóa external/recovery runbook, dependency vulnerability triage và load/read budgets chưa đủ evidence. Unknown role denies không thay IAM least privilege. Phạm vi 13C history/retention/RAG chưa implement; group routes đó vẫn deny. Không storage upload/ACL mới, không migration/Production records, không model đổi.
