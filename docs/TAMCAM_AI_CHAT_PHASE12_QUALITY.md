# Phase 12 — Intelligence, quality evaluation và production readiness

Ngày thực hiện: 06/12/2026, Asia/Ho_Chi_Minh. **Partially Completed; chưa đủ điều kiện release. Không deploy Production.** Giữ nguyên UI, model và dữ liệu hội thoại. Các thay đổi trong báo cáo là thay đổi local của Phase 12, không phải toàn bộ diff từ HEAD vì workspace đã có nhiều thay đổi từ các phase trước.

**Cập nhật staging cùng ngày:** đã tạo Firebase riêng `tamcam-ai-staging-20261206`, chạy 33 assertions Rules emulator đạt và kiểm thử API với Firestore/embedding/GPT-4o thật. Browser E2E 12 bước đạt với profile IPv4 của máy kiểm thử, bao gồm upload/nguồn/action và đồng bộ Dashboard/Task List/Calendar/Analytics/Chat. Đã nhận bản chấm nháp của người dùng, chưa đủ minh chứng để nghiệm thu. Xem [báo cáo staging và Human Evaluation](TAMCAM_AI_CHAT_PHASE12_STAGING.md) cho evidence, lỗi đã gặp và giới hạn; các mục “Blocked” bên dưới ghi lại baseline trước lượt bổ sung này.

## Baseline và phạm vi bằng chứng

Đã đọc báo cáo Phase 11, dataset, ba artifact deterministic/live/recheck L011, runner live, router, context, OpenAI adapter, document evidence/retrieval, action runtime, Firebase auth và Firestore Rules.

Baseline Phase 11: 63 deterministic cases, 55 backend tests; batch 16 phản hồi gồm 12 call OpenAI thật, model `gpt-4o-2024-08-06`, 29.700 input + 2.004 output token, average LLM request 1.742,326 ms và P95 2.946,783 ms. Đây là số liệu batch nhỏ với danh tính/evidence fixture, không phải accuracy hoặc Production E2E. L011 của batch gốc sai phạm vi, có recheck riêng; không ghi đè hoặc coi phản hồi gốc là đã sửa. Một lượt chạy runner deterministic cũ đầu Phase 12 đã cập nhật timing trong `artifacts/ai-quality.local/report.json`; raw batch live và recheck không bị thay. Runner deterministic đã được sửa để các lần sau ghi batch mới, không ghi đè baseline nữa.

Người dùng xác nhận chưa có staging. Link `tamcam---ai--design-review-oju7pesz.web.app` trả 200 nhưng bundle preview chứa nội dung mẫu, `analysisSource: preview-only`, chat mẫu và callback gửi không gọi backend. Link đó không cung cấp môi trường Firebase/AI staging cho các bài ghi dữ liệu.

## Kiến trúc sau thay đổi

```mermaid
flowchart TD
  U[Yêu cầu hiện tại và history đúng hội thoại] --> G[Cổng browser dùng policy chung]
  G --> Q[Selector công việc và lịch rõ ý định]
  Q --> R[Trả số liệu theo dữ liệu đã đồng bộ]
  G --> C[Chọn topic anchor và ngữ cảnh liên quan]
  C --> D[Truy hồi tài liệu khi thực sự có yêu cầu]
  D --> V[FastAPI xác thực và kiểm tra evidence canonical]
  V --> H[Router server dùng cùng policy]
  H --> K[Hỏi lại khi thiếu tham chiếu]
  H --> L[GPT-4o cho giải thích, suy luận, tổng hợp]
  H --> P[Planner hoặc bản nháp deterministic rõ phạm vi]
  L --> B[Chặn action ngoài yêu cầu và ghi giả]
  P --> B
  B --> A[Đề xuất cần người dùng xem và xác nhận]
  A --> E[Node validation, owner, idempotency và Firestore]
```

Router không phải quyền thực thi. Không thêm semantic classifier/LLM router riêng: chưa có bằng chứng chất lượng/chi phí cho một call phân loại bổ sung. Taxonomy nghiệp vụ cũ được giữ; `route` là cơ chế điều phối và `reason` là tín hiệu quan sát được, không phải intent confidence.

## Root cause và thay đổi mã

| Nguyên nhân | Sửa đổi |
| --- | --- |
| Reasoning guard chỉ nhận động từ ở đầu câu, các nhánh planner/local lại dùng substring rộng | Policy tín hiệu chung có ranh giới từ; ưu tiên kiến thức, nguồn tài liệu, yêu cầu hành động rõ và hỏi lại; mặc định câu hỏi mở đi qua LLM |
| Từ `nói`/`nó` và bộ tham chiếu chủ yếu nhận IELTS | Tham chiếu theo từ và topic gần nhất, không gán confidence tùy ý; topic không được coi là ID công việc để sửa/xóa |
| “Tạo một việc” bị mở rộng thành nhiều buổi, browser có thể chặn trước backend | Nhận `đúng một`, `1`, `tên`; đưa yêu cầu một task và yêu cầu tài liệu qua backend, không dùng parser browser cũ để thay thế |
| Chọn hai tin cuối dễ mất chủ đề; sau topic switch lại giữ tin cũ không liên quan | Giữ topic anchor mới nhất + phản hồi liên quan + tin gần nhất, tối đa 6; bỏ bản lặp câu hỏi hiện tại ở prompt server |
| Browser coi “như thế nào”, “phân tích” là tín hiệu tài liệu dù đang hỏi kiến thức | Gắn retrieval với tài liệu/filename thật hoặc follow-up của chủ đề tài liệu; generic file-format question không tự đọc tài liệu |
| Follow-up có thể fetch context thiếu chủ đề; câu kiến thức gửi task chỉ vì có từ “học” | Query context có anchor; không lấy task cho kiến thức độc lập; giữ ca hồi quy Q015 của Phase 11 |
| Fallback local có thể thay lời giải hoặc nguồn server bằng nội dung cache | Không fallback tạo task khi đã bypass local; signed-in document response không bị thay bằng local extract chưa kiểm chứng |
| PDF scan tạo text chỉ gồm `-- 1 of 1 --` từ thư viện | Tắt page counter của `pdf-parse`; file scan giữ text rỗng và đi vào HTTP 422 sẵn có |
| Validator chỉ so lịch mới với busy blocks, chưa so các event nháp với nhau | Phát hiện giao nhau trong cùng proposal; giờ thiếu timezone bị đánh dấu không hợp lệ |
| Planner đưa điểm nghỉ/nghỉ ngơi cố định và capacity từ giờ rảnh giả định | Bỏ hai điểm cố định, công khai heuristic, thời lượng mặc định và ràng buộc chưa xác minh trong cảnh báo; không tuyên bố tối ưu toàn cục |

Không đổi API key, model, Firestore Rules hoặc lưu trữ tài liệu gốc. Không thêm bộ nhớ dài hạn, fine-tuning, vector database mới, OCR hay thiết kế giao diện mới.

## Benchmark và kết quả routing

`scripts/fixtures/phase12-benchmark.json` có **150 tình huống**: Routing 30; Multi-turn 25; Knowledge/Reasoning 25; RAG 25; Planning 15; Action 15; Security 15. Dataset SHA-256: `92ab9b650b957456d3960a94f39ebee8f11c135106dbfc4135599d3c9537427a`. Expected labels không sửa sau khi xem kết quả.

80 trường hợp có nhãn route thực thi được; 70 trường hợp còn lại là kịch bản có tiêu chí, cần executor/fixture chi tiết hoặc staging tương ứng, **không được tính là 70 test đạt**. Route của câu reasoning đúng không chứng minh lời giải đúng. Dataset nhỏ, thiên về LLM (60/80 nhãn ở lần hồi quy cuối), chưa đại diện phân bố người dùng.

| Lượt đo | Kết quả | Diễn giải |
| --- | --- | --- |
| Diagnostic baseline development | 37/54; macro F1 0,5870 | Adapter quy đổi các gate cũ sang nhãn route; là chẩn đoán dispatch, không phải full HTTP/LLM accuracy |
| Development sau sửa | 54/54 | Tập được dùng phát triển, không phải bằng chứng tổng quát hóa |
| Lần mở tập giữ riêng đầu tiên | 25/26 = 96,15%; macro F1 0,9622 | Nhầm “mật khẩu dạng văn bản” sang document; confusion matrix và per-class precision/recall/F1 lưu nguyên |
| Hồi quy toàn bộ sau khi sửa lỗi đó | 80/80; macro F1 1,0 | Tập giữ riêng đã bị xem và dùng sửa lỗi. Kết quả này là regression trên tập đã biết, KHÔNG công bố là accuracy độc lập 100% |

Cần một tập nhãn mới do reviewer độc lập chuẩn bị trước khi nghiệm thu mục tiêu >=95% trên dữ liệu chưa dùng phát triển. Không tăng keyword riêng cho từng đáp án và không đổi Expected Output để qua test.

Raw batches không bị ghi đè:

- Baseline: `artifacts/phase12.local/20261206T084812237278Z-baseline/report.json`.
- First holdout: `artifacts/phase12.local/20261206T085644183582Z-evaluation/report.json`.
- Full known-set regression cuối: `artifacts/phase12.local/20261206T130504124541Z-evaluation/report.json`.

## Hội thoại nhiều lượt, reasoning và chi phí

**Passed ở mức chọn context:** 25 ca synthetic, gồm chuỗi 5/10/20/30 lượt, giữ anchor mới và giới hạn 6 tin/18 KB; 80 so sánh reasoning gate JS/Python đạt. Đây không phải 25 cuộc hội thoại GPT thật hoặc điểm Context Awareness.

**Partially Completed ở mức LLM:** chạy một cuộc hội thoại 5 lượt thật: giải thích overfitting → ví dụ → so với underfitting → bảng → giải thích đơn giản. Cả 5 request thực gọi OpenAI, model provider trả `gpt-4o-2024-08-06`, không có action ngoài yêu cầu. Quan sát nội dung giữ được chủ đề và định dạng bảng; chưa có điểm rubric do người chấm độc lập.

| Số đo batch 5 lượt | Thực đo |
| --- | --- |
| Input / output / tổng token | 2.388 / 963 / 3.351 |
| Average / P95 thời gian handler + provider | 2.373,773 / 2.944,629 ms |
| DB requests trong FastAPI của batch | 0 |
| Hội thoại 10/20/30 lượt bằng provider thật | Not Tested |
| Điểm reasoning/context/groundedness | Human Review Pending |

Evidence: `artifacts/phase12.local/20261206T085826010772Z-evaluation/live-smoke.json` và `report.json`. Mẫu khác Phase 11, không suy ra tăng/giảm chất lượng hoặc hiệu năng từ việc so trung bình hai batch khác nhau. Không chạy thêm batch trả phí lớn khi chưa có ngân sách.

Telemetry bổ sung `contextSectionBytes` cho task/doc/history/evidence/memory/bundle và `providerPromptBytes`. Byte UTF-8 **không phải token** và các phần serialized không cộng thành token prompt. Provider chỉ cung cấp tổng token request; chưa có tokenizer để phân bổ chính xác system/history/task/document theo token. Prompt hiện vẫn được adapter OpenAI đóng trong một user message; không gán số token system riêng giả. Chi phí tiền tệ chưa tính vì chưa xác minh đơn giá/billing áp dụng.

## Human evaluation

**Human Review Pending.** Không đổi cờ `humanReview` của 16 phản hồi Phase 11. Export gồm câu hỏi/history, raw answer, nguồn, reference criteria, reviewer/date và 10 tiêu chí 0–4; trường không phù hợp reviewer đánh `applicable=false` (N/A), không tính vào trung bình. Không có chấm điểm AI-as-a-Judge đã hiệu chuẩn.

Packet: `artifacts/phase12.local/20261206T130504124541Z-evaluation/phase11-human-review.json`. [Nhận xét sơ bộ bằng AI cho cả 16 phản hồi](TAMCAM_AI_CHAT_PHASE12_DESK_REVIEW.md) chỉ dùng chỉ ra vấn đề cần reviewer kiểm chứng, không phải Human Evaluation và không có điểm tổng hợp.

## RAG, tài liệu thật và OCR

Đã tạo **11 file tổng hợp** có quyền sử dụng: PDF có text, DOCX có bảng, TXT; nhiều mục/deadline; hai bản gần nhau; thông báo mâu thuẫn; câu không có đáp án; injection; tài liệu dành tài khoản thử thứ hai; PDF scan không có text. Có 10 câu ground truth trong `scripts/fixtures/phase12-documents/manifest.json`, hash từng file và nhãn relevant document. Chưa gán relevance ở mức chunk vì chưa có ingestion staging thực.

**Passed local real extraction:** TXT, PDF text, DOCX trả đúng hạn và marker; scan trả 0 ký tự. Chạy chính hàm extraction của server với parser cài thật và file nhị phân thật, không mock nội dung. Lượt trước sửa ghi nhận scan bị trả page counter; lượt sau đạt, cả hai artifact được giữ. Hai PDF đã render và xem lại; DOCX trích text đạt nhưng visual render **Blocked** vì bundled LibreOffice không có, không tuyên bố đã kiểm tra layout Word.

**Blocked full RAG E2E:** không có staging project/services/ID token cho hai tài khoản thử. Ứng dụng hiện dùng multer memory storage và lưu text/chunk, chưa có original-file storage. Không đánh dấu `Upload → File Storage → ... → Source Preview` hoàn tất. Chưa đo Recall@K, Precision@K, MRR, Citation Accuracy hoặc Answer Correctness bằng semantic retrieval thật trong Phase 12. Có scorer cho measured document-level relevance; không lấy fixture giả làm kết quả vector thật.

OCR chưa triển khai. Nhu cầu được chứng minh bởi file scan thật bị thiếu text. Hai phương án cần thử trên corpus scan được phép: worker Tesseract cục bộ (có language data `vie`, chủ động CPU/RAM/queue) hoặc Cloud Vision OCR (có hỗ trợ tiếng Việt và luồng file OCR). Chưa benchmark độ đúng, giá hoặc latency của hai phương án. Tham khảo [Tesseract language data](https://tesseract-ocr.github.io/tessdoc/Data-Files), [Cloud Vision OCR](https://docs.cloud.google.com/vision/docs/ocr), [language support](https://docs.cloud.google.com/vision/docs/languages). Giữ thông báo không đọc được PDF ảnh cho đến khi triển khai và đánh giá OCR thật.

## Planning, action và bảo mật

**Passed local:** cảnh báo thiếu thời lượng, đánh dấu heuristic, kiểm tra overlap trong proposal theo timestamp có timezone; action server 14/14, calendar-action suite; xác nhận/schema/owner/idempotency, request cancellation và phục hồi lỗi qua fixture. Đồng thời chạy real RSA signature/claim tests cục bộ và source ownership/revision/injection guards.

**Not Tested hoặc Blocked:** chưa thực hiện đủ 15 kịch bản planning benchmark, chưa chứng minh dependency-aware scheduling, deadline feasibility, nghỉ ngơi hay thay đổi lịch theo nhiều ràng buộc. Validator bắt xung đột không đồng nghĩa planner đã tìm được lịch khác hợp lệ.

**Firestore E2E Blocked:** chưa ghi dữ liệu thử trên staging. Runner chuẩn bị có guard cấm project Production và hai Render host Production, yêu cầu hai token có staging audience/issuer/UID, xác thực trên hai backend trước khi ghi; upload/index/search/chat thật, pending confirmation, task create/readback, retry cùng key và cross-user deny. Cleanup kiểm tra owner và marker run trước khi xóa. Runner này là API smoke, chưa thay thế UI sync năm màn hình, toàn bộ fault injection hoặc toàn bộ 15 ca action. Không quét xóa vectors bằng admin; cần dọn vector staging theo run documentId, được báo rõ thay vì tuyên bố cleanup toàn bộ.

**Rules emulator Blocked:** Java hiện là 8, chưa có emulator chạy hoặc `@firebase/rules-unit-testing`. Runner 33 assertion chuẩn bị cho project `demo-tamcam-phase12`, chỉ nhận loopback host; chưa chạy assertions nên không ghi Passed. Firestore Rules không bị nới lỏng. Không kiểm thử phá hủy trên tài khoản người dùng thật.

Logging không thêm prompt/token/secret hoặc nội dung tài liệu vào telemetry. Build secret-format scan đạt nhưng không chứng minh mọi dạng secret đã được phát hiện. Phạm vi security là các ca đã chạy, không chứng nhận miễn nhiễm mọi prompt injection hay không còn lỗi bảo mật nghiêm trọng trên Production.

## Hồi quy cuối và trạng thái release

Evidence cuối: `artifacts/phase12.local/regression-1796562165002/report.json` và log từng suite.

| Kiểm tra | Trạng thái |
| --- | --- |
| Vite build, lint tập JS sửa, diff whitespace | Passed |
| Phase 11 deterministic regression | Passed — 63/63; giữ Expected Output |
| Backend regression | Passed — 72 tests, gồm 17 test Phase 12 mới |
| Context Phase 12, parser file thật, business JS/Python | Passed |
| Chat request lifecycle, action/calendar execution fixtures | Passed |
| Source guards, RSA/JWT, operational metrics/build secret scan | Passed trong phạm vi local |
| 150-case benchmark đầy đủ | Partially Completed — 80 nhãn route thực thi, còn executor/môi trường |
| 5-turn real OpenAI smoke | Partially Completed — transport/model thật, quality chưa được người chấm |
| Human review, long-conversation real LLM, broad reasoning | Human Review Pending / Not Tested |
| Staging integration, real vector RAG, Firestore API và UI smoke | Passed trong phạm vi đã chạy; local services + cloud staging, browser IPv4 |
| Rules emulator | Passed — 33 assertions |
| Hồi quy sau bổ sung staging | Passed — `regression-1796566261216/report.json`, backend 74 tests |
| Production deployment | Not Performed theo yêu cầu |

Không công bố TamCamAI đã đạt production readiness. Đã chứng minh dispatch/context selection, parser binary và kiểm tra nháp ở local; đã quan sát một chuỗi 5 lượt GPT-4o thật. Lượt bổ sung staging chứng minh semantic retrieval/canonical source trên TXT ingest thật và ghi/cập nhật xuyên UI trong một luồng desktop. Chưa chứng minh chất lượng tổng quát, broad citation accuracy, planning nhiều ràng buộc hoặc mọi luồng UI/network/deployment.

Trước release: reviewer hoàn thiện minh chứng và hai mục còn thiếu; chuẩn bị tập kiểm tra độc lập mới; hosting Node/FastAPI staging lâu dài nếu cần nghiệm thu deployment; mở rộng corpus RAG/action/UI/fault injection và đánh giá lại security/performance. Rules emulator và smoke hai tài khoản đã có bằng chứng đạt, không cần coi là chưa chạy. [Hướng dẫn chạy và điều kiện còn thiếu](TAMCAM_AI_CHAT_PHASE12_RUNBOOK.md).

## File thay đổi trong Phase 12

- Runtime: `ai-service/shared/routing-policy.json`; `ai-service/ai/{routing_policy,intent_detector,history_selection,reference_resolver,request_context,operational_metrics,orchestrator,action_validator,study_work_planner,response_generator}.py`; `ai-service/app.py`; `ai-service/services/document_evidence.py`.
- Browser logic: `src/utils/{intentRouting,chatRoutingPolicy,productivityContext}.js`; `src/pages/Chat/Chat.jsx`. Không sửa CSS/layout/UI.
- Extraction: `server/index.js`, chỉ đổi cách lấy text PDF trong Phase 12.
- Evaluation: `scripts/phase12_dataset.py`, `phase12_eval.py`, `phase12_documents.py`, `phase12-context-test.mjs`, `phase12-document-extraction.mjs`, `phase12-regression.mjs`, `phase12-staging.mjs`, `phase12-firestore-rules.mjs`, `phase12-retrieval-metrics.mjs`; `scripts/ai-quality-eval.mjs` ghi output riêng từng batch; `ai-service/tests/test_phase12_intelligence.py`; benchmark/corpus và `package.json` commands.
- Báo cáo Phase 12, runbook và desk review. Raw artifacts ở thư mục `.local`, không đưa key/token vào Git hoặc fixture.
- Bổ sung staging: `firebase.phase12.json`, `scripts/phase12-{provision-staging,run-staging-local,staging-browser,review-page,review-import}.mjs`, `scripts/phase12-fastapi-staging.py`, `src/firebase/firebase.js` cho cấu hình public staging tùy chọn; `services/firebase_auth.py` giới hạn chờ chứng thư và hai test mới. Không đổi default Firebase Production hoặc stylesheet.
