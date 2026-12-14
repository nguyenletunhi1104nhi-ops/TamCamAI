# Chạy Phase 12 và các điều kiện còn thiếu

Không deploy tự động. Không dùng link design preview làm staging dữ liệu. Không nạp `.env.production` vào runner staging và không đặt token/key trong file được Git theo dõi.

## Cập nhật staging ngày 06/12/2026

Đã có Firebase cloud staging `tamcam-ai-staging-20261206`; Node/FastAPI hiện chạy local. [Báo cáo mới và evidence](TAMCAM_AI_CHAT_PHASE12_STAGING.md) cập nhật các mục Blocked trong baseline bên dưới. Không dùng các URL Render Production cho runner này.

Chạy API smoke thật với key backend hiện có và Firebase CLI login đã được cấp quyền vào project staging:

```powershell
node scripts/phase12-run-staging-local.mjs
node scripts/phase12-run-staging-local.mjs --browser
# Chỉ chạy lại UI, bỏ qua API smoke đã chạy để tránh gọi LLM lặp không cần thiết:
node scripts/phase12-run-staging-local.mjs --browser --browser-only
# Máy hiện tại có đường IPv6 gây timeout; lượt E2E đạt dùng profile này:
node scripts/phase12-run-staging-local.mjs --browser --browser-only --ipv4
```

Không truyền key/token trên command line. Launcher đọc `ai-service/.env`, giữ `OPENAI_MODEL` hiện có, dùng `text-embedding-3-small` cho vector staging. Build preview nằm trong thư mục riêng ignored. Tự tạo hai tài khoản mới, dọn record theo UID vừa tạo, xóa tài khoản và credential tạm trong `finally`. Kiểm tra `cleanup` trong `launcher-report.json`; nếu bị kill cứng trước finally phải kiểm tra run đó riêng, không quét database.

Rules emulator đã chạy với portable Java 21; command tái lập:

```powershell
$env:JAVA_HOME=(Resolve-Path 'artifacts/toolchain.local/jdk-21.0.13.1+2-jre').Path
$env:Path="$env:JAVA_HOME\bin;$env:Path"
$env:FIREBASE_EMULATORS_PATH=(Resolve-Path 'artifacts/toolchain.local/emulators').Path
firebase emulators:exec --only firestore --project demo-tamcam-phase12 --config firebase.phase12.json 'node scripts/phase12-firestore-rules.mjs' --non-interactive
```

Java/emulator JAR là toolchain local có hash kiểm tra, không commit binary. Emulated Permission Denied là expected khi assertion kiểm tra từ chối quyền.

Phiếu người chấm: mở `artifacts/phase12-review.local/index.html`, dùng “Mở lại bản chấm JSON để tiếp tục”, chọn bản đã xuất, bổ sung tiêu chí thiếu và minh chứng. Không cần chấm lại từ đầu. Import để xác minh đúng batch và completeness:

```powershell
node scripts/phase12-review-import.mjs path/to/review.json
```

Exit 2 nghĩa Human Review Pending, không phải chatbot đạt 0 điểm. Import không tự điền điểm hoặc đổi thành Passed. Đã nhận bản nháp ngày 06/12, còn hai mục chưa chọn và phần minh chứng gần như chưa điền. Chấm của người sở hữu sản phẩm là human self-reported review, chưa phải chứng nhận độc lập đã hiệu chuẩn.

## Kiểm thử local

Trên workspace Windows hiện tại, môi trường Python backend đã ở `ai-service/.venv`:

```powershell
npm run test:phase12
npm run test:phase12:context
npm run test:phase12:extraction
ai-service/.venv/Scripts/python.exe -X utf8 scripts/phase12_eval.py --split development
```

Runner regression build trước rồi kiểm tra bundle, lưu log/report ở batch mới. Nếu sandbox chặn Windows loopback, chạy bằng quyền cho phép socket cục bộ; không đổi auth implementation để làm test qua. Không diễn giải parser thật thành embedding/LLM thật.

Benchmark đã được mở và dùng sửa một lỗi holdout, nên `--split holdout` hiện chỉ dùng hồi quy. Lần đo độc lập đầu tiên 25/26 được giữ trong report riêng. Cần dataset mới để có đánh giá độc lập tiếp theo.

Live smoke chỉ khi được phép gọi provider và có key backend trong môi trường hiện có:

```powershell
ai-service/.venv/Scripts/python.exe -X utf8 scripts/phase12_eval.py --split development --live-smoke --max-requests 5
```

Mặc định giới hạn 5 call; dừng khi provider lỗi, không fallback model khác trong runner. Đây là local handler + synthetic identity, không phải Firebase HTTP auth/E2E. Không tự chạy 150 case LLM khi chưa có ngân sách. Raw response và metadata lưu tên batch riêng. Human evaluation không tự đổi pending thành đạt.

Runner đã chuẩn bị lựa chọn `--conversation-length 10`, `20` hoặc `30`, kèm `--max-requests` là giới hạn call trả phí được người chạy cho phép (CLI chặn trên 30). Muốn chạy đủ chuỗi dài cần cấp cap đủ lớn; cap nhỏ hơn thì report ghi planned/cap/completed riêng, không coi là đã kiểm thử đủ chuỗi. `--live-group reasoning` chọn các câu reasoning có reference criteria thay vì dùng history chung. Hai chế độ này chưa được chạy trả phí trong Phase 12; chỉ batch 5 lượt mặc định đã thực hiện.

## Firebase Rules emulator

Hiện BLOCKED: Java 8, chưa có emulator chạy và chưa có thư viện `@firebase/rules-unit-testing`.

Cài Java tương thích Firebase CLI/emulator và dependency kiểm thử trong môi trường phát triển trước. Tạo config emulator local trỏ đúng `firestore.rules`, cổng ví dụ 8089, project **`demo-tamcam-phase12`**; không deploy Rules lên cloud để chạy test.

```powershell
$env:FIRESTORE_EMULATOR_HOST = '127.0.0.1:8089'
npm run test:phase12:rules
```

Chỉ chạy sau khi emulator đã khởi động. Runner từ chối host cloud; 33 assertion dự kiến kiểm tra owner/anonymous/đổi owner và collections chỉ server được ghi. Số 33 là số assertion chuẩn bị, chưa phải kết quả đã chạy.

## Staging với dịch vụ thật

BLOCKED cho đến khi có:

- Firebase project **khác `tamcam---ai`**, Auth/Firestore và Rules đã cấu hình; vector index đúng model/dimensions.
- Node và FastAPI staging chạy mã đang review, xác thực theo staging project; OpenAI key chỉ backend và model giữ nguyên. Không dùng hai URL Render Production.
- Hai tài khoản thử riêng, UID và ID token tương ứng. Cấp token qua môi trường cục bộ/secret manager; không gửi token trong chat, fixture hoặc log.
- Nếu muốn nghiệm thu full pipeline có file gốc: phải triển khai storage có quyền truy cập và revision metadata trước. Bản hiện tại chỉ có text/chunk và memory upload.

Tên biến runner yêu cầu:

```text
PHASE12_STAGING_PROJECT_ID
PHASE12_NODE_URL
PHASE12_AI_URL
PHASE12_TEST_UID
PHASE12_ID_TOKEN
PHASE12_OTHER_TEST_UID
PHASE12_OTHER_ID_TOKEN
```

Chạy preflight không ghi:

```powershell
npm run test:phase12:staging
```

Chỉ sau khi các điều kiện đã đúng, cho phép runner thực hiện API smoke trên tài khoản thử:

```powershell
npm run test:phase12:staging -- --run
```

Runner xác thực hai token với cả Node/FastAPI trước khi ghi, kiểm tra audience/issuer/UID, không chấp nhận project/host Production. Bản smoke hiện thực hiện một TXT → extraction → document persistence → embedding/retrieval thật → GPT-4o/source; một task qua confirmation và idempotent retry; cross-user read deny. Nó **chưa** chạy toàn bộ action benchmark, lưu file gốc, source preview UI, nhiều định dạng qua staging hoặc sync Dashboard/Task List/Calendar/Analytics.

Cleanup chỉ xóa record đã tạo của run, đúng owner và marker. Nếu lỗi cleanup, giữ report và dọn theo run ID trên staging. Không quét database. Vectors/audit vẫn cần kiểm tra riêng; không báo cleanup toàn bộ. Hai tài khoản thử được quản lý ngoài runner này, không xóa tài khoản tùy ý.

## Corpus và đo retrieval

11 file tự tạo tại `scripts/fixtures/phase12-documents/`. `manifest.json` có ground truth cho 10 câu hỏi, hash và relevant filenames. Tài liệu `foreign-owner.txt` chỉ được nạp dưới tài khoản thử thứ hai. Không dùng dữ liệu người thật để kiểm thử injection hoặc quyền.

Sau ingestion thật, lưu measured batch dạng:

```json
{"unit":"document","results":[{"id":"D1","k":3,"relevantDocumentIds":["id-do-ingestion-tao"],"retrievedDocumentIds":["id-tu-search-thuc"]}]}
```

Các chuỗi trong ví dụ là chỗ điền, không phải kết quả. Không đưa vào scorer như một phép đo thật.

```powershell
node scripts/phase12-retrieval-metrics.mjs <duong-dan-batch-do-thuc.json>
```

Scorer tính precision@K (mẫu số K), recall@K, MRR ở **mức document**, deduplicate ID. Chunk relevance, citation correctness và groundedness cần gán nhãn/chấm riêng; không trộn với document-level score. Câu không có đáp án và nguồn owner khác cần kiểm tra abstention/deny riêng.

DOCX corpus đã kiểm tra nội dung qua mammoth, nhưng môi trường bundled thiếu LibreOffice nên chưa render Word. Skill [Documents](C:/Users/ADMIN/.codex/plugins/cache/openai-primary-runtime/documents/26.1205.10035/skills/documents/SKILL.md) yêu cầu “Before delivering a created or edited document, render the final DOCX and inspect every page at 100% zoom”. Vì thiếu renderer, fixture DOCX chưa được chứng nhận layout; việc này không được tính là RAG E2E đạt. Hai PDF đã render và xem lại.

## Thứ tự nghiệm thu còn lại

1. Người chấm review 16 phản hồi Phase 11 và batch mới bằng rubric, không suy ra điểm từ test pass.
2. Tập độc lập mới; các cuộc hội thoại 10/20/30 lượt và bài reasoning đa dạng trong ngân sách được duyệt.
3. Rules emulator, staging integration và full real-document corpus.
4. Firestore actions có lỗi mạng/timeout/đổi tài khoản, calendar create/update, duplicate và UI synchronization.
5. Security và performance trên staging; xử lý failure, review release riêng.

Không bỏ qua các bước này để thử phá hủy dữ liệu Production. Hướng xử lý hiện tại là tiếp tục local và chuẩn bị staging; Phase 12 chưa được đánh dấu hoàn tất hoặc sẵn sàng release.
