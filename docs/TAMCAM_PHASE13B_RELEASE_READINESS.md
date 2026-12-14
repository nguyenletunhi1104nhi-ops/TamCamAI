# Phase 13B — Release readiness

08/12/2026. Scope decisions APPROVED theo [ledger](TAMCAM_PHASE13A_ARCHITECTURE_POLICY.md); approval đó không bao gồm auto deploy hoặc 13C. [Implementation](TAMCAM_PHASE13B_IMPLEMENTATION.md), [security](TAMCAM_PHASE13B_SECURITY.md), [tests/evidence](TAMCAM_PHASE13B_TEST_REPORT.md).

## Trạng thái tách biệt

| Capability | Implementation | Verification | Deployment |
| --- | --- | --- | --- |
| Seven-step workspace/task slice | IMPLEMENTED local code | EMULATOR VERIFIED + LOCAL VERIFIED, fixture identity/listeners limitations | NOT DEPLOYED |
| Canonical role/fields/revision/receipts | IMPLEMENTED | Real emulator transaction/Rules tests | NOT DEPLOYED |
| Invitation current Firebase Auth lookup/verification UX | IMPLEMENTED code | FIXTURE VERIFIED identity/delivery; actual cloud NOT TESTED | NOT DEPLOYED |
| Workspace UI/scope isolation | IMPLEMENTED | Local browser flow + nine widths; true SDK subscription/offline delivery NOT TESTED browser | NOT DEPLOYED |
| Personal compatibility | Existing behavior preserved in code | Six regression fixtures + welcome + 83 backend tests; broad live personal E2E NOT TESTED | Existing Production unchanged |
| Group AI/RAG/actions | NOT IMPLEMENTED intentionally; deny boundary implemented | Negative Node/FastAPI tests | No group enablement |
| Full editor/role/leave/archive/transfer/calendar/docs/analytics/reminders | NOT IMPLEMENTED/deferred | Relevant unsupported/archived/owner-target negative guards only | NOT DEPLOYED |

Overall: **PARTIALLY IMPLEMENTED / NOT READY FOR CLOUD RELEASE**. Không gọi toàn Phase13B Completed hoặc tự chuyển 13C. Không có API/service/project/key/IAM/dependency/model nào được provision/change trên cloud trong đợt này. Local Rules được bổ sung code và emulator test, không deployed.

## Gates trước staging

1. Chọn clean source baseline/branch/artifact có provenance; worktree `main` hiện chứa nhiều phase cũ chưa commit, không promote cả dirty tree. Không reset/stage những sửa có sẵn. Chỉ chuyển reviewed diff với explicit source manifest ở lượt release được yêu cầu.
2. Cấu hình frontend/backend staging đúng Firebase project `tamcam-ai-staging-20261206`, Node/FastAPI URLs staging; reject fallback Production. Feature flags `WORKSPACES_ENABLED=true` backend và `VITE_WORKSPACES_ENABLED=true` frontend chỉ bật sau authz/Rules/config gates. Diagnostic dist local không đủ điều kiện promote.
3. Kiểm current Firebase Admin Auth getUser(uid) bằng least-privilege IAM, verified-email send/refresh/current-account matching, auth disabled/deleted boundaries. Không tự cấp admin toàn quyền; account lookup unavailable phải 503. Test identities trong run hiện tại không chứng minh IAM thật.
4. Read-only lấy effective staging Rules/index, review group-only delta, bảo toàn personal behavior. Local Rules và Production snapshot drift như 13A; không bulk-overwrite Production. Chưa sửa Storage Rules hoặc original-file pipeline.
5. Chạy public group slice bằng tài khoản/data tổng hợp riêng, real Auth/SDK listeners, live membership revoke, multi-tab/account switch, transaction contention, revision/idempotency/readback và personal regressions relevant. Cleanup marker-owned records, no real-user data. Không dùng Production thay staging.
6. Dependency/runtime security findings triage cho changed paths, index/cost limits, rate-limit abuse, recipient/token/referrer redaction, owner lost-account recovery/runbook, rollback drill. Không lấy các số performance/accuracy giả lập STPM làm kết quả.

Staging roots đã trả 200 ở read-only check, nhưng các gates authenticated slice chưa đạt. Không cần tạo environment/dịch vụ mới. Không deploy ngầm vì root reachable.

## Rollback dự kiến

Backend flag false dừng group APIs; frontend flag false bỏ entry/route capability. Personal schema/records không đổi và group không có personal mirror nên không migrate/undo personal. Giữ group records/receipts và audit writes đã commit; không báo abort frontend nghĩa chưa ghi.

Client Rules read không bị tắt bởi Node flag: nếu cần thu hồi group reads, xử lý canonical membership/Rules theo reviewed rollback plan riêng, không wildcard nới quyền. Stop listeners/clear in-memory scope khi quyền mất; không hứa recall bytes đã đọc. Roll back compatible backend/frontend/Rules theo manifest được duyệt, không deploy toàn snapshot cũ. Không xóa group records để “rollback”, không restore snapshot đè edits hợp lệ.

## Điều kiện bắt đầu 13C

Yêu cầu riêng từ người dùng; real group authority/transactions/scope của 13B qua staging gates; quyết định history/retention được duyệt nhưng còn phải implement purge/backup policy đúng capability; canonical scoped context/document/vector/source/proposal validation; current permissions tại action execution và idempotency kế thừa service domain; no personal-group cross-sharing hoặc shared chat mặc định. Không đổi model, không tự mở group AI vì workspace menu đã có.

## Cách tái kiểm thử local an toàn

Runner yêu cầu explicit loopback FIRESTORE_EMULATOR_HOST, project hardcoded demo, không đọc provider keys. Dùng emulator JAR đã có trong artifacts/toolchain.local, không cài dependency mới. Chạy:

```powershell
$env:FIRESTORE_EMULATOR_HOST = '127.0.0.1:8093'
node scripts/workspace-emulator-test.mjs
node scripts/workspace-browser-test.mjs
```

Emulator phải đang chạy tại loopback đó. Không set host trống hoặc cloud domain. Test browser dùng Chrome headless có sẵn; signer/directory/listeners fixture, không cloud Auth credentials. Không chạy release/provision/cleanup scripts cũ tùy tiện khi `.firebaserc` mặc định Production. Không tự bật flags trong .env Production; đợt này không sửa .env nào.
