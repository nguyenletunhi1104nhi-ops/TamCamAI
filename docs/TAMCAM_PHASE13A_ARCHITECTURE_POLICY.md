# Phase 13A — Kiến trúc và chính sách được đề xuất

**Cập nhật phê duyệt 08/12/2026:** người dùng đã trả lời **“duyệt”** sau bảng DEC-01–08 và các bổ sung Final Review. DEC-01–08, gồm phương án sửa DEC-05/06/07, hiện **APPROVED**. Các nhãn PENDING APPROVAL/REVISION REQUIRED phía dưới được giữ như lịch sử audit trước xác nhận; ledger §13 là trạng thái hiện hành. Approval thiết kế không là deploy approval hoặc bằng chứng feature đã chạy. Xem kết quả implementation ở [Phase 13B](TAMCAM_PHASE13B_IMPLEMENTATION.md).

08/12/2026, Asia/Ho_Chi_Minh. **Implementation ở thời điểm audit: DESIGN ONLY. Verification audit: NOT TESTED cho workspace. Deployment: NOT DEPLOYED. Approval hiện hành: APPROVED bởi người dùng, xem §13.** Approval chính sách không chứng minh quyền đã được enforce; kết quả implementation/test được báo cáo riêng ở 13B.

Nguồn: [audit D01–D38](TAMCAM_PHASE13A_CURRENT_STATE_GAP.md), [rollout](TAMCAM_PHASE13A_COMPATIBILITY_ROLLOUT.md), [permission scenarios](TAMCAM_PHASE13A_VERIFICATION_REPORT.md). ID ADR/POL/DEC dùng chung, tránh sao chép policy sang nhiều tài liệu.

## 1. TO-BE và ADR

```mermaid
flowchart TD
  A[Firebase Auth account] --> S[ScopeResolver: personal hoặc group]
  S --> P[Personal adapters giữ schema legacy]
  S --> G[Group task adapters]
  G --> Z[Node authorize: workspace, membership, role, fields, revision]
  Z --> T[Transaction: authority + resource + operation record]
  T --> D[Firestore workspace subcollections]
  G --> R[Read listeners: group Rules và query được phép]
  R --> D
  P --> L[Personal collections hiện có]
  S --> X[Group module chưa hỗ trợ: deny ở backend và UI]
  S --> AI[13C: canonical scoped AI context và private conversation]
  AI --> Z
  AI --> V[Authorize document/vector/source trước LLM]
```

Các lớp này là trách nhiệm logic; không yêu cầu rewrite thư mục, tạo microservices hoặc tách Chat ngay. Giữ React/Node/FastAPI/Firebase; giữ model hiện có.

| ADR | Đề xuất | Lý do / hệ quả | Approval |
| --- | --- | --- | --- |
| ADR-01 | Personal legacy ở nguyên top-level; group ở `workspaces/{wid}/...` | Personal queries không lấy group records; không migrate toàn bộ | PENDING APPROVAL |
| ADR-02 | Firebase Auth duy nhất cho identity; membership Firestore server-controlled là authority nhóm | Không global role/custom claims làm quyền workspace động | PENDING APPROVAL |
| ADR-03 | Client có thể đọc group theo Rules; mọi group mutation qua Node transactional service | Field patch/checklist/Membership khó giữ đồng nhất nếu client ghi tùy ý; giữ personal CRUD như cũ | PENDING APPROVAL |
| ADR-04 | Một ownerId canonical; fixed Owner/Leader/Member; tất cả nhóm thấy task chung | Không per-task private ACL/custom permissions ở bản đầu | PENDING APPROVAL |
| ADR-05 | 13B chỉ nhóm/task; Group AI/calendar/docs/analytics/reminder deny | Không mở switcher kéo theo reuse toàn bộ personal services | PENDING APPROVAL |
| ADR-06 | 13C group-scoped conversations riêng tư theo người hỏi; không cross-share tài liệu | Giới hạn quyền, retention và nguy cơ rò qua history | PENDING APPROVAL |
| ADR-07 | Group idempotency và business write atomic khi khả thi; không reuse personal v2 UID-only | Ngăn duplicate/replay và TOCTOU revocation | PENDING APPROVAL |

### So sánh mô hình dữ liệu

| Tiêu chí | A — Thêm scope vào top-level hiện tại | B — Giữ personal, thêm group subcollections |
| --- | --- | --- |
| Legacy compatibility | Phải sửa mọi query userId, cả header/profile/notification/context | Personal records/IDs/query không đổi; adapter mới cho nhóm |
| Isolation | Dễ lấy group do cùng creator userId; mọi callsite phải lọc scope | Path tách vật lý theo nhóm; membership vẫn bắt buộc |
| Rules | Nhiều nhánh legacy/new trong cùng match | Personal match giữ; group match riêng, deny writes client |
| Admin authz | Vẫn cần scope + membership trước queries | Vẫn cần, path không thay authorization |
| Queries/index/cost | Mixed scope filters/composites; xử lý missing fields legacy | Per-workspace pagination/order/status indexes; membership discovery cần thiết kế |
| Migration | Có thể tránh nếu adapter nhưng dễ bị thúc ép backfill | Không move personal; tạo dữ liệu mới ở nhánh mới |
| Concurrent writes | Cả hai cần transactional authority/revision | Không tự được giải chỉ bởi path |
| Analytics | Có thể query scope filter; vẫn phải chống mixed totals | Per-workspace aggregate sau; không tự query mọi nhóm |
| AI/RAG | Sửa UID filters/index/key thành tenant-aware | Group retrieval adapter/vector index riêng ở 13C |
| Maintainability | Một collection, nhiều schema branches | Hai adapters có chi phí bảo trì, domain/status utilities dùng chung |
| Rollback | Client cũ có thể thấy group docs lẫn personal | Đóng group gate; không move/delete group records; personal giữ |

**Khuyến nghị B (ADR-01)** vì 38 đường audit có nhiều UID-only readers và client direct writes. Không chọn A cho bản mở rộng đầu tiên vì yêu cầu sửa đồng loạt dễ bỏ sót. Không khẳng định B luôn rẻ hơn; cần đo read count/index/latency theo workload. Một record chỉ có một canonical location, không dual-write personal/group.

## 2. Data scope contract — POL-01

- Personal scope là logical scope gắn UID, không bắt buộc tạo Firestore personal workspace record. Existing `tasks`, `calendarEvents`, `documents`, `chatConversations`, `chatFeedback` giữ owner `userId`; `users/{uid}/memories` giữ owner theo path. Không suy ownership từ email/createdBy/assignee.
- Record legacy chỉ được phân loại personal nếu đúng owner đã xác minh, ở personal path và không có marker scope mâu thuẫn. Chưa quét dữ liệu thật để chứng minh mọi record thiếu workspaceId. Nếu gặp workspaceId/scope không biết: không tự adopt vào active group; báo lỗi/giữ cách ly để review.
- Trong 13B, không ghi group vào collections personal. Record tự chèn workspaceId vào personal path không tạo ra quyền nhóm; không được import vào group dataset.
- Group `workspaces/{wid}`: dự kiến `ownerId`, `name`, `state: active|archived`, `createdBy`, server timestamps, `schemaVersion`, `revision`. OwnerId là canonical singular owner; không dùng bản copy role owner làm authority thứ hai.
- `members/{uid}`: `role: leader|member` cho non-owner, `state: active|revoked|left`, membership revision/timestamps; Owner được resolve từ workspace.ownerId và membership active. Hiển thị Owner là effective role. Mọi transfer phải cập nhật invariant owner + hai memberships atomic.
- `tasks/{tid}`: `workspaceId` phải khớp path (nếu lưu mirror), `createdBy` UID immutable, `assigneeId` UID active hoặc null, business fields, revision/schemaVersion/server audit fields. Task thuộc nhóm; creator không sở hữu cá nhân. `assignee` legacy là nhãn, không dùng để cấp quyền; UI có thể suy nhãn từ assigneeId.
- `invitations/{iid}` là nhánh server-only, không phải active membership. `users/{uid}/workspaceRefs/{wid}` dự kiến là discovery projection server-controlled, không cấp quyền; service/Rules luôn đọc workspace + membership canonical. Tránh scan mọi workspace hoặc nhúng danh sách thành viên không giới hạn trong một doc.
- `operations/{opid}`/audit dự kiến server-only cho group task mutations. Group calendar/docs/vectors/conversations chỉ là schema hướng tới 13C/module sau, chưa tạo collection ở 13A/13B.
- Reference task/event/document phải cùng canonical scope, validate resource thực tế, không chỉ so chuỗi workspaceId trong payload.
- Deadline date-only giữ wall-date; timestamp sự kiện dùng timezone rõ ràng. Không thay task state normalization JS/Python hoặc suy completedAt từ deadline.

Indexes chỉ thiết kế theo query thật: group task list order createdAt+documentId; status/assigneeId với sort tương ứng; invitation recipient/status nếu cần. Chưa deploy indexes, chưa xác nhận exact index plan. Collection-group queries không được dùng để bỏ qua scope; discovery projection không chứa task text.

## 3. Canonical authorization — POL-02

Input chuẩn: authenticated UID/project, resolved scope/path, workspace state/revision, canonical membership state/revision, effective role, canonical resource, requested operation, changed fields, expected resource revision và relevant references. Không nhận role/effectivePermissions từ client làm authority.

Thứ tự: verify identity → resolve explicit scope → load authority → authorize operation/resource/fields → business validation/references → transactional recheck và commit → safe response/audit. UI chỉ hỗ trợ trải nghiệm. Unknown scope/operation/role/fields = deny. Failure đọc authority = fail closed, không fallback personal hoặc dùng quyền cache.

Backend business writes đọc workspace và membership trong cùng transaction với resource/operation record. Mọi thay đổi membership/archive phải ghi canonical docs để transaction ghi tài nguyên dựa quyền cũ bị retry/deny khi conflict. Domain validation và allowed fields không được outsource cho LLM.

React, Node, FastAPI, Rules, future jobs triển khai adapters cho policy này, dùng cùng scenarios Pxx/Wxx/Rxx/Axx; không yêu cầu cùng hàm JS. Node Admin bypass Rules; token đúng UID chưa đủ. Firebase [Rules không là filters và Admin bypass Rules](https://firebase.google.com/docs/firestore/security/rules-query). [Custom claims chỉ cập nhật khi có ID token mới](https://firebase.google.com/docs/auth/admin/custom-claims); không là membership authority động.

Error contract đề xuất: 401 identity absent/invalid; 404 cùng body cho resource/workspace không tồn tại hoặc caller không được biết; 403 thao tác bị cấm trên workspace caller được phép biết; 409 stale revision/archive/confirmation-scope mismatch/invite invalid generic theo tình huống; 503 authority unavailable. Không trả title/email/role của workspace khác. Logs nội bộ có reason/requestId/scope IDs cần thiết, không token/full document/prompt.

## 4. Fixed RBAC — POL-03

Điều kiện mọi quyền nhóm: membership active, group scope đúng. Bảng là **đề xuất cần duyệt**. `Own assigned` yêu cầu resource.assigneeId == actor UID. Archive overrides bảng.

| Operation | Owner | Leader | Member | 13B boundary |
| --- | --- | --- | --- | --- |
| Read workspace/task list/detail | Allow | Allow | Allow toàn bộ task nhóm | Có |
| Read member directory | Allow public directory | Allow public directory | Allow public directory | Chỉ displayName/avatar/role/state cần thiết, không email/token private |
| Edit workspace name | Allow | Deny | Deny | Có nếu vertical slice đủ |
| Invite Member | Allow | Allow | Deny | Link an toàn; Leader không chỉ định role cao |
| Invite/promote Leader | Allow | Deny | Deny | Owner-only role mutation |
| Change/revoke membership | Allow non-owner | Deny | Deny | Không self-demote singular owner |
| Leave workspace | Transfer trước hoặc deny | Allow self | Allow self | Owner transfer chưa có thì chặn owner leave/delete account gây orphan |
| Create/edit task business fields | Allow | Allow | Deny | Không cho Member tạo mặc định |
| Assign/reassign task, deadline, priority | Allow | Allow | Deny | Assignee phải active, cùng group |
| Update task status | Allow | Allow | Allow own assigned | Member chỉ todo/in_progress/completed; cancel Owner/Leader |
| Toggle checklist completion | Allow | Allow | Allow own assigned | Chỉ existing item ID, boolean; không sửa nội dung |
| Add/remove/rename/reorder checklist | Allow | Allow | Deny | Owner/Leader qua validated task edit |
| Cancel/reopen cancelled task | Allow | Allow | Deny | Không để Member tự hủy việc được giao |
| Hard delete group task | Deny MVP | Deny MVP | Deny | Dùng cancel; xóa là quyết định riêng DEC-03 |
| Archive workspace | Allow | Deny | Deny | Archive read-only; cần gate/tests trước mở |
| Transfer owner/restore archive | Owner-only khi đã implement | Deny | Deny | Thiết kế, chưa bắt buộc ship 13B |
| Group calendar/docs/original download | Deny 13B | Deny 13B | Deny 13B | Không triển khai rồi giả định personal policies đủ |
| Group AI/context/RAG/actions | Deny 13B | Deny 13B | Deny 13B | 13C, kế thừa domain permissions |
| Group analytics/reminders/shared chat | Deny 13B | Deny 13B | Deny 13B | Phase sau |

Privacy member directory: Rules đọc toàn document, không che riêng vài field. Vì vậy membership doc đọc được không chứa invite email/secret/provider data; tách dữ liệu nhạy cảm server-only. Tham chiếu [Firestore field access](https://firebase.google.com/docs/firestore/security/rules-fields).

### Allowed fields — POL-04

| Field/operation | Owner/Leader | Assigned Member | Server invariant |
| --- | --- | --- | --- |
| `status` | Valid known states, gồm cancel | todo/in_progress/completed; task không cancelled | Dùng shared getTaskStatus/taskLifecycleFields; không nhãn UI làm value nghiệp vụ |
| `completed` | Không nhận independently | Không nhận independently | Suy từ status; reject contradictory client patch |
| `completedAt` | Không client set | Không client set | Server timestamp chỉ transition hoàn thành; reopen/cancel null; legacy unknown giữ null, không backfill giả |
| `checklist[*].completed` | Via validated patch | Toggle existing stable item IDs only | So cấu trúc/current revision; không whole-array replace với fields lạ |
| Checklist id/title/order/add/delete; suggestedSteps | Allow validated | Deny | suggestedSteps không được dùng bypass checklist permissions |
| `title, description, category, type, domain, difficulty, necessity` | Allow validated | Deny | Áp schema/length/type; unknown fields deny |
| `deadline, startDate, endDate, startTime, endTime, timezone, allDay, durationMinutes, estimate, reminder, recurrence, priority` | Allow khi group task schema hỗ trợ | Deny | Validate datetime; reminder config không có nghĩa delivery đã triển khai |
| `assigneeId` | Allow active member/null | Deny | Không nhận `assignee` text làm authority; đổi assignee làm mất quyền Member cũ |
| `workspaceId, scope, userId, ownerId, createdBy, createdAt, schemaVersion` | Deny patch | Deny | Set/derive server, immutable scope/creator; ownership transfer là operation riêng |
| `revision, updatedAt, updatedBy` | Không client chọn giá trị mới | Không client chọn giá trị mới | Expected revision input; server increments, timestamps, authenticated UID |
| `progress`/counts | Không nhận arbitrary | Không nhận arbitrary | Checklist ratio computed; task completion vẫn theo status, không tự complete chỉ vì checklist 100% |

Assignee inactive: giữ task + assignment lịch sử, UI “cần phân công lại”; inactive UID không được update. Owner/Leader reassign. Không tự chuyển task cho Owner hoặc xóa task.

## 5. Membership, invitation và archive — POL-05

- Invitation lifecycle pending → accepted/revoked/expired. Membership invited chỉ là trạng thái logic chưa active; không cấp quyền từ việc có lời mời. Accepted tạo active membership đúng recipient một lần. Member có thể trở lại chỉ qua invitation mới, revision mới.
- Owner mời Member/Leader; Leader chỉ Member. Server giới hạn role ceiling, kiểm lại inviter còn quyền tại acceptance (đề xuất); mời bị revoke/expired không accept được. Không expose danh sách email hoặc API dò tồn tại tài khoản.
- Token random đủ entropy, DB chỉ lưu hash, expiry, issuer, recipient binding; URL không log secret. Acceptance dùng verified email từ Firebase token/server identity, không tin email trong body; nếu email chưa verified thì fail closed. Email verification UX hiện chưa xác minh đủ: dependency 13B cần giải quyết hoặc phương án recipient UID đã được owner xác nhận và duyệt riêng. Không tự thêm người bằng email chưa chứng minh.
- Accept transaction kiểm group active, invite pending/nonexpired, recipient binding, issuer quyền hiện tại; tạo membership/discovery projection và mark accepted atomic. Replay trả cùng kết quả cho đúng recipient nếu vẫn được phép; không tái kích hoạt membership đã revoke bằng invite cũ. Các thay đổi role/revoke/leave/archive đều versioned.
- Singular Owner không thể rời nhóm hoặc bị thu hồi/demote. Transfer thiết kế: current owner + target active member, atomic workspace.ownerId và memberships, expected revisions; previous owner thành Leader theo đề xuất. Chưa có transfer thì chặn owner leave; account deletion cần preflight riêng, không thay Auth 13A.
- Archive: active → archived; giữ read cho thành viên active theo đề xuất, deny mọi business write/AI/retrieval mới/job delivery/invite acceptance. Cho phép owner thu hồi quyền và thành viên leave như administrative operations riêng dù archived. Owner archive không cho phép membership writes tùy ý. Restore chỉ Owner khi chức năng đã implement.
- Khi revoked/left, chặn reads mới, mutation, accept cũ, nguồn và history group; dữ liệu nhóm vẫn thuộc nhóm. Không chuyển personal memory/doc vào nhóm.

## 6. Revocation và concurrency — POL-06

Điểm hiệu lực đề xuất là commit thay đổi canonical membership/workspace. Group write đọc authority trong transaction nên không được commit dựa quyền bị đổi trước commit (transaction retries và reauthorizes). Hai operation concurrent có thứ tự commit: write hợp lệ commit trước revoke không bị gọi là trái quyền hồi tố. Không tuyên bố có thể thu hồi operation đã commit.

Read/LLM không thể giữ transaction mở suốt provider call. Authorize trước retrieval; kiểm lại authority/revision trước trả response/source và trước execute proposal. Nếu đã mất quyền, bỏ kết quả đang pending và không persist/serve group answer mới. Network đã gửi byte/content trước đó không thu hồi được; đây là boundary có thật, cần test cả thời điểm bắt đầu và kết thúc.

Client: unsubscribe scope cũ, clear scoped React stores, abort transport và increment scopeEpoch; late response chỉ attach đúng uid/scope/conversation/request epoch hoặc bị bỏ qua. Backend không lấy cancellation làm proof chưa ghi. UI khi mất quyền xóa cache group và không hiển thị cached history; không hứa xóa bản đã export/screenshot/download. Không bật offline persistent group cache mặc định trước khi có purge/revocation tests.

Future jobs kiểm scope/membership/recipient ở enqueue và ngay trước dispatch/write, record key bao gồm workspace/task/recipient/channel/trigger revision; cancelled/archive/revoked không gửi. Không có job đó đang triển khai ở 13A.

## 7. Documents, conversations và AI — POL-07/08

Personal Document chỉ personal; Group Document chỉ một nhóm; không reference sharing/copy/move giữa các scopes ở phiên bản đầu. Metadata, text, chunks, vectors, citations và binary download là các quyền/entrypoints riêng, phải cùng tenant. File gốc hiện không được source preview cung cấp; không hứa download khi chưa có ingestion/storage/ACL thực tế. Group documents deny cả UI/backend trước slice riêng.

Group-scoped conversation riêng tư theo người hỏi: cần actor==conversation owner **và** membership active. Owner nhóm không mặc nhiên đọc history riêng người khác. Khi mất quyền, không serve lịch sử chứa dữ liệu nhóm, kể cả user từng tạo conversation; giữ server retention hạn chế để có chính sách xóa sau, không tự chuyển personal. Archive: history đã có có thể đọc bởi owner conversation còn active, nhưng deny AI/retrieval mới; citations tương lai phải thống nhất archive policy (đề xuất deny source retrieval mới). Retention duration và export là DEC-05, chưa chốt.

13C request scope: identity + server-authorized workspace + conversation owner/scope + allowed sources. Group request không thêm personal docs/tasks/memory chỉ vì UID có quyền personal. Người có nhiều nhóm không nhận merged context mặc định. Client/LLM workspaceId không đủ authority. Có thể dùng verified Node context bridge hoặc direct scoped reload, phải quyết định trust boundary và anti-replay; chưa chọn transport mới trong 13A.

Vector retrieval phải filter authorized tenant trước search, kiểm canonical document/chunk/revision trước LLM và trước source preview; vector stale không tự cấp quyền. Context cache keys uid+scope+conversation+authority/document revisions phù hợp, không global personal cache. Tài liệu là untrusted data; không cấp quyền ghi từ prompt injection.

Proposal: immutable server-bound origin scope/actor/conversation/sourceMessage/action/payload hash/version/expiry; khi UI active scope khác, yêu cầu quay lại và xác nhận lại, không rewrite proposal scope. Server chỉ validate origin scope/authority, không thể biết UI active state nếu client nói dối; một request hợp lệ vào A không trở thành quyền vào B. Reauthorize fields/assignee/reference tại execution. Idempotency group key bind scope+UID+operation+proposal/payload identity, reject same key different payload; transaction resource+operation record atomic; không tái dùng global UID-only legacy execution fallback cho nhóm. LLM không là authority. Audit failure semantics phải rõ, không báo “chưa ghi” nếu write đã commit.

## 8. Quyết định cần duyệt

| ID | Quyết định đề xuất | Tác động | Trạng thái |
| --- | --- | --- | --- |
| DEC-01 | Chọn B; Personal logical, group subcollections, không migrate personal | Cấu trúc/query/rollback | APPROVED, §13 |
| DEC-02 | Mọi thành viên active xem mọi task nhóm; Member chỉ progress việc được giao | Privacy; chưa private task ACL | APPROVED, §13 |
| DEC-03 | Singular Owner; Leader mời Member; không group hard-delete MVP; Member không cancel | Phạm vi quyền cố định | APPROVED, §13 |
| DEC-04 | Group mutation Node-only; client Rules read-only nhóm; membership/discovery server-controlled | Transaction/field guard/maintenance | APPROVED, §13 |
| DEC-05 | Mất quyền chặn group-private history; archive history read nhưng không AI/source mới; retention chưa chốt thời hạn | Privacy và trải nghiệm | APPROVED kèm bổ sung Final Review, §13 |
| DEC-06 | Invitation verified recipient, token hash/expiry, kiểm inviter tại accept; email delivery chưa ship | Auth UX dependency và FR-04 gap | APPROVED kèm bổ sung Final Review, §13 |
| DEC-07 | 13B task-only; calendar/docs/AI/analytics/reminders nhóm deny đến slice tương ứng | Không đạt đủ STPM ngay 13B | APPROVED kèm bổ sung Final Review, §13 |
| DEC-08 | Reuse staging; release theo immutable manifest; không promote dirty checkout | Deployment safety | APPROVED, §13 |

Không có quyết định nào ở bảng được tự đánh dấu APPROVED chỉ vì prompt yêu cầu thiết kế.

## 9. Final Architecture Decision Review — 08/12/2026

Phần này giữ nguyên tám dòng DEC-01–08 ở §8, không đổi ID hoặc tự sửa quyết định gốc. Các phương án bên dưới là phân tích review; các thông số bổ sung ở §11 là **đề xuất mới, chưa được duyệt**, không phải hành vi hiện tại. Recommendation APPROVE/REVISE/DEFER là ý kiến kiến trúc, độc lập với Approval Status luôn **PENDING APPROVAL**.

### DEC-01

- **Nội dung gốc:** Chọn B; Personal logical, group subcollections, không migrate personal.
- **Vấn đề:** Các readers theo userId hiện có có thể lấy lẫn dữ liệu nhóm nếu dùng cùng top-level collection.
- **Phương án:** A thêm scope vào collection cũ và sửa tất cả readers/Rules; B giữ personal và thêm nhánh group; C di chuyển toàn bộ personal vào workspace (migration lớn).
- **Khuyến nghị:** B; **APPROVE** DEC-01.
- **Lý do:** Tách query/path ngay từ đầu, giảm thay đổi personal và không cần backfill/move. Chấp nhận chi phí hai data adapters thay vì sửa mọi legacy callsite một lúc.
- **Ảnh hưởng dữ liệu hiện tại:** Không thay ID/userId/timestamp/reference/citation/history; không clone hoặc dual-write personal. Record marker mâu thuẫn không tự đưa vào nhóm.
- **Ảnh hưởng bảo mật:** Path nhóm không cấp quyền tự động; vẫn cần membership, same-scope references và authority transaction. Không collection-group scan vượt tenant.
- **13B/13C:** 13B tạo workspace/member/task mới trong subcollections; 13C thêm context/vector/conversation adapters có scope, không kéo personal context vào group.
- **Rủi ro còn lại:** Client cũ, mixed-scope cursor/cache, duplicate domain logic; Firestore indexes/read costs chưa đo.
- **Tiêu chí test:** P01–09, W01/W03–05/W17; không group ID/count trong personal query; group record chỉ một canonical location; rollback đóng group không lộ vào personal.
- **Approval Status:** PENDING APPROVAL.

### DEC-02

- **Nội dung gốc:** Mọi thành viên active xem mọi task nhóm; Member chỉ progress việc được giao.
- **Vấn đề:** Chưa rõ nhóm là board công khai nội bộ hay task-level private ACL; chưa rõ “progress” gồm trường nào.
- **Phương án:** Toàn nhóm đọc task chung + assignee-only progress; chỉ đọc việc được giao; hoặc tùy chỉnh ACL theo task.
- **Khuyến nghị:** Phương án đầu, field/transition contract §11.1–11.2; **APPROVE** DEC-02, không mặc nhiên mở quyền tạo task/cancel cho Member.
- **Lý do:** Đúng mô hình nhóm học tập, giữ chính sách cố định, tránh ACL builder ở MVP. “Đọc toàn bộ task” cần người tạo hiểu đây không phải ghi chú riêng tư.
- **Ảnh hưởng dữ liệu hiện tại:** Chỉ group task mới; personal task vẫn owner-only. Không suy assigneeId từ assignee text cũ.
- **Ảnh hưởng bảo mật:** Member có thể thấy nội dung mọi task chung nhưng chỉ sửa status/checklist completion của task assigned đúng UID active; các trường server-derived không là quyền nhập client.
- **13B/13C:** 13B cần endpoint progress riêng, stable checklist IDs; 13C AI không được vượt các field permissions này.
- **Rủi ro còn lại:** Người dùng nhập nội dung nhạy cảm vào task nhóm; assignee vừa đổi; stale revision; checklist/title tamper trong cả mảng.
- **Tiêu chí test:** W08/W09/W11/W12/W15, R01/R04/R14, A09 ở 13C; negative patch toàn mảng, trường lạ, completedAt/progress giả và task không được giao đều không ghi.
- **Approval Status:** PENDING APPROVAL.

### DEC-03

- **Nội dung gốc:** Singular Owner; Leader mời Member; không group hard-delete MVP; Member không cancel.
- **Vấn đề:** Quyền điều hành, bảo toàn tài nguyên và singular-owner invariant chưa tách khỏi vòng đời tài khoản Auth.
- **Phương án:** Một Owner + fixed roles; nhiều Owners; hoặc Leader được quản lý role/revoke. Task hard-delete ngay hoặc giữ task và cancel khi module quản lý đầy đủ được mở.
- **Khuyến nghị:** Giữ nội dung gốc; **APPROVE** DEC-03 với ranh giới owner/account §11.5 và roadmap §11.6. Chính sách có quyền không có nghĩa mọi thao tác phải ship trong slice 13B.
- **Lý do:** Không nâng quyền gián tiếp qua Leader; tài nguyên nhóm không mất khi thành viên rời nhóm. Singular ownerId canonical tránh hai nguồn role Owner.
- **Ảnh hưởng dữ liệu hiện tại:** Không đổi account/personal records; group task/tài liệu mới thuộc nhóm, createdBy không là owner cá nhân.
- **Ảnh hưởng bảo mật:** Owner-only role/revoke; Leader chỉ invite Member; deny self-escalation/owner removal. Không thể hứa chặn mọi xóa Firebase account bên ngoài ứng dụng bằng UI preflight.
- **13B/13C:** 13B owner revoke non-owner, fixed role resolution; transfer/leave/archive/cancel UI ngoài slice. 13C AI kế thừa cùng quyền; không tự chuyển Owner hoặc xóa tài nguyên.
- **Rủi ro còn lại:** Owner mất tài khoản; phương án phục hồi cần runbook và xác minh quyền, không tự chọn Leader thay thế. “Đúng một ownerId” là invariant dữ liệu, không là bảo đảm tài khoản external tồn tại vĩnh viễn.
- **Tiêu chí test:** W02/W06/W15, R02/R14; owner-target revoke deny variant phải có trước ship; R11/R12/R16 đầy đủ chỉ khi lifecycle module được triển khai.
- **Approval Status:** PENDING APPROVAL.

### DEC-04

- **Nội dung gốc:** Group mutation Node-only; client Rules read-only nhóm; membership/discovery server-controlled.
- **Vấn đề:** Client direct writes và Admin SDK có hai enforcement boundaries, không thể dùng UI hoặc Rules thay kiểm quyền backend.
- **Phương án:** Client CRUD có Rules rất chi tiết; backend-only cả read/write; hoặc client scoped read + Node-only mutations.
- **Khuyến nghị:** Phương án cuối; **APPROVE** DEC-04. Không nới group write cho Owner trên client để tiện UI.
- **Lý do:** Field/revision/checklist/idempotency được kiểm thống nhất trong server transaction; vẫn dùng được listeners đọc có Rules. Không cần REST hóa lại toàn bộ personal app.
- **Ảnh hưởng dữ liệu hiện tại:** Personal direct CRUD giữ nguyên; group records mới thêm server timestamps/revisions/operation receipts. Không sửa schema trong lượt review này.
- **Ảnh hưởng bảo mật:** Admin phải đọc workspace + actor membership + resource/references trong transaction; client writes deny kể cả valid Owner; private invite/token data không nằm trong directory doc được đọc.
- **13B/13C:** 13B domain service là authority; 13C action execution gọi cùng domain service thay vì dùng quyền đặc biệt của AI.
- **Rủi ro còn lại:** Missed Admin route, retry callback có side effects, claim/action không atomic, Rules read query không khớp; §11.9 làm rõ.
- **Tiêu chí test:** W03–08/W11/W12/W14/W16–18, R01–10/R13–15; fault injection, replay và concurrent barriers trên transaction thật ở môi trường thử.
- **Approval Status:** PENDING APPROVAL.

### DEC-05

- **Nội dung gốc:** Mất quyền chặn group-private history; archive history read nhưng không AI/source mới; retention chưa chốt thời hạn.
- **Vấn đề:** Privacy của conversation không đồng nghĩa giữ quyền đọc dữ liệu nhóm sau revoke; thời hạn retention và rejoin chưa xác định.
- **Phương án:** Giữ truy cập lịch sử vô thời hạn; chặn phục vụ nhưng giữ vô hạn; chặn phục vụ và xóa theo retention được phê duyệt; xóa ngay (có nguy cơ mất cơ hội phục hồi hợp lệ).
- **Khuyến nghị:** **REVISE** để bổ sung retention/rejoin/citation contract §11.7–11.8; giữ nguyên dòng DEC gốc. Đề xuất mới: chặn ngay fresh serving sau revoke; conversation của membership generation cũ không tự phục hồi khi rejoin; purge nội dung group-private của generation cũ sau 30 ngày kể từ revoked/left, nếu chính sách lưu giữ hợp lệ không yêu cầu khác. Không dùng con số 30 ngày như kết quả audit hoặc quy định đã có.
- **Lý do:** Giảm retained private content nhưng không nhận vơ khả năng thu hồi dữ liệu đã đọc; purge là nội dung riêng của 13C, không phải job đã tồn tại.
- **Ảnh hưởng dữ liệu hiện tại:** Không xóa hoặc sửa personal/legacy history; proposal purge chỉ áp dụng group-private conversations mới sau khi có approval/implementation.
- **Ảnh hưởng bảo mật:** Owner nhóm không mặc nhiên đọc chat riêng; revoke chặn backend/source và UI cache; không ẩn nội dung chỉ bằng cách gỡ citation chip.
- **13B/13C:** Không chặn code task-only 13B nếu Group AI tuyệt đối disabled; trước 13C implementation cần duyệt retention, scope generation và thiết kế purge; trước 13C release phải xác minh xử lý cả text/cache/source/history.
- **Rủi ro còn lại:** Bản copy/screenshot/backups, dữ liệu nhóm trộn trong câu trả lời cũ, rejoin và retention exception. Cần chính sách backup/log retention riêng, không hứa hard-delete mọi bản sao ngay.
- **Tiêu chí test:** A02/A07/A11/A12/A18; variants thời hạn trước/sau 30 ngày bằng clock fixture khi purge được implement; mất quyền không trả excerpt kể cả từ inline text/search/export.
- **Approval Status:** PENDING APPROVAL.

### DEC-06

- **Nội dung gốc:** Invitation verified recipient, token hash/expiry, kiểm inviter tại accept; email delivery chưa ship.
- **Vấn đề:** Chưa chọn recipient proof/TTL/replay semantics; code login/register đọc lại không có sendEmailVerification/emailVerified flow được chứng minh.
- **Phương án:** Link bearer ai có cũng join (không khuyến nghị); recipient UID xác định trước; hoặc verified-email recipient bound rồi bind accepted UID. Email provider tự gửi và link chia sẻ thủ công là hai lựa chọn delivery khác nhau.
- **Khuyến nghị:** **REVISE** để chọn verified-email flow kèm tham số §11.3; link chia sẻ thủ công cho 13B, không provider email mời tự động. Không thêm fallback “Owner xác nhận UID” nếu chưa duyệt thành phương án riêng.
- **Lý do:** Không cho forward link chiếm membership; giữ định danh/claim từ Firebase và kiểm current authority khi accept. Invitation service không thay Firebase Auth, nhưng cần một UX xác minh email tối thiểu đã được cho phép riêng trước triển khai.
- **Ảnh hưởng dữ liệu hiện tại:** Không migrate accounts/passwords; thêm invite/membership/projection records mới; không log token/plain email tùy tiện.
- **Ảnh hưởng bảo mật:** Random token hash, verified recipient, expiry, single-use atomic, issuer role ceiling; accept replay không regrant role/member đã revoke. Directory không lộ email.
- **13B/13C:** Là quyết định bắt buộc trước invitation implementation 13B. 13C tái dùng active memberships, không dùng pending invitation làm quyền.
- **Rủi ro còn lại:** Verification email delivery/quota, stale ID token, email matching policy, token xuất hiện trong browser history; URL/query log redaction và referrer policy cần nghiệm thu trước staging public.
- **Tiêu chí test:** R07–10, W02/W18; thêm variants chưa verified/token cũ/email sai/link expired/issuer mất quyền/đổi role/accept sau deadline. Các variants mới chưa chạy và không tăng số scenario gốc 61.
- **Approval Status:** PENDING APPROVAL.

### DEC-07

- **Nội dung gốc:** 13B task-only; calendar/docs/AI/analytics/reminders nhóm deny đến slice tương ứng.
- **Vấn đề:** Rollout cũ còn ghi group edit/leave/role/archive và counts có thể mở nếu có adapter; phạm vi chưa hoàn toàn trùng vertical slice tối thiểu người dùng yêu cầu.
- **Phương án:** Toàn bộ nhóm/task management cùng một đợt; vertical slice tối thiểu; chỉ tạo nhóm chưa giao việc (không đủ chứng minh nghiệp vụ).
- **Khuyến nghị:** **REVISE phần phạm vi triển khai**, không đổi nội dung deny hoặc ID DEC: 13B chỉ Create Workspace → Invite Member → Accept Invitation → Assign Task → Update Progress → Revoke Membership. Task creation, scoped list/detail, scope selection và directory tối thiểu là prerequisite của luồng, không module bổ sung. Không group Dashboard/analytics, task editor đầy đủ, role-management UI, leave/transfer/archive UI, cancel/hard-delete ở slice này.
- **Lý do:** Luồng có thể review/test đầu-cuối; không đẩy features chưa đủ authorization ra UI. Policy role/lifecycle vẫn được thiết kế cho tương lai; không giả mọi quyền đã có endpoint.
- **Ảnh hưởng dữ liệu hiện tại:** Không đổi personal; chỉ group records mới của slice. Group assignee/creator/authority không tạo mirror task hoặc event personal.
- **Ảnh hưởng bảo mật:** Unsupported scope deny trước LLM/embedding/write; stale UI/HTTP direct call không tạo personal thay group. Archived/inactive fixtures phải bị deny dù chưa có archive/leave UI.
- **13B/13C:** 13B không gọi group AI; 13C có approval riêng và chỉ mở domain actions đã tồn tại. Group calendar/docs/binary/reminders vẫn cần vertical slice riêng.
- **Rủi ro còn lại:** UI switcher vô tình route vào personal module; endpoint bỏ qua field scope; test legacy đòi chạy feature chưa ship. Plan và phân loại test đã được thu hẹp, không sửa expected decision gốc.
- **Tiêu chí test:** A01 + group deny trên mọi entrypoint, W01–09/W11–12/W14–18, R01–10/R13–15, personal regression P01–09; các tests quản lý task/lifecycle đầy đủ được defer.
- **Approval Status:** PENDING APPROVAL.

### DEC-08

- **Nội dung gốc:** Reuse staging; release theo immutable manifest; không promote dirty checkout.
- **Vấn đề:** Local dirty khác release; Rules snapshot drift; chưa có bằng chứng live reachability/current SHA từ lần audit.
- **Phương án:** Reuse staging có allowlist/manifest; tạo môi trường mới; hoặc test trực tiếp Production/đẩy dirty checkout (không khuyến nghị).
- **Khuyến nghị:** Reuse staging và immutable release; **APPROVE** DEC-08, không tự deploy hoặc tạo dịch vụ.
- **Lý do:** Tách dữ liệu và tránh chi phí môi trường mới; provenance SHA/config/artifacts giúp so sánh kết quả/rollback.
- **Ảnh hưởng dữ liệu hiện tại:** Không seed/copy Production; fixtures/cleanup chỉ đúng run staging. Không deploy local Rules toàn bộ chỉ để đồng bộ snapshot.
- **Ảnh hưởng bảo mật:** Project/token issuer/endpoint allowlist, deny Production fallback, effective Rules/index/IAM review trước release. Secrets không nằm trong manifest public.
- **13B/13C:** Có thể viết code offline sau design approval/source baseline; staging phải có live identity/config/credentials chứng minh trước test có ghi. 13C thêm provider budget và exact call evidence, không đổi model ngầm.
- **Rủi ro còn lại:** Free-service cold start, môi trường kiểm tra không kết nối, drift ngoài repo; root HTTP 200 không chứng minh auth/RBAC/RAG sẵn sàng.
- **Tiêu chí test:** Staging variants của applicable scenarios + build/config/source manifest checks, cross-project token reject, fixture cleanup, rollback drill. Không gán root exception là outage.
- **Approval Status:** PENDING APPROVAL.

## 10. Đối chiếu 17 chính sách sản phẩm được đề xuất

Chưa có dòng nào được xem là phê duyệt tự động. “Khớp” nghĩa nội dung đề xuất tương thích, không nghĩa code đã thực thi.

| Chính sách đề xuất | DEC/POL | Đối chiếu và khác biệt/tác động |
| --- | --- | --- |
| Giữ collections personal | DEC-01/POL-01 | Khớp; không thay record legacy |
| Group workspace-scoped subcollections | DEC-01 | Khớp phương án B; vẫn cần authority, không dựa path duy nhất |
| Không migration 13B | DEC-01 | Khớp; không backfill/clone personal |
| Ba vai trò Owner/Leader/Member | DEC-03/POL-03 | Khớp; UI role manager không bắt buộc trong slice |
| Một Owner mỗi workspace | DEC-03 | Khớp ownerId invariant; xóa tài khoản external không thể chỉ chặn bằng UI |
| Member xem toàn task chung | DEC-02 | Khớp; không có private task ACL |
| Member chỉ status/checklist completion việc được giao | DEC-02/POL-04 | Khớp; “progress” được giới hạn thành operations cụ thể ở §11 |
| Member không deadline/priority/assignee/ownership/workspaceId | DEC-02/04 | Khớp; còn deny fields server-derived/unknown và cấu trúc checklist |
| Leader quản lý task, chỉ mời Member | DEC-03 | Khớp policy; task editor/cancel đầy đủ defer ngoài slice, không giả đã ship |
| Leader không role/revoke thành viên | DEC-03 | Khớp; đổi quyền tại invite accept cũng phải enforce ceiling |
| Owner quản lý membership/quyền | DEC-03/04 | Khớp; 13B expose revoke/invite, full role/owner lifecycle UI chưa mở |
| Invite recipient xác định/expiry/anti-replay | DEC-06 | Khớp mục tiêu; bổ sung TTL/token/email normalization/replay contract cần duyệt |
| Thành viên rời nhóm không xóa tài nguyên nhóm | DEC-03/POL-05 | Khớp; giữ assigneeId lịch sử, mark needs reassignment, không tự chuyển owner |
| Không cross-share tài liệu | DEC-05/POL-07 | Khớp; group documents chưa mở 13B |
| Group AI conversation riêng tư người hỏi | DEC-05/POL-08 | Khớp; đọc cần cả owner conversation lẫn active membership |
| Backend kiểm quyền tại lúc ghi | DEC-04 | Khớp; phải cùng transaction với authority/resource, không chỉ middleware |
| Trước 13C backend deny AI/RAG/actions nhóm chưa hỗ trợ | DEC-07 | Khớp; denial cả context/memory/source/reindex/analyze endpoint, không fallback personal |

## 11. Bổ sung làm rõ để xin duyệt — chưa phải thay đổi policy đã duyệt

Các bổ sung là phần review gắn DEC hiện có. Không tạo DEC-09, không triển khai chức năng. Trường hợp xung đột với roadmap linh hoạt ở §4 hoặc compatibility §3 cũ, **phạm vi slice thu hẹp đề xuất tại DEC-07/rollout §8 là bản xin duyệt mới**, không coi bản cũ là approval.

### 11.1. Member field contract

Payload progress đề xuất chỉ gồm `expectedRevision`, operationId và **một** operation: `setStatus(status)` hoặc `setChecklistCompletion(itemId, completed:boolean)`. Không nhận whole task/checklist array, không tạo/sửa/xóa/reorder item. Owner/Leader dùng operation tương ứng của domain, không được set protected fields tùy ý.

Server đọc task đang tồn tại và authority; Member phải active, assigneeId==UID, workspace active, task không cancelled. Chỉ status nghiệp vụ todo/in_progress/completed được nhận; không nhận nhãn tiếng Việt trong contract group mới. Shared normalization dùng cho read/legacy, không mở rộng group write schema với mọi alias. Server suy completed, completedAt, updatedAt/By, revision; reject client đưa chúng hoặc field lạ. `progress` checklist tính khi đọc; không tự hoàn thành task khi checklist 100%, và đánh task complete không tự đánh tất cả items. Checklist và task status là hai chỉ số riêng, UI không gán chúng thành cùng một số.

### 11.2. Task transition contract

| Từ → đến | Assigned Member | Owner/Leader khi operation được mở | Lifecycle |
| --- | --- | --- | --- |
| todo ↔ in_progress | Allow | Allow | completed=false, completedAt=null |
| todo/in_progress → completed | Allow | Allow | completed=true, server completedAt thời điểm commit |
| completed → todo/in_progress | Allow explicit reopen | Allow | completed=false, completedAt=null; không xóa audit transition trước đó |
| Same status / same checklist boolean | Allow no-op sau current authorization | Allow no-op | Không đổi completedAt, revision hoặc updatedAt; trả current result |
| Any noncancelled → cancelled | Deny | Policy allow, operation defer ngoài slice 13B | completed=false, completedAt=null |
| cancelled → todo/in_progress | Deny | Explicit restore khi module hỗ trợ | Reopen null timestamp |
| cancelled → completed | Deny | Deny direct; restore trước | Không bịa ngày complete |
| Unknown state/invalid field/type | Deny | Deny | 0 writes |

Member vẫn có thể toggle checklist của task completed nếu còn được giao và chưa cancelled; thao tác đó không reopen task. Đây là đề xuất minh bạch về hai chỉ số, không thêm quy tắc “checklist phải 100% mới complete” chưa được yêu cầu. Dữ liệu legacy completed thiếu completedAt không bị backfill khi sửa title/checklist; re-complete sau một reopen hợp lệ tạo timestamp mới. History completions nhiều lần là audit transition, không được suy từ một completedAt hiện tại.

### 11.3. Invitation contract cụ thể đề xuất cho DEC-06

- Recipient là một email xác định khi issue, không wildcard/domain invite; chỉ accept sau khi chứng minh tài khoản đang sở hữu verified email đó. Normalization xin duyệt: bỏ ASCII whitespace ở hai đầu, lowercase phần domain, giữ nguyên local-part/case/Unicode; không xóa dấu chấm/plus tag, không alias/fuzzy matching. So sánh toàn chuỗi sau cùng một hàm normalize ở issue/accept. Mismatch thì deny và issue lại đúng địa chỉ, không đoán hai email là một. Contract-test case/plus/dot/Unicode/whitespace bằng dữ liệu tổng hợp; đây là matching policy đề xuất, không tuyên bố mọi provider coi local-part phân biệt hoa/thường.
- Token random 32 bytes từ CSPRNG (256 bits), chỉ lưu SHA-256 hash; TTL **48 giờ** từ server createdAt, `now >= expiresAt` là expired. Đây là thông số xin duyệt, không tiêu chuẩn đã đo hoặc đã áp dụng.
- Link invitation chia sẻ thủ công; không tự gửi email invite provider trong 13B. Firebase verification email là luồng chứng minh email tách biệt, cần UX tối thiểu và refreshed token; nếu không được chấp thuận dependency này thì invitation slice BLOCKED, không fallback join bằng email body/UID tùy ý.
- Chưa verified, sai recipient, missing/expired/revoked token: deny generic, không trả email kỳ vọng. Identity proof xin duyệt: ID token hợp lệ và refreshed với `email_verified=true`; backend tra **đúng UID đã xác thực** qua Firebase Admin Auth, yêu cầu account tồn tại, không disabled, `emailVerified=true`, email current account khớp token và recipient theo cùng normalization. Không tra public endpoint bằng arbitrary email để dò tài khoản. Thiếu quyền IAM/lookup unavailable thì fail closed 503, không fallback chỉ body/local boolean. Backend hiện chưa được chứng minh có IAM cho Auth lookup; cần review least-privilege permission/budget trước staging, không tự cấp Firebase Admin toàn quyền. Không thay identity provider hoặc lưu mật khẩu riêng.
- Issue/accept dùng workspace active và issuer membership hiện tại. Owner có thể mời Member/Leader theo policy, nhưng UI invite của slice chỉ Member; Leader chỉ Member. Role request khác ở invite Member endpoint bị deny. Đổi role đầy đủ là feature ngoài slice.
- Accept transaction: workspace + inviter membership + invite + target membership + operation receipt; kiểm recipient, token hash, deadline, issuer quyền hiện tại và invite role ceiling. Server bind `acceptedByUid`, mark accepted, tạo membership/projection atomic. Không role overwrite khi target đã active; trả already-member hoặc same receipt sau authz, không cấp thêm quyền.
- Replay cùng token/UID đã accept và membership vẫn active trả cùng receipt, không tạo membership/revision/grant mới. Target revoked/left sau đó thì deny old token. Muốn trở lại cần invite mới và membership generation mới; invitation không có quyền re-enable user khác.
- Revoke membership vô hiệu lời mời pending cho recipient/generation cũ: phương án triển khai cần bounded invite invalidation hoặc canonical invite-generation check trong transaction, không unbounded scan giữa transaction. Issue mới sau revoke chỉ Owner hoặc Leader có quyền hiện tại thực hiện, không hồi sinh từ link cũ.
- Đối với invite do issuer bị downgrade: chỉ còn hợp lệ nếu role hiện tại vẫn cho phép invite role đã issue; revoked/left/inactive issuer thì deny. Không “grandfather” token lúc issuer còn Owner.
- Rate limit issue/accept theo authenticated actor; URL token không vào app/access/analytics/referrer logs. Error/receipt không echo token. TTL cleanup không là authority; invite expired vẫn deny dù chưa bị xóa.

### 11.4. Task khi assignee bị revoke/left

Giữ task, createdBy, assigneeId và business status/checklist để không giả lịch sử. Quyền progress của UID cũ mất theo commit membership; UI suy `needsReassignment` từ assignee không active, không chạy unbounded rewrite tất cả tasks trong revoke transaction. Owner/Leader assign UID active khác hoặc unassign null. Không chuyển sang personal, không auto assign Owner, không tự complete/cancel. Former member vẫn không được đọc tasks chung sau revoke dù createdBy/assigneeId còn là UID đó. Rejoin generation mới không tự phục hồi assignment authority cũ: yêu cầu Owner/Leader xác nhận lại assignment generation; group task mới cần assignment-generation binding để phân biệt UID trùng. Đây là bổ sung thiết kế, chưa đổi schema runtime.

### 11.5. Owner muốn rời nhóm hoặc mất tài khoản

Trong slice 13B, revoke endpoint chỉ cho Owner loại **non-owner**; không expose owner leave/self-demote/transfer/account-delete flow. Khi user tìm operation chưa hỗ trợ, trả unavailable, không sửa ownerId. Transfer tương lai phải atomic ownerId + memberships/generations/revisions; target active, creator không tự là owner sau transfer; previous Owner thành Leader theo đề xuất cũ.

Không hứa preflight của app chặn Firebase account bị xóa qua công cụ/provider bên ngoài. Phân biệt invariant **một ownerId canonical** và operational risk **owner identity không còn khả dụng**. Khi đã phát hiện Owner identity disabled/deleted, fail closed business writes, giữ records và xử lý recovery có xác minh quản trị riêng; không tự trao quyền cho Leader bằng email/tên. Trước Production nhóm cần runbook phát hiện/recovery và giới hạn phát hiện thực tế được duyệt; không thiết kế job mới hoặc giả tuyên bố tức thời trong 13A. Token/membership revocation không thay hoàn toàn account lifecycle audit.

### 11.6. Archived workspace

Slice chưa mở archive/restore/leave UI/API, nhưng resolver vẫn phải deny writes nếu canonical state archived (test bằng fixture không đòi feature archive đã ship). Active members đọc tasks/directory theo POL-05; revoked/left đọc deny. Không accept invite, assign/progress hoặc AI/source/job mới. Administrative revoke non-owner vẫn Owner-only khi endpoint đó được triển khai. Self-leave/restore/role change trên archived là policy tương lai ở R16, không bắt chạy tích cực trước có implementation. History archived trong 13C: chỉ owner conversation còn membership active đọc nội dung đã có; không tạo answer/source retrieval mới.

### 11.7. History sau mất membership

Mọi fresh read/list/search/export/persist conversation group cần owner UID đúng và current membership active **đúng generation**. Revoke chặn toàn conversation group chứa dữ liệu đã mất quyền; không chỉ ẩn source chip vì answer text đã chứa trích đoạn. Personal conversations giữ nguyên. Không chuyển group answer vào personal history để né quyền. UI purge cache group, bỏ pending response; server deny requests mới. Data đã nhận/download không recall được.

Retention xin duyệt: purge nội dung conversation của generation bị revoked/left sau 30 ngày; trước purge chỉ giữ server-side không phục vụ người đã mất quyền, Owner nhóm không được đọc thay. Rejoin không tự mở history generation cũ. Membership revokedAt gốc không được reset vô hạn do retry; clock purge dùng timestamp server đó. Nếu restore là nhu cầu sản phẩm, cần quyết định riêng trước 13C, không ngầm cho phép. Thời hạn backup/audit/legal exceptions chưa được phê duyệt; DEC-05 vẫn REVISE, không hứa toàn bộ bản sao bị xóa ngày 30.

### 11.8. Citation không còn quyền

Preview/open original/search đều reauthorize nguồn canonical, workspace/member generation và sourceHash/chunk hiện tại. Missing/foreign source cùng safe error; không lộ title/excerpt/page qua error body. Deleted/stale revision thì không tạo citation thay thế hoặc số trang giả. Sau revoke chặn cả history gốc và cached excerpt; source URL có token bearer lâu dài không được dùng làm quyền download revocable. Original-file pipeline chưa có thì không invent URL. Khác ACL trong cùng conversation tương lai phải được thiết kế rõ trước feature sharing; bản đầu không cross-share nên deny toàn group conversation generation mất quyền.

### 11.9. Transaction/revision contract

- Group task write phải đọc workspace state/revision, actor membership state/role/generation/revision, canonical task revision, assignee membership/generation khi assign và operation record trong **cùng transaction**. Tất cả reads trước writes; membership/archive mutation ghi canonical authority docs tương ứng để tạo conflict thật.
- `expectedRevision` resource bắt buộc; mismatch trả 409, không silent last-write-wins. Các revisions client không chứng minh quyền; authority luôn đọc mới, transaction retry phải chạy lại authorization. Membership change commit trước task commit khiến task transaction retry/deny; task commit trước revoke là write hợp lệ theo thứ tự commit, không undo giả.
- Operation ID bind authenticated UID + workspace + operation kind + canonical payload hash, stored dưới scope/namespace; cùng ID khác payload/scope không thành duplicate-success. Resource và success receipt ghi atomic; invite accept cũng thế. Đọc receipt phải reauthorize hiện tại trước trả resource/result để không leak sau revoke. No-op/replay không tăng revision lại.
- Không gọi LLM/email/HTTP side effects trong transaction callback (callback có thể retry). Actor/target membership revisions/generations không lấy từ client làm authority. Audit metadata cần thiết ghi atomic cùng write; log transport ngoài transaction có thể fail nhưng không được biến committed success thành “chưa ghi”.
- Node rate-limit không thay idempotency; cache quyền không thay transaction. 13C authorize/recheck trước serve/persist answer, nhưng không giữ transaction trong suốt LLM. Bytes đã gửi trước revoke không bị thu hồi và request cancelled không chứng minh write chưa commit.

## 12. Kết quả review và change log

**Kết luận review: REVISION REQUIRED.** Không BLOCKED toàn audit vì staging probe thiếu bằng chứng; chưa READY FOR APPROVAL trọn bộ vì DEC-05/06/07 còn nội dung bổ sung phải được người quản lý chốt. APPROVE recommendation: DEC-01/02/03/04/08. REVISE recommendation: DEC-05/06/07. Không DEC nào APPROVED; tất cả PENDING APPROVAL. Không tự bắt đầu Phase 13B.

Thay đổi tài liệu lần review: thêm phân tích 11 trường cho từng DEC; đối chiếu 17 policy; đề xuất field/transition/invite/revocation/history/transaction contracts; nêu rõ owner external-account boundary; thu hẹp roadmap 13B và định nghĩa retention/TTL đề xuất. Giữ nguyên bảng DEC gốc §8 và các số ID; không đổi code/Rules/DB/UI/model/deployment.

## 13. Approval ledger hiện hành — 08/12/2026

| Quyết định | Approval Status | Nội dung được duyệt |
| --- | --- | --- |
| DEC-01 | APPROVED | B: personal giữ nguyên, group subcollections, không migration personal |
| DEC-02 | APPROVED | Shared group read, Member assigned-only status/checklist completion theo §11 |
| DEC-03 | APPROVED | Singular Owner, fixed roles, Leader chỉ invite Member; không hard-delete/cancel Member |
| DEC-04 | APPROVED | Group writes Node-only; membership/resource/revision/receipts kiểm trong transaction |
| DEC-05 | APPROVED | Mất quyền chặn history/source mới; rejoin không phục hồi history generation cũ; retention nội dung 30 ngày cho thiết kế 13C |
| DEC-06 | APPROVED | Verified recipient; token 256-bit hash, TTL 48h; link mời thủ công, email-verification UX tối thiểu; recheck current identity/issuer; replay không regrant |
| DEC-07 | APPROVED | Slice Create Workspace → Invite → Accept → Create Task → Assign → Progress → Revoke; các module/operations ngoài slice vẫn defer |
| DEC-08 | APPROVED | Reuse staging, clean artifact/config manifest, không tự deploy/không dirty-checkout promotion |

Không thay taxonomy/IDs của DEC, không backdate approval vào review cũ. Owner recovery, backup/retention exceptions, cloud IAM/effective Rules và rollout evidence vẫn là release dependencies theo từng capability; không dùng approval này để tuyên bố chúng đã được implement/test. Không tự bắt đầu 13C hoặc deploy Production.
