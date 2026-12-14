# TamCamAI — Báo cáo ổn định hệ thống

Bắt đầu ngày 14/12/2026; kiểm chứng khóa nguồn ngày 15/12/2026 (Asia/Ho_Chi_Minh). Phạm vi: mã nguồn và kiểm thử local; không phát hành tự động.

## Tình hình hiện tại, nói ngắn gọn

Bản local đã được vá dependency, bảo vệ xử lý tài liệu, sửa xóa cache, bổ sung phục hồi AI Action và phân trang lịch sử Chat. Giữ giao diện hồng và cấu hình GPT-4o. **Các sửa đổi này chưa có trên web đang chạy.**

Chưa thể công bố sẵn sàng Production: còn thiếu xác minh cloud Rules/index/IAM/config, thử nghiệm Staging có đăng nhập và đánh giá AI bằng phản hồi thật. Lượt khóa nguồn cuối đã đạt đủ 15/15 nhóm kiểm chứng, mã kiểm chứng trước/sau khớp nhau. Các lỗi kiểm thử trung gian được giữ và đã xử lý; không thay authorization hoặc bỏ assertion để làm đẹp kết quả.

## Trước và sau

| Hạng mục | Trước | Sau local |
|---|---|---|
| Bảo toàn thay đổi | Nhiều thay đổi chưa commit | Snapshot 434 tệp kiểm SHA256; đối chiếu từng đường dẫn gốc; không reset/commit/push |
| Dependency Node | Root 38, backend 6 package bị advisory | npm audit root/backend đều 0 advisory sau vá có chọn lọc; chưa là image cloud scan |
| Dependency Python | Chưa scan advisory | Kiểm 49 package local: 6 package có advisory trước, 0 sau vá; pip check và 83 unit tests đạt |
| Upload/parser | Upload 10 MB, parser chung tiến trình API | MIME/magic/ZIP/row/cell/page limits, parser child timeout/heap/queue và admission trước buffer |
| Xóa dữ liệu local | Settings bỏ sót key theo UID | Xóa đúng 4 key của account hiện tại; không xóa account khác/cloud; Chrome reload và đổi UID đạt |
| Đổi tài khoản | Có thể giữ dữ liệu cũ ở first layout commit và private page state | Hook gắn dữ liệu với UID, chặn callback/setter cũ; ProtectedRoute remount khi UID đổi, cùng UID giữ trang; có test trước lỗi/sau đạt |
| Tin nhắn đã xóa | Có vault vô thời hạn nhưng notice thiếu rõ | Notice và xác nhận nói đúng thời hạn; Owner/member vẫn bị chặn đọc vault; runbook vận hành còn chờ người phụ trách |
| AI Action bị ngắt | Có thể kẹt executing sau commit | Mutation + receipt cùng transaction, lease/fencing, retry đối soát readback; tiến trình chết thật ở 6 loại mutation không tạo trùng |
| Context/history | Có đường đọc toàn dữ liệu trước chọn context; history tải toàn bộ | Backend cursor + hard budgets không trả tổng thiếu; Chat tải 30 hội thoại/trang, giữ legacy và khôi phục active ngoài trang đầu |
| Onboarding/lint | Harness lỗi trước assertions; lint quét generated files | Harness chạy đủ assertions; root lint/build đạt; không tắt lỗi thật để làm xanh |
| File lớn | Chat/app/extractTasks/index còn tập trung nhiều việc | Đã tách seam nhỏ có parity/regression; chưa tuyên bố xử lý hết technical debt |

## Kiểm thử đã thực hiện

Các loại bằng chứng được tách rõ; không lấy test fixture làm chất lượng LLM hoặc nghiệm thu cloud.

| Loại kiểm tra | Kết quả có bằng chứng mới | Giới hạn |
|---|---|---|
| Hồi quy local | 27/27 suite trong lượt khóa cuối | Unit/component/fixture và parser thật theo từng suite, không gọi provider |
| FastAPI | 83 unit tests OK sau vá Python và refactor | Có mock transport/provider; không phải 83 câu hỏi GPT-4o thật |
| Parser | Parity 9 định dạng; 5 nhóm giới hạn/crash/heap/timeout/cancel | V8 heap không phải RSS/OS sandbox tuyệt đối |
| Upload HTTP | 4 nhóm Express/Multer thật; actual server bootstrap auth/type/scan/DOCX đạt | Certificate authority và danh tính tổng hợp; không token Google thật |
| Personal Rules | 33 assertions qua current local Rules | Không phải deployed cloud Rules |
| Workspace | 20 integration groups đạt trong lượt khóa cuối | Dùng commit metadata cho concurrency; không gán PASS toàn scenario |
| Group Chat | 17 integration groups và 14 browser groups đạt | Emulator + tài khoản tổng hợp; không nghiệm thu rollout cloud |
| AI Action recovery | 9 nhóm, gồm process death cả 6 mutations | Legacy không receipt không tự replay; lịch khác operation key chưa được chứng nhận chống conflict đồng thời |
| Bounded context | 4 nhóm qua Firestore thật: legacy, cursor, overflow, summary và isolation | Chưa chứng minh giảm latency hoặc tổng chi phí |
| Conversation history | 4 nhóm Firebase web SDK + local Rules và Chrome load-more/restore | Không migration schema; một document vẫn chứa toàn messages |
| Chrome UI | Chat/source/action/cache/calendar suites có lượt mới đạt | Fixture transports/synthetic data; mô phỏng keyboard không thay test điện thoại thật |
| Build/lint | Đạt trong lượt khóa cuối | Build envDir:false, chưa là artifact cloud đã cấu hình |

Lượt chốt: artifacts/stabilization/2026-12-14/final-verification-1797267551580/report.json — **15/15 top-level checks đạt**, bao gồm 27/27 hồi quy local, 83 FastAPI tests và 8 suite emulator/browser tích hợp. Code digest trước/sau cùng là 8e6f5b500c7cba8fda5b94809d220ce683976e071b720e7329a7f32bc457dc99. Các con số ở những tầng này có phần lồng nhau, không cộng chúng thành tổng số test hoặc tỷ lệ chất lượng AI.

Raw failures trước đó được giữ. [Ghi chú concurrency/harness](TAMCAM_STABILIZATION_CONCURRENCY_VERIFICATION.md) giải thích oracle timestamp và cache Vite riêng; [kiểm tra tách account](TAMCAM_STABILIZATION_ACCOUNT_ISOLATION.md) có test lỗi trước sửa và đạt sau sửa. Lượt đủ check nhưng hash đổi trong lúc sửa privacy không được dùng để khóa candidate.

61 tình huống Phase13A đã được đối chiếu giữ nguyên ID: 30 Phase13B, 14 Phase13C, 9 Regression, 8 Future. Xem [bảng traceability](TAMCAM_STABILIZATION_SCENARIO_TRACEABILITY.md). Không tuyên bố 61/61 PASS; scenario còn full-feature/UI/cloud variants. Không yêu cầu positive tests cho Group AI/transfer/jobs chưa triển khai.

## Tình trạng bảo mật

| Finding | Kết quả trong phạm vi local | Phần còn thiếu |
|---|---|---|
| SEC-01 spreadsheet | Bản vá SheetJS vendor có provenance/hash và parser tests | Kiểm build/runtime image Staging trước rollout |
| SEC-02 dependency HTTP/SDK | Root/server npm audit 0; Python OSV 0 trong 49 package local; regression | Advisory count không chứng minh không còn exploit; image cloud chưa kiểm |
| SEC-03 cache purge và account state | Utility + Settings/Chrome purge đạt; first-commit hooks, late callback/setter và private route state đã sửa và hồi quy đạt | Không xóa cloud history, đúng như thông báo |
| SEC-04 retention/privacy | Notice/confirmation, vault deny, không có đường AI ingestion; runbook soạn xong | Chưa thiết lập kênh/người phụ trách, IAM/backup và quy trình quản trị chưa duyệt |
| SEC-05 release assurance | Baseline, final same-digest verification, source archive/manifest round-trip và rollback plan đã có | Effective cloud config, target-platform build và rollout chưa xác minh |
| SEC-06 scale/read cost | Bounded backend/context/history; không báo KPI trên dữ liệu bị cắt | Frontend task/calendar full-data listeners, message growth và limiter theo process còn nợ |
| SEC-07 parser budget | Child isolation, timeout, bounded input/expanded/output và queue đã kiểm | Chưa có RSS/load/SLO cloud benchmark |

Chi tiết: [vá bảo mật](TAMCAM_STABILIZATION_SECURITY_REMEDIATION.md), [phục hồi action](TAMCAM_STABILIZATION_ACTION_RECOVERY.md), [quyền riêng tư](TAMCAM_STABILIZATION_PRIVACY_RUNBOOK.md), [hiệu năng](TAMCAM_STABILIZATION_PERFORMANCE.md). Không thay cloud Rules, model, dữ liệu thật hoặc tự tạo resource trả phí.

## Chất lượng chatbot

Chưa có điểm chất lượng mới. Không công bố phần trăm thông minh, retrieval accuracy, groundedness hoặc P95 từ test code. Đã chuẩn bị 43 tình huống/13 nhóm, ground truth tổng hợp, phiếu và rubric; zero provider calls. Người dùng chọn tự chấm trước; ghi rõ chưa độc lập. Candidate chưa là sealed independent holdout. Xem [kế hoạch đánh giá AI](TAMCAM_STABILIZATION_AI_QUALITY.md).

## Local, Staging và Production

| Môi trường | Bằng chứng hiện có | Kết luận đúng phạm vi |
|---|---|---|
| Local | HEAD 579627d cộng dirty tree và các sửa stabilization; snapshot/manifest | Không dùng HEAD một mình để định danh bản mới |
| Staging Node/FastAPI | Render live SHA 3f41b44; public root HTTP 200, AI health không đăng nhập 401 | Public routes phản hồi/auth gate tồn tại; chưa chứng minh UID binding/DB/provider thực |
| Staging Hosting | Hai lần connect timeout từ máy kiểm thử | UNVERIFIED, không kết luận website sập |
| Production Node/FastAPI | Metadata live SHA 6d0bdb7 | Không chứa mặc nhiên các sửa local; không thay cloud trong đợt này |
| Rules/index/IAM/flags cloud | Chưa có snapshot hiệu lực hiện hành | BLOCKED cho nghiệm thu/phát hành; snapshot Rules 07/12 chỉ là lịch sử |

## Bản bàn giao và quay lui

Source candidate phải có danh sách file/hash, lockfile/vendored parser provenance, runtime/tested Python package inventory, public config/flag defaults và raw verification khớp code digest. Đã đóng gói và đọc lại đối chiếu SHA256 từng entry thành công. Gói cuối được trỏ bởi candidate-current.json; số entry/hash nguồn và evidence ghi trong manifest/archive-verification, không lấy số của gói trung gian. Trạng thái là LOCAL VERIFIED / PROMOTION BLOCKED. [Release/rollback plan](TAMCAM_STABILIZATION_RELEASE_PLAN.md) tách frontend/backend/Rules/config và dữ liệu; không rollback bằng cách xóa records hoặc reset Git.

Group Chat/Workspace chưa nghiệm thu tiếp tục mặc định tắt trong source. Tắt flag API/UI không thu hồi quyền đọc đã cấp bởi Firestore Rules; không xem flag là thay thế authorization. Bản build kiểm compilation chưa có cấu hình Staging được xác minh, không đem deploy thẳng.

## Việc còn lại và quyết định cần có

1. Phần local đã kiểm chứng và có source candidate/manifest/rollback. Không còn ca FAILED trong lượt khóa cuối; không có phát hành tự động.
2. Cloud Rules/index/IAM/config hiện hành, Linux dependency/build compatibility và synthetic authenticated Staging flows: BLOCKED theo phạm vi chưa được xác minh; không tự deploy/đổi policy/đọc credential.
3. Live GPT-4o/embedding capture có ngân sách và đánh giá độc lập: BLOCKED; tự chấm trước không thay chứng nhận độc lập.
4. Kênh tiếp nhận xóa/xuất dữ liệu, báo vi phạm và người phụ trách: chưa thiết lập. Không tự công bố email hoặc SLA; thời hạn lưu tin nhắn vô thời hạn hiện hành giữ nguyên.
5. Nợ P2/P3: read model task/calendar, legacy/canonical schema, message subcollection compatibility, shared limiter chỉ khi cần, các monolith còn lại. Có kế hoạch, không tự migration hoặc thêm hạ tầng.

Direct Messaging và Phase14A–20 tiếp tục DEFERRED. Không thêm tính năng ngoài stabilization. Phần local trong phạm vi được cấp phép đã được kiểm chứng; các điều kiện cloud, vận hành và đánh giá AI còn BLOCKED/PENDING như nêu trên, không được suy ra đã hoàn thành.

Danh sách thay đổi từng đường dẫn và hash nằm trong preservation-current.json, source manifest và candidate manifest khi khóa xong. [Tracker](TAMCAM_STABILIZATION_TRACKER.md) giữ dependency, acceptance, implementation/verification/deployment và blocker của từng hạng mục.

## Bảo toàn nguồn và giới hạn snapshot

Đối chiếu mới: 402/434 tệp gốc an toàn không đổi, 32 tệp sửa có chủ đích; đường dẫn docs/FIREBASE_RULES.md đã bị xóa từ trước vẫn giữ nguyên trạng thái. Không reset, force-push, commit hoặc ghi đè thay đổi người dùng. Toàn bộ path/hashes và lý do loại trừ được lưu trong preservation-current.json và manifest.

Snapshot trước sửa đã loại ba fixture PDF/DOCX theo bộ lọc binary report quá rộng. Các test trong đợt này chỉ đọc chúng và candidate có hash hiện tại, nhưng không có before-hash của ba file đó; không tự coi hash hiện tại là bằng chứng before/after. Credentials, generated artifacts và tài liệu tham khảo ngoài source tiếp tục không nằm trong snapshot/gói nguồn.

Đã có một lần hết dung lượng ổ C khi ghi công cụ đóng gói. Chỉ dọn cache Vite có thể tạo lại trong node_modules của workspace sau khi kiểm đường dẫn; giữ nguồn, dữ liệu và evidence. File công cụ mới bị ghi dở đã được tạo lại đầy đủ và nằm trong lượt lint/source digest cuối. Không dùng kết quả của lượt chưa ổn định để ký candidate.

[Danh sách từng tệp đã sửa và bổ sung, kèm mục đích](TAMCAM_STABILIZATION_CHANGED_FILES.md).
