# Phase 13A — Tương thích dữ liệu và thiết kế rollout

08/12/2026, Asia/Ho_Chi_Minh. **DESIGN ONLY / NOT DEPLOYED / PENDING APPROVAL.** Không là lệnh chạy migration hoặc deploy. Chính sách chuẩn và DEC-01–08: [architecture policy](TAMCAM_PHASE13A_ARCHITECTURE_POLICY.md). Hiện trạng: [audit](TAMCAM_PHASE13A_CURRENT_STATE_GAP.md). Bằng chứng/gates: [verification](TAMCAM_PHASE13A_VERIFICATION_REPORT.md).

## 1. Tương thích legacy và quyết định migration

Khuyến nghị không di chuyển/backfill/clone dữ liệu cá nhân để bắt đầu 13B. Các top-level record IDs, userId ownership, timestamps, deadlines, task-event references, document/chunk IDs/sourceHash/citations và chat history giữ nguyên. Logical Personal Workspace resolve theo UID, không cần ghi một personal workspace doc cho mỗi người.

Adapter personal chỉ dùng schema legacy đã xác minh qua source (userId hoặc path users/{uid}); không gán scope từ active selection. Record có marker mâu thuẫn phải fail closed/quarantine để review, không tự chuyển nhóm. Chưa đọc dữ liệu thật để biết mức độ xuất hiện marker legacy ngoài source. Dữ liệu nhóm mới chỉ ghi nhánh workspace-scoped đã duyệt; không tạo mirror records trong personal collections.

`assignee: Tôi`/tên text không tự map thành UID thành viên; group task mới dùng assigneeId được validate. Shared status và completion lifecycle utilities được tái sử dụng, không tạo bộ trạng thái khác cho nhóm/AI. Old completed tasks thiếu completedAt vẫn giữ unknown/null; không lấy deadline/updatedAt làm ngày hoàn thành. Các nhãn tiếng Việt không đổi giá trị API/DB legacy tùy tiện.

**Migration decision: NOT REQUIRED cho phương án B giai đoạn đầu; PENDING APPROVAL.** Không cần script migrate chỉ để có deliverable. Group schema là dữ liệu mới, không phải migration personal. Nếu sau này có nhu cầu chuyển task/document personal sang group thì là thay đổi nghiệp vụ mới, cần consent, references/ACL/retention design riêng; không nằm trong 13B.

## 2. Nếu sau này buộc phải migration

Chỉ sau approval riêng và staging proof:

1. Chốt source/target schema, scope invariants, phiên bản consumers, project và tập dữ liệu được phép. Inventory read-only trước, không scan/xuất dữ liệu người dùng vượt nhu cầu.
2. Dry-run không ghi: counts, IDs/references, unknown ownership/scope, timestamp/checklist variations; report metadata tối thiểu, không full private text.
3. Backup phù hợp khả năng Firestore và quyền truy cập, mã hóa/retention/access policy, kiểm thử restore ở môi trường riêng. Không bật billing/dịch vụ mới ngầm.
4. Plan idempotent theo record ID + migration version, preconditions/revision để không đè concurrent edits; checkpoint/restart/limit batch rõ ràng. Không tự dual-write vô thời hạn.
5. Validate identity, timestamps, task-event links, document/chunks/vector revision/citations, history, counts và owner isolation bằng fixture + staging thật.
6. Expand-compatible readers trước, bounded new writes, chuyển read sau evidence, contract cleanup cuối. Không xóa legacy trước khi rollback window kết thúc.
7. Rollback phân biệt code/Rules/index rollback và dữ liệu đã có writes mới. Restore snapshot đơn giản có thể làm mất edits hợp lệ sau backup; phải có write journal/reconciliation, hoặc dừng ghi/roll-forward có kiểm soát. Không hứa reverse script luôn phục hồi không mất dữ liệu.

Không thực hiện bước nào có ghi trong 13A.

## 3. Feature isolation và phạm vi 13B

Chỉ mở vertical slice khi UI, data adapter, Node service, Rules, authority transaction, cache và tests cùng hoàn chỉnh. Flag hỗ trợ rollout; bypass bằng API vẫn phải bị từ chối. Không chuyển global `currentWorkspaceId` rồi để hooks personal tự dùng dataset nhóm.

| Tính năng | Personal trong 13B | Group trong 13B | Hành vi khi gọi group chưa hỗ trợ |
| --- | --- | --- | --- |
| Account/profile/settings | Giữ Auth/schema hiện tại | Account dùng chung, workspace role tách biệt | Không ghi role vào profile làm authority |
| Workspace switcher/member directory | Personal logical | Tạo/switch nhóm, directory tối thiểu | Missing/revoked -> safe denial; không fallback dataset |
| Membership/invitation | Không ảnh hưởng | Invite/accept/role/revoke/leave theo ma trận | Owner transfer chưa implement thì chặn owner leave |
| Tasks | CRUD/list/detail hiện tại | List/detail/create/assign/edit/progress/checklist | Explicit group routes/adapters; không gọi top-level personal CRUD |
| Dashboard/Header/Profile counts | Personal counts giữ đúng UID | Chỉ hiển thị số task nhóm khi đã có adapter/test; không reuse tổng cá nhân | UI scope-aware; unsupported panel explicit unavailable |
| Calendar/linked events | Tiếp tục personal | Chưa mở | Backend reject group scope/reference; UI không ngụ ý đã sync lịch nhóm |
| Documents/extraction/original file | Giữ đường cá nhân đã có | Chưa mở | Deny group analyze/upload/search/source/download/reindex |
| Analytics | Personal giữ | Chưa mở thống kê nhóm | Không tính số liệu cá nhân rồi gắn nhãn nhóm |
| AI Chat/context/memory/actions | Personal trong đúng personal scope | Chưa mở | Deny group trên mọi endpoint liên quan, kể cả endpoint dùng chung manual calendar |
| Reminders/email | Browser personal hiện tại | Chưa mở | Không enqueue/deliver group từ personal watcher |
| Kanban/Excel/ICS/shared chat/RACI | Không tự thêm | Không tự thêm | Track requirement/phase riêng |

Gate phải validate explicit scope contract trước expensive work (LLM/embedding/extraction) và trước write. Vắng scope ở legacy endpoint chỉ có nghĩa personal gắn UID, không chọn workspace UI. Nếu payload/reference có dấu hiệu group không hỗ trợ thì trả safe scope-not-supported; không silently ignore rồi ghi thành personal. Scope không hợp lệ/foreign phải theo error contract POL-02.

Membership mutation server-only; discovery projection không do client sửa. Client group writes deny cho cả Owner; API được phép mới kiểm domain role/field. Quyền UI và quyền transport được kiểm riêng trong scenarios. Không nới personal Rules sang match recursive cho nhóm.

## 4. Phạm vi 13C và dependencies

Chỉ bắt đầu sau task/workspace authority 13B được xác minh và có approval riêng:

- Canonical context theo scope: tasks/deadlines/status/checklist, chỉ chọn dữ liệu liên quan; không đọc toàn bộ mọi workspace của UID. Giới hạn prompt hiện có không thay query/read budget.
- Group-scoped private conversations, history/cache keys và late-response isolation theo POL-06/08; group membership không cấp quyền đọc chat người khác.
- Group document ingestion/retrieval chỉ mở khi metadata/text/chunk/vector/source policies và pipeline thực tế có tests. Original binary download vẫn separate gate, không tự hứa từ extracted text.
- Document/source/vector scope filtering trước LLM, current revision rehydration, per-request quyền, injection guards; không personal↔group sharing/copy/move.
- Proposals immutable scope; correct-workspace reconfirm UX; domain permission tại execution; scope-bound idempotency, transaction resource/operation record, safe result/audit.
- Group calendar action chỉ mở sau calendar vertical slice có authority/reference/timezone tests. 13C không tự mở group scheduling/email nếu domain chưa hỗ trợ.
- Giữ model hiện tại; không đổi model vì triển khai workspace. Không coi mọi answer là GPT-4o, không dùng LLM thay authorization.

Dependencies ban đầu được liệt kê chung: DEC-01–08, invite verified-recipient UX, owner lifecycle, retention, task cancel/delete, archived operations, source/config/Rules/indexes và credentials. **Final review tại §9 tách lại mốc cần giải quyết:** không yêu cầu hoàn tất retention/AI hoặc chạy live staging trước khi viết task-only code offline; chưa tự cho phép bắt đầu 13B khi các quyết định của slice còn PENDING APPROVAL.

## 5. Staging hiện tại và chiến lược xác minh

Staging có bằng chứng lịch sử tại [public deployment](TAMCAM_AI_STAGING_DEPLOYMENT.md):

- Firebase project: `tamcam-ai-staging-20261206`.
- Web: https://tamcam-ai-staging-20261206.web.app
- Node: https://tamcam-staging-api-20261206.onrender.com
- FastAPI: https://tamcam-staging-ai-20261206.onrender.com

Trong 13A, GET root ba URL đều không xác minh được từ môi trường công cụ (`HttpRequestException`), không có HTTP status quan sát được; không suy ra outage, health/credentials/model readiness hoặc deployment SHA. Không đăng nhập, tạo account, gọi provider, restart/deploy hoặc sửa env để thử khắc phục. Trạng thái hiện tại **BLOCKED live reachability verification từ môi trường này**, không phải toàn 13A bị blocked.

13B/13C reuse staging, không tạo Firebase/service mới tự động. Trước mọi runner có ghi: assert explicit Firebase project ID, token issuer/audience, Node/FastAPI endpoints và artifact manifest cùng staging allowlist; reject Production fallback. Không log key/token/private text. Không dùng tài khoản/dữ liệu Production hoặc bê snapshot personal sang staging.

Seed tổng hợp A/B/C/D trong verification matrix, mỗi actor có personal data; scopes GA/GB, các ID và marker riêng. Runner chỉ được cleanup UID/record thuộc run đã ghi nhận, không collection-wide delete. Browser nhiều contexts/multi-login thật để test session/cache, shared scenarios gọi Node/FastAPI/Rules khác nhau. Test provider thật chỉ ở 13C trong budget được duyệt; không chạy live benchmark chỉ vì dependency test có sẵn.

## 6. Release sequence và rollback dự kiến

1. **Design review:** duyệt ADR/DEC; chưa tự chuyển 13B.
2. **Baseline reconciliation:** chọn clean source release có SHA; xác minh effective Rules/index/config. Không áp toàn worktree dirty hoặc snapshot cũ. Nếu có fix drift, mở thay đổi riêng review/test; không merge unrelated UI.
3. **Offline/emulator:** implement và chạy scenarios quyền/field/scope/concurrency; emulator project demo rõ ràng. Personal regression và group deny trên unsupported endpoints trước UI flag.
4. **Staging slice:** backend gates + restrictive group Rules/indexes tương ứng, client hỗ trợ scope sau; không có khoảng thời gian mở writes khi backend chưa ready. Chưa dùng production permissions rộng để làm test pass.
5. **Review evidence:** actual payload/DB results/cleanup; P0/P1 group authorization findings resolved, không chỉ screenshot. Tách implementation/verification/deployment/approval statuses.
6. **Production approval riêng:** không bao gồm trong 13A. Duyệt concrete artifact/config diff, cost, rollback và maintenance window nếu cần. Không auto promote khi tests xong.

Rollback dùng server kill gate trước để deny group business operations; dừng group jobs nếu sau này có, unsubscribe group UI/cache. Giữ group records, không di chuyển/xóa hoặc lộ chúng vào personal. Roll back frontend/backend/Rules theo compatibility manifest: client cũ không hiểu scope phải fail closed hoặc chỉ personal; không trở về Rules permissive. Index rollback không xóa index đang dùng trước kiểm dependency.

Writes đã commit giữ nguyên và readback/audit được đối chiếu; không tự undo nghiệp vụ của người dùng. Sau rollback authority/read permissions vẫn phải đúng. Nếu chỉ server flag tắt mà client direct-read Rules vẫn cho đọc, không được tuyên bố kill gate đã thu hồi reads; revoke/Rules policy phải được xử lý riêng, có propagation boundary thực tế.

## 7. Gates nghiệm thu 13B/13C

| Gate | Cần có trước mở | Không đủ để qua gate |
| --- | --- | --- |
| G0 policy | DEC approval, scope/field/owner/invite/retention decisions rõ | Tài liệu tồn tại |
| G1 isolation | Permission matrix Node + Rules, request by ID/query, role/member/resource tamper, cross-scope refs | Chỉ hide button hoặc đúng token |
| G2 concurrency | Revoke/downgrade/archive race thật, revision conflict, atomic dedup, retry replay deny | Sequential mock test duy nhất |
| G3 compatibility | Personal auth/history/tasks/calendar/analytics regression; không mixed records/counts | Group screen trông đúng |
| G4 staging | Clean SHA/config identity, live fixture accounts, cleanup, read/write assertions | GET root HTTP 200 hoặc report Phase 12 cũ |
| G5 unsupported modules | Group deny Node/FastAPI/RAG/memory/actions trên mọi entrypoint chưa hỗ trợ | Feature flag frontend |
| G6 AI (13C) | Canonical scoped retrieval/citation/history/proposal tests, honest origin metadata | Chỉ config GPT-4o |
| G7 operations | Rollback drill, logs redaction, dependency/security finding triage, workload/read-cost baseline | Tự đặt latency/accuracy tốt hơn khi chưa đo |

SLO/workload cho nhóm cần định nghĩa bằng data size, concurrency, query/read count, provider budgets, latency/error percentiles sau baseline. Mục tiêu 500 VUs/<2s của STPM chưa được đo cho TamCamAI, không áp giả cho LLM request. Chưa có một báo cáo dependency scan mới trong 13A.

## 8. Final review — implementation plan 13B, chưa viết code

Roadmap xin duyệt mới giới hạn **Create Workspace → Invite Member → Accept Invitation → Assign Task → Update Progress → Revoke Membership**. Các tên file/service mới dưới đây là vị trí dự kiến, **chưa tạo**. Không có deploy/provision/migration trong bước lập kế hoạch.

Prerequisites tối thiểu trong cùng slice: scope selector, scoped task list/detail, minimal member directory, tạo task để có đối tượng giao, fixed-role resolution và operation receipt. Không dashboard redesign/counts nhóm, full task editor/cancel, role-management UI, leave/transfer/archive UI, Calendar/Docs/AI/Analytics/reminders nhóm. Owner/Leader policy đầy đủ vẫn được thiết kế nhưng capability chưa ship phải unavailable/deny; không buộc chạy positive test cho capability đó.

| Requirement | Implementation Task | File/Service dự kiến | Dependency | Security Requirement | Test Case | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- | --- |
| Explicit personal/group scope | Resolve scope từ route/request; personal adapter không đổi; group branch không fallback | Mới `src/contexts/WorkspaceContext.jsx`, `src/services/workspaceApi.js`; mới `server/utils/workspaceScope.js` | DEC-01/07/08 và clean baseline | Token UID, explicit group path, unknown/mismatch deny; cache key uid+wid+generation | P01–09, W01/W03–05 | Switch/list không mixed IDs; personal không group reads/writes |
| Canonical fixed RBAC | Backend policy adapter và transaction repository, Owner từ ownerId, role workspace-specific | Mới `server/utils/workspaceAuthorization.js`, `workspaceFirestoreDeps.js` | DEC-02/03/04 | No client role/global claim trust; private directory fields tách; all client mutations deny | W02/W06/W14/W16/W18 | Owner/Leader/Member đúng từng group; foreign/no-token không content |
| Create Workspace | Auth actor tạo active workspace + owner membership + discovery + receipt atomic | Mới `server/routes/workspaces.js`, `workspaceService.js`; wire `server/index.js` khi được phép implement | Scope/authz/schema được duyệt | Exactly one ownerId; no client-supplied owner UID khác; idempotent create; server timestamps | W06/W14/W16, R05/R06 variants createWorkspace | Retry cùng operation tạo đúng một group, actor Owner, personal unchanged |
| Invite Member | Issue link bound recipient verified-email policy, token hash/expiry, role ceiling | Mới `workspaceInvitationService.js`; minimal `WorkspaceMembers` view | DEC-06 cần revise/duyệt; chọn verified-email UX | 256-bit/48h là thông số đề xuất; Owner/Leader→Member only trong slice; secrets không logs/directory | W02/W18, R08/R09 variants issue | Không Member/outsider issue; server record không plain token; có expiry/recipient |
| Recipient proof | Tối thiểu UX verify email/refresh token cho người nhận chưa verified; không rewrite Firebase Auth | Dự kiến component verify invitation identity dùng SDK hiện có; backend identity check | Cho phép rõ dependency Auth UX tối thiểu; nếu chưa cho phép thì phần accept BLOCKED | Không tin body.email hoặc local boolean; không tự fallback UID matching | R08 variants unverified/stale/foreign token | Wrong/unverified identity không join; refreshed verified recipient join đúng UID |
| Accept Invitation | Atomic consume + membership/discovery + receipt; accept không cấp role lại | Mới invite accept route/service + minimal accept page | Invite issue/proof/transaction contract | Check issuer current permissions, target state/generation, expiry; bounded invalidation; old token không regrant revoked | R07–10 | Double accept chỉ một grant; không role overwrite; old invite sau revoke deny |
| Scoped read/list/detail | Read group members/task đúng path, pagination/cursor; minimal reuse detail presentation khi hợp lý | Mới `src/hooks/useWorkspaceTasks.js`, scope-aware group task view; Rules group read match khi implement | DEC-01/02/04, group Rules tests | Membership active; không current user's all-workspace query; directory không email/secret | W01/W03/W04/W17/W18 | Toàn thành viên thấy task chung; outsider/foreign cursor không leak |
| Create/Assign Task | Owner/Leader tạo task mới + assigneeId active/generation; reassign/unassign; không full editor | Mới `workspaceTaskService.js`, `workspaceTaskApi.js`; task create/assign controls tối thiểu | Policy/role/invite accepted; revision/idempotency | Resolve task path+actor+target memberships cùng txn; UID text label không authority | W07/W12, R02/R04/R05/R06/R14; W10 phần assign là supplemental variant | Assign active member đúng nhóm; invalid target/replay không write; không event/task mirror personal |
| Update Progress | setStatus/toggle existing item completion, use domain utilities; protected fields derive server | `workspaceTaskService.js`; presentation reuse TaskDetail có scope adapter, không sửa personal semantics | DEC-02/04, transition/field contract duyệt | Member assigned + active generation; expectedRevision; unknown/derived fields reject; cancelled deny | W08/W09/W11/W12/W15, R01/R04/R15 | Chỉ requested allowed change + server fields; completedAt đúng transition, không fake backfill |
| Revoke Membership | Owner revoke non-owner; invalidate generation/invites; resource ownership giữ nguyên | `workspaceMembershipService.js`; minimal revoke confirm UI | DEC-03/04/06 | Owner-target revoke deny; canonical txn; no unbounded rewrite tasks; assignment binding thế hệ cũ mất quyền | R01/R07–10/R13/R14, W06; owner-target negative variant R11 | Revoke commit trước write → write deny/retry deny; task còn; former member no fresh reads |
| Unsupported capabilities | Gate tất cả group AI/context/memory/RAG/source/reindex/analyze/calendar/analytics/reminder entrypoints; stale UI không tạo personal | Node/FastAPI request boundary + scope adapter + UI unavailable states | DEC-07, inventory D01–D38 | Deny trước provider/expensive work/write; no unknown scope silent ignore | A01, P03/P04/P08 regression | Group calls không provider invocation/DB side effects; personal requests vẫn đúng scope |
| Rules and regression | Group read Rules; all group client writes deny; emulator synthetic actors + scoped Node integration | `firestore.rules`/indexes chỉ khi vào 13B được cho phép; tests mới ở scripts/tests | Scope/query contract, no copied broad local Rules promotion | Negative direct SDK/API tamper, no cross-tenant Admin bypass | 30 primary 13B + 9 Regression applicable variants | Executable evidence thực tế, no fabricated PASS, all personal records unchanged ngoài fixture writes |
| Staging validation/rollback | Manifest/build/project allowlists, seed tổng hợp, verify public six-step workflow, cleanup run-owned fixtures | Dùng runner infrastructure hiện có; mở rộng sau khi implementation có thật | §9 staging blockers resolved + approval riêng cho writes | No Production fallback, no user data, no secrets in reports; deny gate rollback không leak personal | Staging variants §9 verification report; no future-module tests | Đúng six-step outcomes, one membership/task per operation, revoke effectiveness, cleanup verified |

Service names là đề xuất vị trí, không bắt buộc tạo một file cho mỗi hàng nếu repository hiện tại có abstraction phù hợp. Không thêm dependency mới chỉ để phục vụ tên kiến trúc.

### Sequence cho implementation về sau

1. Chốt quyết định slice và baseline; lập policy scenarios executable offline trước adapters.
2. Scope resolver + deny gates + canonical authorization/transactions + emulator group read/deny-write Rules.
3. Create + invite/proof/accept + task create/assign + progress + owner revoke, theo dependency trong bảng.
4. Minimal UI dùng đúng adapters; cache/scope cleanup và personal regression.
5. Staging có manifest/identity/config verified; chỉ chạy applicable scenarios và toàn six-step end-to-end.
6. Review evidence/rollback; Production approval là bước riêng. Không chạy sequence này trong Final Architecture Decision Review.

## 9. Blockers theo thời điểm — thay cho danh sách “trước code” quá rộng

| ID | Blocker/dependency | Trước bắt đầu 13B code offline | Trước staging có ghi/public test | Trước Production group release | 13C/future boundary |
| --- | --- | --- | --- | --- | --- |
| B01 | Design approval | Cần duyệt DEC-01–04/07 và phần DEC-06 dùng trong slice; chọn baseline/source contract DEC-08 | Approval còn hiệu lực cho artifact được test | Review/approval release riêng | DEC-05 phải được chốt trước implement retention/group conversation; không bắt task-only code chờ purge implementation |
| B02 | Dirty checkout/release source drift | Chọn canonical source/clean change boundary, không overwrite user changes | Immutable SHA/build/config manifest | Verify live SHA và promote đúng tested artifact | Không broad refactor Chat/UI |
| B03 | Rules local vs snapshot | Đọc diff, chọn intended personal baseline + kế hoạch group Rules; không cần deploy/“fix hết drift” trước viết offline | Read-only inspect **effective staging** Rules/index, emulator + integration proof | Read-only inspect **effective Production** Rules/IAM/index; review explicit diff, không bulk local overwrite | Details current-state §7 |
| B04 | Invitation proof/TTL/role/replay | Chọn concrete proposal §11.3 architecture; chưa được đổi Auth UX nếu chưa cho phép | Verified recipient flow thật, refreshed identity, current-account lookup least-privilege IAM, no leak, receipt/revocation tests | Delivery/quota và abuse checks cho verification/link path | Email invite provider vẫn defer |
| B05 | Authz/transactions/idempotency chưa có | Đây là **nhiệm vụ implementation**, không yêu cầu đã implement trước bắt đầu code; phải chốt contract | Required implemented + tested before group test/release | Concurrent no-leak/duplicate tests, minimal audit/readback evidence | Không dựa backend Admin bypass Rules |
| B06 | Staging reachability hiện chưa xác minh | Không chặn code offline; không khẳng định outage | Cần kết nối được, project/token/endpoints/credentials proven trước bất cứ cloud write | Staging E2E của artifact mục tiêu đạt | Root 200 không đủ health/LLM proof |
| B07 | Phase12 human review/full benchmark thiếu | Không blocker task-only architecture/code | Chỉ personal regressions chạm tới phải pass; không yêu cầu broad LLM eval khi Group AI disabled | Ghi known limits; nếu findings ảnh hưởng slice/authz phải xử lý, không marketing fully certified | Broad AI quality approval riêng trước mở Group AI 13C |
| B08 | Phase12 dependency findings chưa triage | Không bắt nâng cấp tất cả trước code; lập phạm vi scan/triage | Triage vulnerabilities của changed/runtime path trước public staging group; reachable high-risk finding là gate | Giải quyết/mitigate reachable critical/high authz/data-leak risks, quyết định risk acceptance có owner | Không gọi count audit cũ là exploit đã xác nhận |
| B09 | Canonical context/source/history thiếu group | Chốt deny plan; không implementation Group AI | A01 deny toàn backend/provider boundaries phải qua | Group AI vẫn disabled, no implicit personal fallback | Canonical scoped 13C retrieval/conversation/action là gate riêng |
| B10 | Retention/owner recovery/archive features | Chốt operational boundaries; chỉ owner revoke non-owner + deny archived trong slice | Test owner-target deny, missing/inactive authority fail-closed; không đòi transfer/archive UI | Runbook owner account mất quyền/xóa external, khả năng phát hiện và recovery được duyệt; không tuyên bố immediate guarantee | Transfer/archive UI/restore đầy đủ Future; group conversation retention trước 13C |
| B11 | Personal cache cleanup/query scale debt | Không bắt unrelated Settings patch trong 13B | Scope cleanup/account-switch đúng phần thay đổi, personal regressions; read counts workload baseline | Không new mixed cache/leak hoặc unbounded new group reads | Personal context full-read scale cải thiện riêng; không dùng làm lý do mở rộng slice |

Live Rules/current deployment có thể thay đổi ngoài source snapshot; chỉ kết luận theo evidence lấy được. B06 nguyên nhân kỹ thuật gốc chưa được biết: exception class không cho biết DNS/proxy/TLS/firewall/service response; không cố gán một trong các giả thuyết đó là nguyên nhân. Không sửa mạng/restart/deploy để “chứng minh” ở lượt documentation này.

## 10. Change log của Final Architecture Decision Review

- Thu hẹp roadmap §8 đúng một vertical slice, full task editor/role/leave/archive/owner transfer/group counts chưa thuộc slice.
- Sửa đoạn dependencies §4 từ “mọi thứ trước code” thành mốc riêng ở §9; giữ các kết quả lịch sử/gates trước đó làm context, không biến design thiếu thành test failure.
- Bổ sung implementation tasks/dependency/security/test/acceptance, phân biệt công việc cần viết trong 13B với blocker cần duyệt trước 13B.
- Các chi tiết mới vẫn PENDING APPROVAL; chỉ sửa tài liệu, không thi hành roadmap.
