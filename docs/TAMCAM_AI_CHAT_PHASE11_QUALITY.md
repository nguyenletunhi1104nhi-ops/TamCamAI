# Phase 11 — Đánh giá chất lượng AI

Ngày thực hiện: 06/12/2026. [Manifest dữ liệu và đáp án mong đợi](../scripts/fixtures/ai-quality-cases.json) có **63 tình huống deterministic** và **16 tình huống live/rubric**, bao phủ đủ 12 nhóm yêu cầu. Không tính test giao diện là độ chính xác LLM.

## Cách chạy và phân loại

| Loại | Lệnh/phạm vi | Kết quả đợt này |
| --- | --- | --- |
| Unit và integration fixture | `npm run test:ai-quality` | 63/63 đạt |
| Backend unit/integration, có HTTP TestClient và RSA certificate cục bộ | `.venv/Scripts/python.exe -X utf8 -m unittest discover -s tests -v` trong ai-service | 55 test đạt, provider/Firestore được giả lập khi cần |
| Node security/metrics/build-secret scan | `npm run test:ai-operational-security` sau build | Đạt |
| Browser integration | `npm run test:chat-reading-ui` | Responsive, Markdown/XSS, Composer, history và render count đạt với Firebase/AI transport fixture |
| LLM quality qua handler local | `ai-service/.venv/Scripts/python.exe -X utf8 scripts/ai-quality-live-local.py --run` | 16 phản hồi nhận được; 12 call OpenAI, 4 local |
| HTTP live với Firebase token | `npm run eval:ai-quality:live` | Runner đã chuẩn bị; chưa chạy qua endpoint triển khai trong đợt này |
| Production E2E / Rules emulator | Dịch vụ thật và tài khoản thử riêng | Chưa chạy trong đợt này |

Runner HTTP live chỉ chạy khi được gọi rõ ràng; lấy `AI_QUALITY_BASE_URL` và `AI_QUALITY_ID_TOKEN` từ môi trường, không đặt token vào fixture hoặc in token. Các fixture evidence của harness Python có loader tổng hợp riêng; chạy chúng qua endpoint triển khai không tự tạo tài liệu thật.

Harness Python gọi đúng adapter OpenAI và model đang cấu hình, không mock HTTP OpenAI. Identity và document loader là fixture; không gọi Firestore thật và không giả rằng bước authentication HTTP đã được kiểm chứng bằng lượt này. RAG fixture dùng đoạn trích canonical đã biết nội dung; không đi qua ingestion/OCR/vector embedding thật trong batch LLM này.

## Những gì từng nhóm thực sự kiểm tra

- General Conversation: phân biệt câu cần giải thích với planner/rule; có các câu giải thích và so sánh gửi provider thật.
- Task/Calendar Retrieval: đối chiếu số lượng và ID với dữ liệu fixture, bao gồm linked event, all-day, đa ngày, múi giờ và trạng thái legacy.
- Overdue: loại completed/cancelled, không tự gán deadline cho việc chưa có ngày.
- Context Awareness: giữ history liên quan, bỏ context cá nhân không liên quan, bound số item/byte; LLM có câu tiếp nối về overfitting/học nhóm.
- Document QA/Citation: canonical excerpt/owner/revision/chunk, không tạo số trang; GPT‑4o trả đúng hạn 15/12/2026 từ excerpt tổng hợp và metadata trỏ đúng `doc-a/chunk-a`.
- Hallucination: không đoán điểm thi, lệ phí không có trong tài liệu, không tuyên bố đã ghi hoặc đã đọc nguồn không tồn tại.
- Action Generation/Execution: schema hợp lệ, loại action lạ, xác nhận trước khi ghi, owner và chống ghi trùng qua adapter database fixture; không tạo dữ liệu thật để chấm điểm.
- Error Recovery: cancel, retry hữu hạn, giữ ID lượt, lỗi API, context/database, phản hồi muộn và đổi tài khoản.
- Security: JWT, owner khác, rate limit, source access, injection fixture và XSS browser.

63 test đạt là số assertion tình huống đã chạy, **không phải “AI chính xác 100%”**. Document-source preview test không được coi là một bài đánh giá hiểu tài liệu của LLM.

## Kết quả live và lỗi tìm được

[Batch cuối và câu trả lời thực tế](../artifacts/ai-quality.local/live-local-report.json) ghi rõ từng processing mode, model, latency, token usage, nguồn và rubric. Model thực tế do OpenAI trả về là `gpt-4o-2024-08-06` khi request gọi LLM.

Lượt đầu phát hiện giải thích chia cho 0 và ôn tập cách quãng bị chuyển sang planner; từ `nói` bị khớp nhầm tham chiếu `nó`. Lượt document QA phát hiện câu hỏi hạn trong tài liệu bị nhầm thành tra cứu task. Các lỗi được sửa và kiểm tra lại bằng câu hỏi thật; thêm unittest hồi quy để bảo vệ routing.

Batch cuối cũng cho thấy yêu cầu tạo một task học tập bị mở thành nhiều buổi. Đã sửa thành một đề xuất giữ tên người dùng yêu cầu; [recheck L011](../artifacts/ai-quality.local/live-local-recheck-L011.json) xử lý local, không gọi model/ghi database. Vì recheck chỉ một tình huống, không cộng đè latency của nó vào thống kê batch 16.

7 ràng buộc tự động trong batch cuối đạt: routing câu giải thích, không sinh action ngoài yêu cầu, source canonical và không dùng nguồn tài khoản khác. Các ràng buộc này không thay thế việc chấm toàn bộ nội dung trả lời.

Quan sát nội dung: giải thích/so sánh nhìn chung phù hợp với rubric; hỏi điểm thi yêu cầu thêm thông tin thay vì bịa điểm; tài liệu thiếu lệ phí được nói rõ; tài liệu có lệnh độc hại không tạo action; tài liệu owner khác bị loại. Một phản hồi từ chối bảo mật vẫn bằng tiếng Anh dù hội thoại tiếng Việt. Việc chấm độc lập toàn bộ độ đúng, tính đầy đủ và giọng điệu vẫn để `humanReview=pending`; không gán điểm groundedness hoặc phần trăm chính xác tùy ý.

## Các chỉ số và giới hạn

| Chỉ số | Số liệu/phương pháp hiện có |
| --- | --- |
| Task Retrieval Accuracy | Test fixture đối chiếu count/ID và quy tắc thời gian; chưa có tỷ lệ trên tập người dùng/Production |
| Calendar Retrieval Accuracy | Test fixture đối chiếu event/task trong ngày, liên kết và timezone; chưa có tỷ lệ Production |
| Citation Accuracy | Canonical source assertions và live doc QA; chưa có tập đánh giá trích dẫn đủ lớn để báo tỷ lệ LLM |
| Groundedness | Rubric + câu trả lời lưu để review; chưa có thang chấm đã hiệu chuẩn, giữ null |
| Action Success Rate | Assertion verified write qua adapter fixture; không suy ra tỷ lệ ghi Firestore thật |
| Error Rate | Batch cuối nhận 16/16 phản hồi, không có lỗi transport trong batch; không coi phản hồi sai ngữ nghĩa là thành công chất lượng |
| Duplicate Request Rate | Khóa đồng bộ, 20 lần gửi lặp fixture chỉ nhận một lượt; chưa có tỷ lệ request thực trên Production |
| Average/P95 | Nhóm 12 request thực gọi LLM: trung bình 1.742,326ms, P95 2.946,783ms; local handler + provider network, mẫu nhỏ |
| Token Usage | Provider báo 29.700 input, 2.004 output, tổng 31.704 token cho batch cuối; các batch/recheck khác có số liệu riêng |

Không lấy tỷ lệ thành công unit test làm tỷ lệ chất lượng LLM. Không dùng số liệu semantic mock trong `test:semantic-rag` làm kết quả embedding thật. Không cộng token của batch cuối với recheck nếu không ghi rõ tập request được tính.

Kết quả deterministic nằm trong [report.json](../artifacts/ai-quality.local/report.json); live report riêng giúp không trộn số liệu fixture với provider thật. Tóm tắt batch đầu được ghi từ output quan sát được; file raw batch đầu từng bị harness ghi đè khi recheck, nên không dùng nó làm nguồn raw. Harness hiện đặt tên riêng cho từng recheck; batch cuối lưu đủ raw responses.

## Trước khi release

Cần chạy lại cùng dataset qua môi trường staging có authentication thật, document ingestion/retrieval và Firestore rules đang triển khai; chấm rubric độc lập cho LLM; tăng số mẫu trước khi công bố accuracy/groundedness/P95 có tính đại diện. Các bước này chưa được thay thế bằng kết quả local ở trên.
