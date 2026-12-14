# Phase 13B — Workspace, RBAC và công việc nhóm

08/12/2026, Asia/Ho_Chi_Minh. Người dùng trả lời “duyệt” DEC-01–08 sau Final Review; authority: [approval ledger §13](TAMCAM_PHASE13A_ARCHITECTURE_POLICY.md). Không xem những nhãn PENDING trong lịch sử 13A là approval mới hoặc ngược lại.

**Local slice: IMPLEMENTED. Overall Phase 13B: PARTIALLY IMPLEMENTED (cloud identity/staging chưa xác minh). Verification: EMULATOR VERIFIED + LOCAL VERIFIED trong phạm vi ghi tại test report. Deployment: NOT DEPLOYED.** Không tự chuyển 13C.

## Baseline và phạm vi

Checkout `main`, HEAD `579627deed39830c04b2a6f0b553a8dfa34ad1d9`, 278 Git status entries trước viết code; dirty baseline giữ nguyên, không reset/stage/commit/push. Source runtime/local khác release 6d0bdb7 như audit 13A; đây không phải release artifact được promote. Thay đổi được thêm trong working tree hiện tại, không trộn bằng reset/checkout các sửa có sẵn.

Slice duyệt: Create Workspace → Invite Member → Accept Invitation → Create Task → Assign Task → Update Progress → Revoke Membership. Có scoped list/detail, directory, pagination, link mời một lần, UX xác minh email, role read và context switch tối thiểu. Không full task editor/cancel/delete, role-management/leave/transfer/archive UI/API, Kanban, group Calendar/Documents/Analytics/AI/reminders. Role Leader được test bằng seed canonical membership trong emulator, không giả đã có UI promote role.

## Requirements và file plan/actual

| Requirement | Implementation task/source | Security requirement | Tests | Acceptance |
| --- | --- | --- | --- | --- |
| FR01/FR04 scope/RBAC | `server/utils/workspaceService.js`; `server/routes/workspaces.js` | UID token, canonical workspace/member role/state; unknown deny | W01–09/W11–12/W14–18 variants | Một user role khác nhau ở GA/GB; không global role |
| Create Workspace | service.create + transaction | Không tin ownerId; atomic workspace/owner/ref/receipt | R05/R06 variants create | Retry tạo đúng một group |
| Invite/accept | service.invite/accept | Token hash/48h, verified current Auth account, current issuer, epoch, generation | R07–10 | Một grant; old accepted/pending link không resurrect revoke |
| Create/assign task | service.createTask/assign | Assignee active/generation, immutable scope, revision | W07/W12, R02/R04–06/R14 | Không task/event mirror personal |
| Progress | service.progress + shared taskState.js | Assigned Member status/toggle only, nested/derived/unknown deny | W08/W09/W11/W12/W15 | Server timestamp hoàn thành; checklist độc lập status |
| Revoke | service.revoke | Owner-only non-owner, transaction, invalidate invite epoch | R01/R10/R13/R14; owner-target R11 variant | Task giữ, former member deny, rejoin cần reassign |
| Client read Rules | additive section firestore.rules | Active group read; role valid; client write deny kể cả Owner | Real emulator W14/W18 | Query task phải filter workspaceId, no private invite/secrets/claims reads |
| Group AI boundary | Node workspaceBoundary + Python WorkspaceBoundary/require_firebase_user | Reject explicit/nested group scope trước handler/provider; no fallback | A01 variants + FastAPI auth tests | Personal payload vẫn đi đường cũ |
| UI/scoped cache | Workspaces.jsx/css + workspaceApi.js | Abort/epoch + render actor/scope guard, no persistent group cache/token | Browser switch/flow/9 widths | No stale group overwrite; zero page overflow observed |
| Personal compatibility | Minimal routes/sidebar/header/login return-state wiring | Không sửa personal data schema/mutation/query semantics | Sáu fixture cũ + welcome + 83 Python tests | Không lỗi mới trong suites đã chạy; không claim full cloud regression |

## Data model thực tế trong code

- `workspaces/{wid}`: name/description, ownerId, createdBy, active/archived, memberCount, revision, schemaVersion, server timestamps. ownerId canonical; Owner membership lưu role member, effective role owner được derive.
- `members/{uid}`: role leader/member, state active/revoked, displayName, generation, revision, joinedAt/invitedBy/revokedAt. Không recipient email/token/hash trong public directory.
- `memberSecrets/{uid}`: recipientHash, Admin-only; `inviteEpochs/{emailHash}` vô hiệu các pending link cũ khi revoke, không scan vô hạn.
- `invitations/{iid}`: recipientHash, tokenHash, epoch, invitedBy, member role, state, expiresAtMs, revision, acceptedByUid/acceptedGeneration và timestamps. Không lưu plain token/email. Raw token trả một lần khi issue; replay không tái cung cấp link bí mật.
- `tasks/{tid}` trong workspace: title/description/deadline/priority/checklist; assigneeId+assigneeGeneration; status/completed/completedAt; createdBy/updatedBy/server timestamps/revision/schemaVersion. Không dùng label assignee legacy làm authority.
- `users/{uid}/workspaceRefs/{wid}`: ID-only discovery, server write; không cấp quyền. Backend resolve canonical membership lại trước trả group.
- `workspaceOperationClaims/{hash(uid:operationId)}`: actor/workspace/kind/payload fingerprint/result/time, client deny. Global key binding chống chuyển cùng request sang workspace khác; target resource ID cũng trong kind/fingerprint.

Technical MVP limits: 100 active members/group, 100 workspaceRefs/account, 50 tasks/page (cursor document ID), 50 pending invitation summaries, 20 checklist items/task, title 90 chars. Không thống kê giả totals từ trang đầu. Các caps là guard giới hạn dữ liệu/read trong implementation, cần review tăng giới hạn trước workload lớn. Member directory chỉ active; inactive assignment hiện “cần phân công lại”.

## API inventory thực tế

Tất cả dưới `/api/workspaces`, Firebase middleware + UID rate limiter + no-store; **WORKSPACES_ENABLED=true** mới hoạt động. Default false để không mở group ngoài môi trường đã xác minh.

| Method/path | Service | Permission |
| --- | --- | --- |
| GET / | list | Scoped discovery + active memberships |
| POST / | create | Authenticated actor thành Owner canonical |
| GET /:wid?after=cursor | read | Active member; active/archived read |
| POST /:wid/invitations | invite | Owner/Leader, chỉ Member |
| POST /:wid/invitations/:iid/accept | accept | Verified bound recipient; invitation/issuer authority |
| POST /:wid/tasks | createTask | Owner/Leader |
| POST /:wid/tasks/:tid/assign | assign | Owner/Leader, active assignee/null |
| POST /:wid/tasks/:tid/progress | progress | Owner/Leader hoặc assigned Member cùng generation |
| POST /:wid/members/:uid/revoke | revoke | Owner, target không Owner; administrative revoke trên archived được phép |

Mutation body bắt buộc operationId; assign/progress/revoke bắt buộc expectedRevision. Unknown fields reject. Không API update role/archive/delete/owner transfer trong slice. Error codes trả safe messages, không raw exception/provider key/token/user text.

## UI và file thay đổi

New: `server/utils/workspaceService.js`, `workspaceBoundary.js`, `server/routes/workspaces.js`; `ai-service/services/workspace_boundary.py`; `src/services/workspaceApi.js`; `src/pages/Workspaces/Workspaces.jsx`, `Workspaces.css`; `scripts/workspace-emulator-test.mjs`, `workspace-browser-test.mjs`.

Minimal wiring modified: `server/index.js` mounts auth group router/boundary and checks multipart scope after multer; `ai-service/app.py`/`services/firebase_auth.py` marks raw scope before Pydantic and rejects after token verification; `firestore.rules` adds group matches only; `src/routes/AppRoutes.jsx`, `ProtectedRoute.jsx`; Sidebar/Header; Login/Register preserve invitation return target through welcome. `src/utils/workspacePrivacy.js` và Firebase initialization bỏ automatic Analytics trên invitation entry để không gửi fragment token trước khi React xóa URL. No authentication provider/password architecture replacement. `ai-service/tests/test_firebase_auth.py` adds group-boundary test.

Frontend **VITE_WORKSPACES_ENABLED=true** mới hiện entry; route `/workspaces`, `/:wid`, `/:wid/invitations/:iid`. Link token dùng fragment, bỏ khỏi address khi nhận, không local/sessionStorage. Group screen có control native, loading/error/permission states, live listeners cho member/workspace/task (read Rules cần triển khai khi release); draft giữ khi refresh cùng scope, form chỉ reset sau confirmed create. Header không gọi personal task listener khi xem group. Personal menu vẫn dẫn tới personal screens, không rebind personal hooks sang nhóm.

Docs: approval ledger bổ sung vào 13A; bốn tài liệu 13B này. `package.json` thêm hai test scripts; `.env.example`/`server/.env.example` thêm default-off flags, không sửa .env thực tế. Không thêm dependency/lockfile change. Generated build/test artifacts nằm trong ignored `dist`/`artifacts/phase13b.local`, không commit.

## Kết quả/giới hạn

Chi tiết: [Security](TAMCAM_PHASE13B_SECURITY.md), [Tests](TAMCAM_PHASE13B_TEST_REPORT.md), [Release readiness](TAMCAM_PHASE13B_RELEASE_READINESS.md). Code build với feature flag bật đã thử local, không phải staging artifact đúng project/config để promote. Không thay .env/key/model, không migration, không cloud writes/deploy. Danh tính/certificates/Auth directory trong tests là fixture, Firebase verification-email delivery/current cloud IAM chưa được xác minh.
