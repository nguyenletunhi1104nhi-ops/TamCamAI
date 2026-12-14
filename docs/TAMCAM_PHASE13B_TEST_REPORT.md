# Phase 13B — Kiểm thử thực tế và giới hạn bằng chứng

08/12/2026, Asia/Ho_Chi_Minh. Không có test dùng dữ liệu người dùng thật, không provider call hoặc cloud write. Group tests dùng projects **demo-tamcam-phase13b** và **demo-tamcam-phase13b-browser** trên `127.0.0.1:8093`; guards từ chối runner nếu FIRESTORE_EMULATOR_HOST không là loopback. Cleanup chỉ xóa dedicated demo project, không quét Production.

## Kết quả thực sự chạy

| Suite/lệnh | Kết quả | Loại và giới hạn |
| --- | --- | --- |
| `node scripts/workspace-emulator-test.mjs` với FIRESTORE_EMULATOR_HOST | **19 nhóm đạt**, exit 0 | Real Firestore Emulator/transactions + real client Rules; user identities/current Auth lookup là fixture, không cloud IAM |
| `node scripts/workspace-browser-test.mjs` cùng emulator host | **5 nhóm đạt**, exit 0, 9 viewport widths | Chrome headless thật, actual React/Node router/token verifier/DB; ký RSA/certificate authority/Auth directory/client listeners là fixture |
| Sáu fixture Phase13A: ai-action-server-runtime, ai-calendar-server-runtime, rag-source-security, ai-chat-business, memory-context, task-dashboard-sync (VM flag) | Đạt, tất cả exit 0 | Regression fixtures, không phải live personal E2E; action server 14/14, business JS/Python parity 30 cases |
| `node scripts/welcome-session-test.mjs` | Đạt | Safe return/session/account isolation fixture; không login provider thật |
| FastAPI `.venv/Scripts/python.exe -X utf8 -m unittest discover -s tests -v` | **83 tests đạt**, 0.925s được unittest ghi | Tất cả provider keys empty; includes RSA test token verification và new unsupported-group dependency tests; không đo LLM latency |
| FastAPI auth-only suite | 6 tests đạt | New test có nhiều route/body/query/header subcases; không tự cộng thành 61 policy scenarios |
| Targeted ESLint trên new JS/JSX/scripts và minimal UI wiring | Đạt | Node index current và baseline release đều 0 diagnostics; không tuyên bố toàn dirty repository lint sạch |
| Pure invitation-entry privacy guard | Đạt | Invitation path sensitive, dashboard/undefined không sensitive; không đo Analytics delivery trên cloud |
| `VITE_WORKSPACES_ENABLED=true npm run build` | Đạt, Vite 8.1.3 | Diagnostic local build, không artifact đã cấu hình/staging verified để promote |

Reports cuối: `artifacts/phase13b.local/emulator-1796723139719/report.json`, `browser-1796722986926/report.json` và `mobile.png` trong browser directory; `build-final.log` ghi diagnostic build sau privacy guard. Artifacts ignored khỏi Git, reports không có invitation tokens/provider secrets. Screenshot là fixture UI, không dữ liệu người dùng thật. Hai suite emulator/browser dọn project demo sau run.

## Những gì tests mới kiểm tra

- Atomic workspace create + Owner membership + discovery/receipt; concurrent retry không tạo hai workspace.
- A Owner GA/Member GB, B Leader GA, C Owner GB/Member GA, D outsider rồi được mời; role theo workspace, không global role.
- Current issuer downgrade/revoke; wrong/unverified/disabled recipient; expiry ở đúng boundary 48h; double accept với operation IDs khác nhau vẫn một generation; accepted/pending links sau revoke không regrant.
- Group createTask once, invalid assignee/dates, cross-workspace operation replay/payload change; không group record trong personal tasks.
- Member nested/unknown/derived field tamper, status cancelled request, not-assigned update; checklist toggle/status lifecycle, real server completedAt, reopen/null, no-op không tăng task revision.
- Concurrent same revision một success/một conflict; progress vs revoke, assign vs role downgrade, create vs archive so commit timestamps và current authority; future writes sau authority change deny.
- Real Rules: active scoped query/read allow; unauth/foreign/unknown role deny; Owner direct write deny; membership escalation, secret/invite access và unscoped collection-group query deny; personal record vẫn owner-readable.
- 51 records phân trang 50+1, không missing/duplicate/foreign IDs. Fault injection authority read abort không ghi và không cache permission.
- UI seven-step workflow qua actual router/verifier với signed synthetic tokens; no member create-task UI; late old-group request không ghi đè group mới; revoke rồi reload clear view, task vẫn giữ.
- Responsive 320/375/390/430/768/1024/1280/1440/1920: document scrollWidth không vượt viewport trong run; không chứng nhận mọi nội dung/keyboard/OS/device.
- Python middleware bắt raw group scopes trước Pydantic bỏ field lạ; authenticated group request 501, missing auth 401, no chat handler/provider call. Node context middleware chặn trước handler; text người dùng không bị parse như scope instruction.

## Traceability 61 scenarios

Registry/expected decisions không đổi: [13A verification §9](TAMCAM_PHASE13A_VERIFICATION_REPORT.md). Không đánh dấu toàn bộ 61 Passed chỉ vì 19 nhóm integration đạt.

| Primary classification | IDs | Kết quả/phạm vi |
| --- | --- | --- |
| 13B (30) | W01–09, W11–12, W14–18; R01–10, R13–15; A01 | Các assertions/variants nêu trên đã chạy. R13 offline-cache/true listener delivery vẫn chưa chứng minh trên browser/cloud; R09 fixture canonical role mutation, không role-management UI |
| Regression (9) | P01–09 | Core business/source/action/auth fixtures và personal record isolation có evidence; không phải đủ live browser cho mọi personal screen/provider |
| 13C (14) | A02–14, A18 | NOT TESTED vì chưa Group AI implementation |
| Staging-only primary (0) | Environment là chiều khác | Staging variants của applicable 13B/regression chưa chạy trên cloud |
| Future (8) | W10/W13, R11/R12/R16, A15/A16/A17 | Không positive editor/transfer/archive/binary/jobs tests; chỉ owner-target deny/archived fixture guards relevant slice được thử |

Role downgrade/archive races được tạo bằng canonical test fixtures/Admin emulator mutations, không giả đã có production-facing endpoints cho các operations deferred. Auth lookup fixture không chứng minh Firebase Auth getUser IAM/delivery. Browser client onSnapshot là fixture no-op: API loading/abort/scope rendering được thử, **realtime subscription revocation và offline behavior thật chưa được browser E2E xác minh**; fresh Rules read deny sau revoke đã thử ở emulator.

## Failed attempts giữ lại, không sửa raw report

- Emulator lần đầu trong restricted sandbox không tạo loopback selector (`Permission denied: connect`); retry cùng emulator ở execution context cho phép loopback thành công. Không nới Rules để khắc phục lỗi môi trường.
- Python TestClient bị treo trong restricted environment; lượt đó bị dừng, không tính đạt. Auth/full offline suite trong context cho phép loopback đạt, keys được truyền empty.
- Browser runner ban đầu import Express từ root thiếu package; sửa dùng server dependency sẵn có, không install thêm.
- Browser runs `1796722377104`, `1796722475911` failed ở accessible select label; bổ sung aria-label đúng control, không sửa outcome nghiệp vụ.
- Browser `1796722550558` failed vì harness `.check()` giả định optimistic state. Control chờ backend confirmation: đổi harness click + assert eventual checked + DB readback, giữ nguyên expected completed=true. Raw failure vẫn giữ.
- Node MetadataLookupWarning, React test renderer/VM deprecation, google.generativeai/Pydantic/TestClient warnings có trong output; không đổi model/dependencies để che warning.

## Staging read-only probes

GET root không auth/provider/data-write: web và Node **200**; FastAPI lượt timeout 20s (`TaskCanceledException`), retry có giới hạn 45s trả **200**. Cả ba URL accessible trong lượt kiểm tra ngoài restricted sandbox. Không kết luận chắc root cause lần trước; thành công lần này không chứng minh uptime/SHA/env/IAM/RBAC/LLM readiness.

Không deploy bản 13B, không authenticated cloud group tests, không kiểm effective live Rules/credentials/user-read IAM, không gửi verification email thật. **STAGING VERIFIED chưa đạt** cho feature này; deployment NOT DEPLOYED.

## Kiểm tra thay đổi cuối

Đối chiếu SHA-256 với baseline trước 13B: 13 file mã/cấu hình cũ được sửa đúng phần wiring/test/Rules/package đã liệt kê; 8 source files mới, không xóa source file nào. Package lockfiles, indexes, firebase.json và .firebaserc giữ nguyên fingerprint. Các thay đổi Git có sẵn không bị mất trạng thái; branch/HEAD không đổi, không commit/push. Ngoài tập source có hai test runners, bốn docs 13B, approval ledger và hai env **example** flags; không sửa credential/.env thực tế. Bốn docs không broken local file links; git diff --check trên tracked files liên quan đạt. Emulator đã dừng sau khi runners cleanup xong.
