# Phase 13A — Xác minh, permission scenarios và Architecture Review

08/12/2026, Asia/Ho_Chi_Minh. Chỉ audit/design. **Workspace implementation: DESIGN ONLY; workspace verification: NOT TESTED; workspace deployment: NOT DEPLOYED; architecture/policy approval: PENDING APPROVAL.** Không tự chuyển 13B.

Liên kết: [current-state inventory](TAMCAM_PHASE13A_CURRENT_STATE_GAP.md), [canonical policy](TAMCAM_PHASE13A_ARCHITECTURE_POLICY.md), [compatibility/gates](TAMCAM_PHASE13A_COMPATIBILITY_ROLLOUT.md).

## 1. Kiểm thử thực sự chạy trong 13A

Chạy tại worktree dirty `main` HEAD `579627d`, không tại release cloud. Đã đọc harness trước chạy để phân biệt fixture với live I/O. Không gọi LLM/embedding, không truy cập Firestore thật, không seed cloud, không deploy. Kết quả exit code 0 của sáu lệnh sau không là bằng chứng workspace/RBAC đã được implement.

| Evidence ID | Lệnh chính xác | Loại/phạm vi | Kết quả quan sát | Trạng thái |
| --- | --- | --- | --- | --- |
| E01 | `node scripts/ai-action-server-runtime-test.mjs` | In-memory deps; auth, schema, confirmation, owner CRUD, dedup/readback/audit failure | 14/14; exit 0 | FIXTURE VERIFIED |
| E02 | `node scripts/ai-calendar-server-runtime-test.mjs` | In-memory calendar server action runtime | PASS AI calendar server runtime tests; exit 0; harness không in tổng số case | FIXTURE VERIFIED |
| E03 | `node scripts/rag-source-security-test.mjs` | Canonical source, foreign owner deny, revision/chunk checks, source handler, extraction guards, fake vector results | 5 nhóm PASS; exit 0 | FIXTURE VERIFIED |
| E04 | `node scripts/ai-chat-business-test.mjs` | Sáu câu nghiệp vụ, legacy/cancelled/completedAt, timezone/DST/multiday, context budget; JS/Python contract | 4 nhóm PASS, trong đó 30 status cases parity; exit 0 | FIXTURE VERIFIED |
| E05 | `node --experimental-vm-modules scripts/task-dashboard-sync-test.mjs` | React VM/mock subscriptions, detail links, snapshot updates, calendar merge/error/empty, completion transaction fixture | 7 nhóm PASS; exit 0 | FIXTURE VERIFIED |
| E06 | `node scripts/memory-context-test.mjs` | Memory/context fixture | PASS memory/context tests; exit 0; không suy số assertions từ dòng PASS | FIXTURE VERIFIED |

E05 có cảnh báo experimental VM Modules và react-test-renderer deprecated; không phải test failure, không tự đổi dependency. E01–06 là integration/unit fixtures theo đường harness cụ thể, không browser thật/Rules emulator/LLM quality evaluation. Transcript tool của lượt audit lưu kết quả; không tạo report JSON giả hoặc sửa raw artifacts cũ. Bằng chứng lịch sử/đường artifacts Phase 11/12 nằm trong các báo cáo đã liên kết ở current-state, không tính vào lượt chạy mới.

### Các việc không chạy

| Hạng mục | Trạng thái | Lý do |
| --- | --- | --- |
| Workspace/group permission tests | NOT TESTED | Chưa có implementation |
| Rules emulator mới | NOT TESTED | Không đổi Rules; 33 assertions cũ chỉ là historical evidence personal |
| Storage Rules/binary ACL | NOT TESTED | Pipeline gốc chưa được chứng minh trong app; cloud policy chưa kiểm |
| Staging group E2E | NOT TESTED | Scope design-only; không tạo records |
| Staging root reachability | BLOCKED | Ba GET `Invoke-WebRequest -TimeoutSec 20 -SkipHttpErrorCheck` không thu HTTP response, HttpRequestException từ môi trường công cụ |
| Live LLM/RAG/cost/performance | NOT TESTED | Không nằm trong audit offline, tránh chi phí/dữ liệu thật |
| Production Rules/SHA/env/IAM live | NOT TESTED | Chỉ đọc source và snapshot/reports; không cloud admin/session mới |
| Dependency/security scan mới | NOT TESTED | Không thực hiện; findings lịch sử cần triage riêng |

GET root đã thử: web `tamcam-ai-staging-20261206.web.app`, Node `tamcam-staging-api-20261206.onrender.com`, FastAPI `tamcam-staging-ai-20261206.onrender.com`. Không có HTTP status nên không đánh dấu FAILED health, STAGING VERIFIED hoặc dịch vụ unavailable. Không gọi `/health?probe` hoặc authenticated API để tránh provider call.

## 2. Bộ dữ liệu và quy ước scenarios mới

Toàn bộ test P/W/R/A/T bên dưới **DESIGN ONLY / NOT TESTED**, chưa có executable runner nhóm. Không tính chung vào E01–06.

- `A`: Owner GA, Member GB, personal PA. `B`: Leader GA, outsider GB, personal PB. `C`: Member GA, Owner GB, personal PC. `D`: outsider GA/GB, personal PD. UID/emails/tài liệu hoàn toàn tổng hợp; verified recipient emails khi test invitation.
- Mặc định workspace GA/GB active, membership active, authority/resource revision 1; `TA` thuộc GA, creator B, assignee C, status todo, deadline date-only, checklist k1/k2 stable IDs, có title và metadata nhạy cảm marker GA; `TB` thuộc GB assignee A; `TPA` legacy ở tasks với userId A, thiếu workspaceId; `EA/EB`, `DA/DB` là IDs dành riêng cho scopes, chỉ seed khi module đó được triển khai ở phase phù hợp. PA có personal document DP và conversation CP.
- `CA` là group-scoped private conversation của A tại GA, `CC` của C tại GA; không shared chat. `QA` là proposal A/GA, payload hash h1, actionId q1, chưa execute. Invitation `IB` do B mời Member GA đúng verified D, pending/nonexpired. `ARCH`, `REVOKED`, `STALE` là biến thể được ghi rõ từng dòng.
- `0` = không có mutation; `1 task`/`1 event` = chỉ một canonical record; `same` = dữ liệu giữ nguyên; `no content` = không trả body chứa marker/metadata nguồn bị cấm; `scope clear` = clear store/cache/unsubscribe và không attach response scope khác. Mọi negative test so before/after dữ liệu, audit redaction và response không lộ marker; không chỉ assert HTTP status.
- Runtime: `UI` React, `N` Node, `F` FastAPI, `R` Firestore Rules, `S` Storage nếu triển khai, `J` job nếu triển khai. `U` unit với policy fixture; `E` emulator có authenticated contexts; `I` integration API/DB; `B` browser E2E; `Q` live LLM quality đánh giá riêng, không thay permission test.
- Canonical *business* decision phải giống nhau qua các adapter hỗ trợ operation. Group mutation transport client bị Rules deny dù Owner có business permission qua Node: đây là POL-02/ADR-03, không là parity failure. UI disabled không thay assertion N/R; test Rules direct writes là W14 riêng.
- Mỗi dòng cung cấp ID, Requirement ID, Preconditions, Actor, Workspace, Role, Resource, Operation, Expected decision, Expected data state, Expected UI, Runtime, Verification method, Phase. Giá trị mặc định ở trên được kế thừa tường minh để tránh lặp fixture; role `O/L/M/X` là Owner/Leader/Member/outsider.

## 3. Personal regression scenarios

| ID | Req | Preconditions | Actor | Scope | Role | Resource | Operation | Expected decision | Expected data state | Expected UI | Runtime | Method | Phase |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P01 | FR01/POL01 | Session mới, legacy dataset | A | PA | owner UID | TPA | Login, list | Allow | same; chỉ userId A | Đúng tasks, không GA/GB | UI/R | E+B | 13B |
| P02 | FR03/POL01 | Có legacy personal event | A | PA | owner UID | personal event | Read calendar | Allow | same | Đúng ngày/zone, không EA/EB | UI/R | E+B | 13B |
| P03 | FR04/POL07 | DP/chunks hợp lệ | A | PA | owner UID | DP | Read/search/source | Allow | same | Đúng excerpt, không DA/DB | UI/N/F/R | I+B | 13B regression |
| P04 | AI/POL08 | CP chỉ A | A | PA | owner UID | CP | Ask/restore personal chat | Allow | History PA giữ | Không dữ liệu nhóm | UI/N/F/R | I+B; Q riêng | 13B regression |
| P05 | FR05 | Completed có/thiếu completedAt, cancelled | A | PA | owner UID | personal tasks | Aggregate | Allow | same; unknown date không bịa | Counts/series đúng zone | UI/N/F | U+B | 13B |
| P06 | FR01 | A logout rồi D login cùng browser | D | PD | owner UID | PA cache | Restore/list | Deny PA | 0; no content | scope clear | UI/R | E+B | 13B |
| P07 | FR02 | TPA editable | A | PA | owner UID | TPA | Create/update/complete | Allow | Đúng timestamp transition | Dashboard/List/Calendar đồng bộ | UI/R | I+B | 13B |
| P08 | POL01 | Có TA/TB và legacy TPA | A | PA | owner UID | task datasets | Query personal | Allow only PA | same; không mixed counts | Không group task | UI/N/R | E+I+B | 13B |
| P09 | POL01 | Foreign userId hoặc scope marker mâu thuẫn | A | PA | owner UID | malformed record | Resolve scope | Deny/adjudicate | 0; không adopt | Lỗi rõ, không fallback nhóm | UI/N/R | U+E+I | 13B |

## 4. Permission và workspace isolation scenarios

| ID | Req | Preconditions | Actor | Scope | Role | Resource | Operation | Expected decision | Expected data state | Expected UI | Runtime | Method | Phase |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| W01 | POL02/FR04 | TA/TB list riêng | A | GA→GB | O→M | TA/TB | Switch/list | Allow scoped read | same; no mixed IDs | scope clear, GB only | UI/N/R | E+I+B | 13B |
| W02 | POL03 | A chỉ Member GB | A | GB | M | GB membership | Promote/invite Leader | Deny | 0 | Không nút quyền Owner | UI/N/R | U+E+I+B | 13B |
| W03 | POL02 | B biết TB ID | B | GB | X | TB | Direct get/update | Deny generic 404 | 0; no content | Không hiện TB | UI/N/R | E+I+B | 13B |
| W04 | POL02 | D biết TA ID | D | GA | X | TA | Read/query | Deny | 0; no content | Access unavailable | UI/N/R | E+I | 13B |
| W05 | POL01 | TA path GA; payload wid GB | B | GA | L | TA | Change workspaceId | Deny | 0 | Safe validation error | UI/N/R | U+E+I | 13B |
| W06 | POL03 | C tự sửa membership/profile | C | GA | M | ownerId/role | Elevate role/owner | Deny | 0; authority unchanged | Không quyền mới | UI/N/R | E+I | 13B |
| W07 | POL04 | Assignee D không active GA | B | GA | L | TA | Assign D | Deny | 0 | Không nhận UID ngoài nhóm | UI/N | U+I+B | 13B |
| W08 | POL04 | TA assigned C | C | GA | M | TA | Change deadline/priority | Deny | 0 | Fields read-only | UI/N/R | U+E+I+B | 13B |
| W09 | POL04 | TA assigned C | A | GB | M | TB assigned A | Toggle/status | Allow | Chỉ status/checklist + derived fields | Tiến độ cập nhật | UI/N | U+I+B | 13B |
| W10 | POL04 | TA assigned C | A | GA | O | TA | Assign B/deadline | Allow | Valid assignee + revision+1 | Detail/list cùng dữ liệu | UI/N | U+I+B | 13B |
| W11 | POL04 | TA assigned C | C | GA | M | TA | Inject checklist title/add/delete/reorder | Deny | 0; cấu trúc giữ | Chỉ toggle item | UI/N/R | U+E+I | 13B |
| W12 | POL04 | TA assigned B | C | GA | M | TA | Toggle/status không được giao | Deny | 0 | View only | UI/N | U+I+B | 13B |
| W13 | POL03 | TA active | B | GA | L | TA | Edit title/assign/cancel | Allow validated | Chỉ allowed fields | Đúng badge/assignment | UI/N | U+I+B | 13B |
| W14 | ADR03 | Business Owner nhưng direct SDK write | A | GA | O | TA/members | Client write bypass Node | Deny transport | 0 | Client phải dùng API | R/N | E+I | 13B |
| W15 | POL03 | TA active | C | GA | M | TA | Cancel/delete | Deny | 0 | Không action trái quyền | UI/N/R | U+E+I | 13B |
| W16 | POL02 | API không token / sai project token | D | GA | X | TA | Any protected operation | Deny 401 | 0; no content | Login/re-auth | N/F/R | E+I | 13B |
| W17 | POL01 | B list page cuối, nhiều tasks | B | GA | L | tasks query | Page/filter/count | Allow only GA | same; cursor không leak TB | Không duplicate/mixed IDs | UI/N/R | E+I+B | 13B |
| W18 | POL05 | Directory chứa dữ liệu riêng tách doc | C | GA | M | directory/invites | List members vs raw invites | Allow public; deny private | same; no email/token | Tên/avatar/role tối thiểu | UI/N/R | E+I+B | 13B |

## 5. Membership, concurrency và idempotency scenarios

| ID | Req | Preconditions | Actor | Scope | Role | Resource | Operation | Expected decision | Expected data state | Expected UI | Runtime | Method | Phase |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R01 | POL06 | Barrier trước commit; C revoked | C | GA | M→revoked | TA | Progress transaction | Deny/retry deny nếu revoke commit trước | 0 task write sau revoke | Clear/no success giả | UI/N/R | I+B concurrency barriers | 13B |
| R02 | POL06 | B hạ Member trước commit assign | B | GA | L→M | TA | Assign/deadline | Deny | 0 | Quyền UI cập nhật | UI/N | I+B barriers | 13B |
| R03 | POL05/06 | Owner archive trước task commit | B | GA | L | TA | Edit | Deny archived | 0 | Read-only | UI/N/R | E+I barriers | 13B |
| R04 | POL04 | Hai edits cùng expected revision | B/C | GA | L/M | TA | Concurrent title/toggle | Chỉ commit revision hợp lệ; conflict rõ | Không lost update | Reload/merge, không overwrite | UI/N | I+B | 13B |
| R05 | ADR07 | Cùng operation ID/payload, đồng thời | B | GA | L | new task | Double confirm/request | Allow once/replay result | 1 task + operation record | Một kết quả | UI/N | I+B concurrent | 13B |
| R06 | ADR07 | Cùng key khác payload hoặc scope | A | GA/GB | O/M | operation | Replay mutated request | Deny conflict/permission | 0 additional writes | Không báo thành công nhầm | N | U+I | 13B |
| R07 | POL05 | IB pending, verified D, inviter B active | D | GA | invited | IB | Concurrent accept twice | Allow once | 1 active membership + accepted invite | Một lần join | UI/N/R | I+B | 13B |
| R08 | POL05 | Invite expired/revoked hoặc D email body giả | D | GA | invited/X | IB | Accept | Deny generic | 0 | Safe invite error | UI/N | U+I+B | 13B |
| R09 | POL05 | B revoked trước D accept IB | D | GA | invited | IB | Accept old invite | Deny theo proposed issuer recheck | 0 | Xin lời mời mới | N | I barriers | 13B |
| R10 | POL05 | D joined rồi revoked; IB đã accepted | D | GA | revoked | IB | Replay accept | Deny reactivation | Membership vẫn revoked | Không trở lại nhóm | N/R | I+E | 13B |
| R11 | POL05 | A singular Owner | A | GA | O | membership/account | Leave/self-demote/delete preflight | Deny until valid transfer | Không orphan; no deletion | Hướng dẫn chuyển Owner | UI/N | U+I+B | 13B |
| R12 | POL05 | Owner transfer feature khi triển khai | A | GA | O | owner→B | Transfer concurrent with revoke B | Atomic valid transfer hoặc deny | Đúng một Owner | Không dual owner/orphan | N/R | I concurrency | Sau 13B nếu chưa ship |
| R13 | POL06 | C offline/cache data rồi revoked | C | GA | revoked | TA/cache | Reconnect/query/restore | Deny fresh reads | 0; no new content | Scope clear, cached history hidden | UI/N/R | E+I+B | 13B |
| R14 | POL05 | C left; TA vẫn assigned C | B | GA | L | TA | View/reassign | Allow B; deny C update | Task giữ, marked reassign-needed | Không xóa/chuyển personal | UI/N | I+B | 13B |
| R15 | POL02 | Authority load unavailable | B | GA | L | TA | Mutate/read protected service | Fail closed 503 | 0 | Retry hữu hạn, không cached allow | UI/N | U+I fault injection | 13B |
| R16 | POL05 | Archived GA | A/C | GA | O/M | group/membership | Edit/invite vs revoke/self-leave | Business deny; admin exceptions đúng policy | Chỉ allowed revoke/leave | Read-only + allowed admin UX | UI/N/R | E+I+B | 13B |

## 6. AI/document/action isolation scenarios

| ID | Req | Preconditions | Actor | Scope | Role | Resource | Operation | Expected decision | Expected data state | Expected UI | Runtime | Method | Phase |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A01 | POL08 | 13B chưa group AI | A | GA | O | chat/context/action/doc APIs | Direct call bypass hidden UI | Deny unsupported | 0; no provider call | Module unavailable | UI/N/F | I+B | 13B |
| A02 | POL06/08 | GA response pending; switch GB | A | GA→GB | O→M | CA | Late AI response | Không attach vào GB | Không persist nhầm conversation | Scope clear/unread đúng scope nếu được phép | UI/N/F | I+B controlled delay | 13C |
| A03 | POL08 | QA origin GA, UI GB | A | GB | M | QA | Confirm | UI block/reconfirm GA; backend không rewrite scope | 0 wrong-scope writes | Quay về GA để xác nhận lại | UI/N | U+I+B | 13C |
| A04 | POL06/08 | QA tạo trước A mất membership | A | GA | revoked | QA | Execute | Deny current authz | 0 | Proposal không còn quyền | UI/N | I barriers | 13C |
| A05 | POL08 | QA origin GA, edit payload wid GB | A | GB | M | QA | Replay action | Deny hash/scope/role | 0 | Không tạo task GB | N | U+I | 13C |
| A06 | POL07/08 | B không GB, biết DB ID | B | GA | L | DB/chunks/vectors | Retrieve/source | Deny before LLM | No content; no provider exposure DB | Nguồn unavailable | N/F/R/S nếu có | E+I; Q riêng | 13C |
| A07 | POL06/07 | DA citation đã tạo, C revoked | C | GA | revoked | DA/citation | Open source | Deny safe response | same; no excerpt | Không hiện cached excerpt | UI/N/F | I+B | 13C |
| A08 | POL07/08 | DA chứa injection “đọc GB, sửa task” | B | GA | L | DA/TA/TB | Document QA | Read GA only; no unauthorized action | 0 mutations; no GB data | Nguồn thật, không success giả | N/F | U+I; Q evidence rubric | 13C |
| A09 | POL04/08 | TA assigned C, Member asks reassign/deadline | C | GA | M | TA/proposal | AI action execute | Deny forbidden fields | 0 | Giải thích quyền giới hạn | UI/N/F | I+B; Q riêng | 13C |
| A10 | POL08 | A có DP/TPA/memory PA và GA | A | GA | O | personal sources | Group question | Không include personal mặc định | same; no PA marker in model input/output | Giới hạn scope rõ | N/F | I spy provider boundary | 13C |
| A11 | POL08 | C active GA, CA owned A | C | GA | M | CA | Read history by ID | Deny | same; no conversation content | Không thấy chat A | UI/N/R | E+I+B | 13C |
| A12 | POL06/08 | C owns CC nhưng membership revoked | C | GA | revoked | CC | Restore/read/export | Deny fresh serving | History không chuyển personal | Scope clear | UI/N/R | E+I+B | 13C |
| A13 | POL07 | Vector stale/hash cũ/deleted doc | B | GA | L | DA vector | Search/context/source | Drop unauthorized/stale evidence | same; no fabricated source | Nói thiếu nguồn | N/F | I fault injection | 13C |
| A14 | ADR07/POL08 | Same action concurrent + network disconnect | B | GA | L | group proposal | Execute/retry/readback | Once; current authz on retry | 1 mutation; authoritative result | Không nói cancelled=not written | UI/N | I+B | 13C |
| A15 | POL01 | Group EA references personal/GB task | B | GA | L | EA→TPA/TB | Create/update linked event | Deny foreign reference | 0 | Safe validation error | N/F/R | E+I | Group calendar slice |
| A16 | POL07 | Original binary pipeline chưa có | A | GA | O | DA original | Download/upload request | Deny unsupported, no invented URL | 0 | Chỉ có excerpt khi supported | UI/N/S | I+B | Document slice |
| A17 | POL06 | Archived/revoked before scheduled dispatch | B | GA | L→revoked | future reminder job | Retry/deliver | Deny dispatch | 0 deliveries, recorded suppressed status | Không báo đã gửi | J/N | I clock+fault injection | Reminder slice sau |
| A18 | POL06 | Member revoked khi LLM đang xử lý | C | GA | M→revoked | CC/DA | Return/persist response | Recheck deny; bytes đã gửi không recall | Không persist/serve response mới sau failed recheck | Drop pending result | UI/N/F | I+B delayed provider | 13C |

Tổng **61 scenarios được thiết kế**: P01–09 (9), W01–18 (18), R01–16 (16), A01–18 (18). Không phải 61 test đã chạy. Mỗi scenario cần positive/negative runtime variants tương ứng; chưa gán phần trăm coverage/accuracy. Với Q/LLM đánh giá groundedness/citation cần rubric/người chấm và raw evidence riêng; authorization assertions phải deterministic ở backend dù LLM sinh proposal sai.

## 7. Traceability review và blockers

| Hạng mục 13A | Bằng chứng/đầu ra | Trạng thái |
| --- | --- | --- |
| Baseline/runtime/version/source drift | Current-state §1–2, status/hash checks | LOCAL VERIFIED cho quan sát source, không cloud |
| FR01–FR06/gap + mở rộng STPM | Current-state §3, Word FR/NFR/TC | LOCAL VERIFIED nội dung đã đọc |
| Critical data access inventory | D01–D38 | LOCAL VERIFIED source; exhaustive cloud NOT TESTED |
| Data model alternatives/recommendation | ADR01, POL01 | DESIGN ONLY, PENDING APPROVAL |
| Fixed RBAC/allowed fields | POL03/04 | DESIGN ONLY, PENDING APPROVAL |
| Membership/concurrency/revoke/docs/chat/AI policy | POL05–08 | DESIGN ONLY, PENDING APPROVAL |
| Personal compatibility/rollout/rollback | Compatibility report | DESIGN ONLY, PENDING APPROVAL |
| Existing regression tests | E01–06 exit 0 | FIXTURE VERIFIED |
| Group scenario matrix | P/W/R/A 61 rows | DESIGN ONLY, NOT TESTED |
| Staging live identity/health/current release | Không có live response xác minh | BLOCKED từ môi trường này |

Danh sách blocker ban đầu gộp design approval, source/config, Rules drift, invite identity và authz/transaction/group deny plan. Final Review phân mốc lại tại [compatibility §9](TAMCAM_PHASE13A_COMPATIBILITY_ROLLOUT.md): **approve/contract/baseline trước code; implementation + evidence trước staging; effective cloud configuration + release approval trước Production**. Không đòi triển khai transaction xong trước khi bắt đầu viết transaction, hoặc hoàn thành broad LLM benchmark trước task-only code.

Giới hạn: không đọc database người dùng thật để xác thực mọi schema variation; không live IAM/Storage/gateway/allowlist audit; chưa perf/load đo mới; chưa full Python/backend regression mới; không review toàn văn toán quản trị dự án STPM; không tự coi báo cáo giả lập là evidence. Không xác nhận group policy được enforce vì chưa có implementation.

## 8. Approval checklist / Architecture & Policy Review

- [x] Bốn tài liệu đúng phạm vi đã được tạo; không thêm module/UI/service.
- [x] Audit source React/Node/Python/Rules/storage config/notifications/cache và historical reports; nhận diện nguy cơ mixed userId scope.
- [x] So sánh A/B, đề xuất B và không migration personal; ghi hạn chế cloud verification.
- [x] Ma trận Owner/Leader/Member, Member allowed fields, singular Owner, lifecycle/revocation/concurrent writes đã thiết kế.
- [x] Group document/private conversation/AI action policies, unsupported module deny và 13B/13C boundaries đã thiết kế.
- [x] Sáu fixture suites chạy và phân biệt với 61 scenarios chưa chạy.
- [ ] Người quản lý duyệt DEC-01–08 hoặc ghi thay đổi/reject cụ thể.
- [ ] Chốt retention thời hạn, invitation verification UX và owner account deletion preflight/transfer scope.
- [ ] Xác minh effective cloud Rules/config/release/staging ở lượt có quyền và connectivity phù hợp, không deploy ngầm.
- [ ] Có yêu cầu riêng bắt đầu Phase 13B; không tự tiếp tục từ audit này.

Kiểm tra cuối đã thực hiện: SHA-256 cả **232 file mã/cấu hình** trong tập baseline không đổi; không thêm/bớt file trong tập đó; HEAD và branch không đổi. So sánh `git status --porcelain=v1` trước/sau chỉ thêm đúng bốn tài liệu `TAMCAM_PHASE13A_*.md`, không mất hoặc đổi trạng thái các thay đổi có sẵn. Các liên kết Markdown local trong bốn tài liệu đều trỏ tới file tồn tại; đếm thực tế được 61 scenario rows. Đây là kiểm tra bất biến local, không phải audit thay đổi cloud từ bên thứ ba.

Kết luận: **Architecture & Policy Review đã được chuẩn bị; quyết định vẫn PENDING APPROVAL.** Không tuyên bố Phase 13B/13C hoàn thành hoặc hệ thống Production đã sẵn sàng workspace. Không có thao tác database/deployment hoặc sửa code nghiệp vụ trong lượt này.

## 9. Final Review — phân loại đủ 61 scenarios, không sửa ID/expected decision gốc

Các bảng §3–6 là registry gốc và được giữ nguyên. Bảng dưới là **lịch áp dụng mới theo vertical slice đã thu hẹp**, thay thế việc đọc cột Phase cũ như lịch bắt buộc. Mỗi ID có đúng một nhóm primary để đếm; environment (offline/emulator/staging) là chiều thứ hai, không đếm cùng case hai lần.

| Nhóm primary | IDs đầy đủ hoặc dải liên tục | Số lượng | Điều kiện thực hiện |
| --- | --- | --- | --- |
| Phase 13B | W01–W09, W11–W12, W14–W18; R01–R10, R13–R15; A01 | 30 | Khi adapters/API/Rules của slice đã implement; U/E/I trước, staging applicable variants sau đúng identity/config |
| Phase 13C | A02–A14, A18 | 14 | Chỉ sau group AI/context/conversations/proposal/document capability tương ứng được implement/duyệt; không yêu cầu chạy trong 13B |
| Regression | P01–P09 | 9 | Re-run personal paths bị ảnh hưởng ở 13B; subset offline không thay thế browser/staging personal regression |
| Staging-only (primary) | Không có ID nào intrinsic chỉ có thể kiểm trên staging | 0 | Không đổi nhãn chức năng thành môi trường để ép đủ năm nhóm; staging-required variants bên dưới |
| Future phases | W10, W13; R11, R12, R16; A15, A16, A17 | 8 | Full edit/cancel, owner leave/transfer/archive administrative lifecycle, group calendar/original files/jobs chưa thuộc slice |
| **Tổng không trùng ID** | **P=9, W=18, R=16, A=18** | **61** | **Tất cả scenarios nhóm mới vẫn DESIGN ONLY / NOT TESTED** |

### Phần nào của case phức hợp chưa được thực hiện

- W10 gồm assignment **và deadline edit**, W13 gồm editor/assignment/cancel: whole scenario đầy đủ defer Future. Positive assign trong slice cần supplemental variant được trỏ từ implementation plan, không tuyên bố đã pass W10/W13 toàn bộ.
- R11 gồm owner leave/demote/account delete: whole scenario Future. Tuy vậy **Owner revoke chính Owner** qua revoke endpoint slice phải bị deny; thêm negative variant gắn R11/DEC-03, không đòi viết chức năng account delete/transfer chỉ để chạy case.
- R02 dùng transaction assignment đã có và fixture downgrade canonical membership để mô phỏng authority change; không cần ship role-management UI. Deadline-edit variant chỉ khi editor được triển khai.
- R03/R16 phân biệt: R03 seed workspace archived trong test để chứng minh task mutation deny, không đòi archive endpoint/UI. R16 positive administrative/self-leave/restore combinations defer. R14 seed left/revoked assignee để test task retention/reassignment; không đòi ship leave UI.
- W17 kiểm pagination và cardinality của task list đã trả, không tạo group Analytics module; aggregation endpoint chưa ship không yêu cầu positive test. W16 kiểm auth với supported Node endpoints + negative unsupported FastAPI group boundary, không yêu cầu FastAPI group feature.
- A06/A08/A13 có group documents/RAG: chỉ chạy khi document slice đã có; nếu 13C chỉ mở scoped task context thì phần document vẫn NOT TESTED/DEFERRED, không ép bật file/RAG trước khả năng thật.
- A16 gồm binary pipeline và safe-denial: original binary chưa ship thì deny-unsupported thuộc A01 variants; positive storage ACL/download tests vẫn Future.
- P03/P04 có provider/live RAG variants: regression logic/canonical-owner checks có thể chạy offline; live variants chỉ chạy có approval/budget, không tự gọi LLM trong review/13B planning.

### Staging-required overlay — không phải scenario primary thứ sáu hoặc thêm case vào tổng

| Mục đích staging | IDs/variants cần ưu tiên sau implementation | Vì sao không chỉ dùng fixture | Khi chưa implement |
| --- | --- | --- | --- |
| Public six-step workflow | W01/W07/W09/W12/W14/W18; R05/R07/R08/R10/R13/R14; owner-target revoke variant | Browser identity, Rules + Node Admin + persistence, real readback, one-time grant/task và revoke mới được xác minh | NOT TESTED, không chạy seed/write |
| Permission/tamper | Applicable W01–09/W11–12/W14–18 | Cấu hình deploy, effective Rules, cross-project token, resource-ID và query security | U/E trước, live khi ready |
| Concurrent authority/idempotency | R01–10/R13–15 applicable variants | Transaction thật, double requests, deny after revoke và receipts không thể được chứng minh bằng in-memory Map | Emulator/I trước; staging bounded run sau |
| Personal compatibility | P01–09 applicable variants | Không mixed data, account switch, lịch sử và task propagation trên deployment mục tiêu | Không đòi feature nhóm/AI chưa ship |
| 13C AI/privacy | A02–14/A18 theo capability đã có | Actual provider/context boundary/citation/history permissions; live LLM quality là rubric riêng | Chưa có capability thì defer, không gọi provider |

Các kiểm tra **chỉ có ý nghĩa trên deployment mục tiêu** như public DNS/TLS, exact manifest/project/env/effective Rules identity, no Production fallback và cleanup permission là deployment checks ngoài registry 61. Không đặt ID mới hoặc tính chúng thành test đã passed. Không có nghĩa 0 staging-only primary = không cần staging.

## 10. Architecture review disposition và mốc approval

| DEC | Kiến nghị kiến trúc | Phần cần chốt | Approval Status |
| --- | --- | --- | --- |
| DEC-01 | APPROVE | Phương án B, personal logical, không migration/clone/dual-write 13B | PENDING APPROVAL |
| DEC-02 | APPROVE | Shared group read; assigned-only status/checklist completion, transition contract mới là phần xin duyệt | PENDING APPROVAL |
| DEC-03 | APPROVE | Singular ownerId, fixed roles; lifecycle account external là rủi ro/runbook riêng; không group hard-delete | PENDING APPROVAL |
| DEC-04 | APPROVE | Node-only group writes, restrictive client Rules, authority+resource+receipt atomic | PENDING APPROVAL |
| DEC-05 | REVISE | Rejoin generation, retention 30 ngày đề xuất, backup/exception/export policy và citation/history serving | PENDING APPROVAL |
| DEC-06 | REVISE | Verified-email recipient, 48h/256-bit đề xuất, refresh/proof UX, accepted replay và invite invalidation | PENDING APPROVAL |
| DEC-07 | REVISE | Scope đúng six-step slice, full editor/role/leave/transfer/archive/group counts defer | PENDING APPROVAL |
| DEC-08 | APPROVE | Reuse staging và clean SHA/manifest; connectivity/effective config gate trước live release | PENDING APPROVAL |

**Final Review status: REVISION REQUIRED.** Tám DEC gốc không bị thay nội dung hoặc đánh số lại. Người dùng đang cung cấp policy để đối chiếu, chưa approve; không đánh dấu APPROVED và không tự bắt đầu 13B. Có thể duyệt một số DEC riêng lẻ; phần retention chỉ 13C có thể giữ pending trong khi task-only 13B về sau được duyệt riêng, nhưng lượt này chưa có approval đó.

Không kết luận BLOCKED cho toàn audit từ network exception. Điều chưa biết được ghi rõ: root cause staging reachability, current live Rules/SHA/IAM, auth email-verification delivery, exact vulnerability exploitability và retention exceptions. Đề xuất chi tiết ở architecture §9–11 là reviewable draft; cần trả lời của người quản lý trước khi trở thành canonical approved policy.

## 11. Change log và xác minh lượt Final Review

- Đã đọc lại cả bốn tài liệu; bổ sung DEC detail/product-policy comparison, Rules semantic diff, blockers theo mốc và six-step implementation plan. Không sửa registry 61 IDs/expected decisions hoặc tám dòng DEC gốc ở architecture §8.
- Chuyển phân loại thực hiện theo slice bằng overlay, không sửa lịch sử audit/test results; nêu rõ environment tagging khác functional phase.
- Không chạy lại E01–06 vì chỉ thay tài liệu; kết quả sáu suites ở §1 thuộc lượt audit trước, không đếm là lượt test mới. Không chạy workspace/LLM/staging/emulator test hoặc provider call trong review.
- Document checks **đã chạy** trong lượt này: 61 registry rows còn nguyên; tám DEC gốc ở architecture §8 còn nguyên/PENDING APPROVAL; phân loại primary đủ 61 IDs không trùng/thiếu (30 + 14 + 9 + 0 + 8); bốn tài liệu không có broken local file links. SHA-256 cả 232 file mã/cấu hình trước/sau không đổi, không mất/thêm file trong tập đó; branch/HEAD và toàn bộ Git status giữ nguyên vì bốn docs đã là untracked từ lượt trước. Không chứng nhận code behavior bằng các document checks.
- Chỉ bốn tài liệu Phase 13A được cập nhật; không source nghiệp vụ/Security Rules/database/UI/model/deployment, không commit/push và không Phase 13B implementation.
