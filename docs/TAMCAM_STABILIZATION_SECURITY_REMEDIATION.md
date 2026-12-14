# Kết quả vá dependency và bảo vệ upload — local

14/12/2026. Chưa deploy, chưa thay cloud Rules/IAM và không gọi provider trả phí. Các số dưới đây là kết quả chạy mới, không lấy kết quả audit cũ làm kết quả stabilization.

## Dependency trước và sau

| Cây dependency | Trước | Sau cập nhật hiện tại | Bằng chứng |
|---|---|---|---|
| Root/frontend/tooling | 38 affected packages: 2 Critical, 16 High, 16 Moderate, 4 Low | 0 advisory được npm audit trả về | npm-audit-root-live.json → npm-audit-root-after.json → npm-audit-root-final.json |
| Backend | 6 affected packages: 1 Critical, 4 High, 1 Moderate | 0 advisory được npm audit trả về | npm-audit-server-live.json → npm-audit-server-after.json |
| Python ai-service local, 49 packages | OSV trả advisory cho 6 package (có alias trùng cùng vấn đề) | 0 affected packages trong lượt tra lại | python-packages-before.json; python-advisories-before.json → python-advisories.json |

Artifacts nằm tại `artifacts/stabilization/2026-12-14/`. Đây không phải số exploit độc lập hay chứng nhận không còn lỗ hổng. Các lần tra cứu đầu trong sandbox lỗi DNS được giữ; JSON hợp lệ sau đó được lấy qua public registry, không dùng cấu hình npm chứa credentials và không chạy install scripts.

Backend đã dùng Multer 2.5.0, body-parser 2.4.0, proxy-addr 2.0.8, qs 6.17.2, xmldom 0.8.15 và SheetJS 0.20.3. Root cập nhật các package bị ảnh hưởng trong khoảng semver đã khai báo; Firebase vẫn ở major 12 (12.19.0), Admin SDK major 14. Không đổi GPT-4o.

Hai override có chủ đích được ghi trong package.json và lockfile:

- `@firebase/firestore` dùng `@grpc/grpc-js` nhánh đã vá `^1.14.7` thay cho bản 1.9.16 bị pin. Các cảnh báo High còn lại sau cập nhật thông thường đều quy về dependency này; không nâng Firebase lên major 13 chỉ vì gợi ý audit. Cần tiếp tục kiểm SDK/Rules/transaction bằng emulator để xác nhận tương thích.
- Các nhánh KaTeX phụ thuộc dùng cùng dependency KaTeX trực tiếp đã vá (`$katex`). Markdown/math/browser hồi quy đã đạt; không bật `trust` hoặc bỏ sanitizer.

SheetJS được vendor từ CDN chính thức, không gỡ tính năng XLS/XLSX. Tarball được kiểm package name/version/license, đường dẫn archive, SHA256 và khóa SHA512 integrity. Nguồn và hash ở `server/vendor/README.md`, `server/vendor/xlsx-0.20.3.tgz` và `xlsx-provenance.json`. Không suppress advisory để làm kết quả xanh.

Tham chiếu đối chiếu: [SheetJS cài NodeJS và tarball 0.20.3](https://docs.sheetjs.com/docs/getting-started/installation/nodejs/), [SheetJS ReDoS](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9), [Multer advisory](https://github.com/advisories/GHSA-wc9g-mqfw-jrwm), [proxy-addr](https://github.com/advisories/GHSA-jqcg-44mw-7w3h), [gRPC](https://github.com/advisories/GHSA-m9gg-hp2v-232j), [KaTeX](https://github.com/advisories/GHSA-238p-pmpm-9mq7). JSON npm audit có toàn bộ advisory hiện hành, kể cả những lỗi mới hơn từng liên kết đại diện này.

## Hành vi xử lý tài liệu

`server/index.js` giữ auth, rate limit, workspace boundary và AI/fallback response. Parsing và phân tích số liệu được tách vào `documentParserCore.js`; API gọi `documentParser.js` để chạy trong tiến trình con dùng một lần. Trước khi tách đã lưu baseline 9 fixture thật (TXT, PDF có chữ, DOCX, PDF scan, XLSX, XLS, CSV, PPTX, JSON) trên nguồn legacy với các parser đã vá. Sau tách, văn bản và insight số liệu khớp chính xác; đường tiến trình con cũng trả cùng kết quả.

Tiến trình con không import dotenv, Admin SDK hoặc AI client. Parent truyền env theo allowlist; child scrub lại trước khi import parser vì launcher Windows có thể bổ sung biến OS/user. Không kế thừa provider keys, ADC paths hoặc cấu hình bí mật của server. Không chạy code từ tài liệu, không đọc đường dẫn file do client gửi, không ghi nội dung tài liệu vào diagnostic log. Đây là tách tiến trình với giới hạn tài nguyên, **không phải OS sandbox chống mọi native-code exploit**.

### Giới hạn có thực thi

| Tài nguyên | Giới hạn / hành vi |
|---|---|
| Upload được nhận đồng thời | 3 request trước khi Multer cấp buffer; vượt trả 503 + Retry-After |
| Multipart | 1 file, 10 MiB; tối đa 8 fields, 4 KiB/field, field name 100 bytes; kiểm cả đúng biên 8 fields |
| Request chưa gửi đủ body / headers | Server requestTimeout 60 giây, headersTimeout 30 giây; độc lập với thời gian tạo phản hồi AI |
| Loại tệp | Allowlist các định dạng hiện có; MIME tương thích hoặc generic octet-stream; kiểm magic PDF/XLS/Office container, từ chối binary-NUL trong text |
| ZIP Office | Tối đa 2.048 entries, 8 MiB/entry, 32 MiB giải nén; kiểm local/central headers và đường dẫn; inflate thực có maxOutputLength, không chỉ tin kích thước khai báo; từ chối encrypted/multi-disk/ZIP64 ngoài phạm vi |
| XML Office | Từ chối DTD/entity declarations trước parser; kiểm đúng required document/workbook/slide paths |
| Workbook | 20 sheets; 5.000 hàng, 100 cột; tổng vùng ô tối đa 250.000; kiểm cả !fullref, không âm thầm cắt rồi báo đã phân tích đủ |
| PPTX / PDF | 200 slides / 200 trang; kiểm số trang PDF trước getText; PDF ảnh vẫn không có OCR và không biến thành bằng chứng giả |
| Kết quả | Text tối đa 512 KiB UTF-8, toàn payload 2 MiB; vượt trả lỗi rõ, không truncate im lặng |
| Parser | 1 child đang chạy, 2 job chờ, queue deadline 15 giây và child deadline 15 giây; child bị kill khi timeout/cancel, chỉ nhả slot sau exit |
| Bộ nhớ child | V8 old-generation heap 128 MiB, cùng các budget input/ZIP/output. Đây không phải giới hạn cứng cho toàn RSS/native allocations; chưa có load/RSS benchmark cloud |

Các giới hạn nhằm bảo vệ tiến trình API. Chưa đo throughput/SLO hoặc chọn plan Render dựa trên các con số này. Người dùng nhận thông báo tiếng Việt để chia nhỏ tài liệu khi vượt giới hạn; không tự tắt XLS/PDF/DOCX để né kiểm thử.

## Kiểm chứng mới

- `parser-before-verified.log`, `parser-process-parity.log`: 9 fixture thật và insight số liệu khớp trước/sau tách; không phải LLM accuracy.
- `parser-security-with-heap.log`, `parser-security-workbook-bounds.log`: signature/MIME, upload/output, ZIP khai sai kích thước, XML declarations, entry/slide, workbook row/column/sheet/total-cell, PDF page; child crash/OOM/timeout, queue saturation/cancel và recovery. Raw harness failures được giữ riêng, không tính thành PASS.
- `upload-http-admission.log`: HTTP multipart thật trên loopback, giới hạn file/field/count, abort giữa chừng, admission trước cấp buffer và phục hồi slot. Identity trong suite này là fixture được ghi rõ.
- `upload-actual-server-repeat.log`, `server-http-1797263466366/report.json`: bootstrap `server/index.js` thật từ cwd không có .env, bật REQUIRE_FIREBASE_AUTH trên demo project; actual verifier kiểm RSA với certificate source tổng hợp. Thiếu token/sai audience bị 401; group scope chưa hỗ trợ bị 501; file sai/scan empty đúng lỗi; DOCX hợp lệ trả kết quả. Không có Firebase auth/cloud/model thật trong suite này.
- `regression-1797262968399/report.json`: 24/24 suites local đạt sau cập nhật dependency/parser. Suite có mức fixture/real parser theo mô tả; không cộng PASS groups thành tỷ lệ chất lượng AI.
- `build-after-security.log`: build không đọc .env đạt. `lint-after-parser.log`: root lint đạt tại mốc chạy; source bổ sung sau đó cần lint cuối.
- `chat-browser-after-deps.log`: real browser fixture đạt Markdown/GFM/code/math/citations/XSS, composer, conversation và scroll/IME; không có dữ liệu thật. Geometry 614×678 vẫn có feed 403px trong lượt này.

## Finding chưa được đóng bằng bằng chứng này

SEC-01/02 có bản vá dependency, compatibility emulator và source candidate local. SEC-07 có giới hạn/fault tests, chưa chứng nhận RSS/load cloud. SEC-03 purge/reload và first-commit account state đã sửa, có regression mới. SEC-04 notice/browser/vault checks local đạt, nhưng vận hành/IAM/backup vẫn là gate ngoài local. SEC-05 có manifest và archive verification, còn effective cloud configuration/rollout chưa xác minh. SEC-06 bounded reads/history và action reconciliation đã có; phần read model/limiter còn lại là debt P2 được mô tả rõ.

Không đổi nguồn audit lịch sử, không tự nới Rules hoặc bật group features. Bản deploy hiện hành chưa nhận các sửa đổi này.

## Bổ sung Python, privacy và action recovery

Đã tra OSV bằng tên/version package công khai, lưu raw response và affected/fixed ranges trong `python-advisory-details.json`. Cập nhật venv của dự án: anyio 4.14.1→4.14.2, certifi 2026.6.17→2026.11.20, cryptography 49.0.0→50.0.0, pyasn1 0.6.3→0.6.5, urllib3 2.7.0→2.8.0, pip 24.3.1→26.3.1. Chỉ dùng binary wheels từ public PyPI, cấu hình pip rỗng, keyring tắt và netrc rỗng; không chạy source build hoặc dùng tài khoản pip của người dùng.

`ai-service/constraints-security.txt` đặt floor/branch đã kiểm cho năm dependency ứng dụng; requirements có include constraint này. Pip là công cụ local, không giả định bản Render đã nâng pip. `python-pip-check.log` xác nhận không có dependency conflict; `fastapi-after-security.log` và `fastapi-after-refactor.log` đều 83 tests OK. Tooling/provider deprecation warnings vẫn được giữ, không coi như advisory mới hoặc bỏ log.

Ví dụ nguồn: [AnyIO TLS hostname](https://osv.dev/vulnerability/GHSA-82r6-8w77-94w6), [certifi CA bundle](https://osv.dev/vulnerability/GHSA-6q48-6c7w-9gw2), [cryptography PKCS7](https://osv.dev/vulnerability/GHSA-g6cj-pr64-35w5), [pyasn1 CPU](https://osv.dev/vulnerability/GHSA-2qm8-x737-gmw5), [urllib3 chunk handling](https://osv.dev/vulnerability/GHSA-vxq7-64xx-v4gw). Reachability khác nhau: PKCS7 không thấy được dùng trong runtime TamCamAI; TLS/client/parser và package install paths có phạm vi riêng. Không suy ra mọi advisory đã bị khai thác tại app. Quét installed venv không xác minh dependencies trong image cloud.

SEC-03 đã có browser native storage/reload/two-UID evidence (`cache-browser-1797264222860/report.json`). SEC-04 local notice/delete dialog và vault deny đã được kiểm mới bằng Group Chat emulator/browser; IAM/backup, kênh tiếp nhận và người vận hành vẫn chưa thiết lập/duyệt. Xem privacy runbook.

SEC-06 đã có bounded context/memory/calendar conflict reads và phân trang history giữ legacy; frontend task/calendar full-data listeners và process-local limiter còn là technical debt được nêu trong [báo cáo hiệu năng](TAMCAM_STABILIZATION_PERFORMANCE.md). Không dùng limit rồi báo KPI trên tập thiếu.

AI Actions đã có transaction receipt, lease và fencing, cùng kiểm thử tiến trình thực sự thoát sau commit cho cả sáu loại mutation. Xem [báo cáo phục hồi](TAMCAM_STABILIZATION_ACTION_RECOVERY.md). Chưa có rehearsal Staging, không tự khẳng định calendar conflict giữa hai yêu cầu khác key đã được serializable.

Các mốc test ở phần trên là lịch sử từng bước. Kết quả khóa nguồn cuối, số suite và digest phải lấy từ manifest/final-verification mới nhất; không gán các test cũ cho source đã thay đổi.

Khóa local 15/12/2026: `final-verification-1797267551580/report.json` đạt 15/15 checks, 27/27 regression và 83 FastAPI tests, code digest trước/sau khớp. Không có security finding P0/P1 local đã biết còn bỏ chưa xử lý trong phạm vi các control đã kiểm; không dùng kết luận đó thay pentest hoặc phê duyệt residual risk cloud/vận hành. Chi tiết lỗi account state mới: [account isolation](TAMCAM_STABILIZATION_ACCOUNT_ISOLATION.md).
