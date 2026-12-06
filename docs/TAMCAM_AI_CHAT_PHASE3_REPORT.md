# Phase 3 — Minh bạch nguồn gốc phản hồi

Ngày kiểm tra: 05/12/2026. Đã triển khai trong mã local; chưa deploy Firebase Hosting/Render hoặc gọi provider thật trong đợt này.

## Nhãn nguồn trên giao diện

| processingMode | Nhãn | Bằng chứng để gắn nhãn |
| --- | --- | --- |
| llm | AI phân tích | Provider đã trả nội dung thành công và nội dung cuối vẫn từ LLM |
| database_query | Dựa trên dữ liệu công việc | Nhánh đọc snapshot Firestore đã đồng bộ, memory server hoặc kết quả ghi/đọc lại đã xác minh |
| document_retrieval | Dựa trên tài liệu | Handler thực sự đọc nội dung tài liệu và có nguồn được ghi nhận; chỉ có tên file thì chưa đủ |
| local_rule | Tra cứu nhanh | Parser, guard, planner deterministic, lời chào hệ thống hoặc hướng dẫn bằng rule |
| hybrid | AI kết hợp dữ liệu cá nhân | LLM trả lời thành công và prompt thực sự có task, số liệu, lịch, memory được phép hoặc evidence tài liệu |
| fallback | Chế độ hỗ trợ cơ bản | Provider thất bại, repair không đạt, frontend thay nội dung bằng local hoặc chưa xác minh được kết quả thực thi |
| unknown | Nguồn chưa được ghi nhận | Hội thoại cũ thiếu provenance hoặc phản hồi không có bằng chứng đủ để xác nhận cơ chế |

Không suy nguồn từ `GENERAL_CONVERSATION`, `metadata.model` cũ, tên hàm Gemini, cấu hình OPENAI_MODEL hay số lượng tài liệu đang hiển thị. Rule FastAPI dùng task trong payload vẫn là local_rule; không tự nhận đã query database. Luồng thống kê frontend dùng snapshot thực đã đồng bộ mới được ghi database_query.

Groq trả lời thành công sau lỗi OpenAI vẫn là phản hồi LLM: nhãn AI phân tích/AI kết hợp dữ liệu cá nhân, provider/model cuối là Groq và fallbackReason=primary_provider_failed. Nhãn hỗ trợ cơ bản dành cho nội dung thay thế bằng local, không dùng để che việc chuyển sang LLM khác.

## Theo dõi nguồn qua các bước xử lý

- FastAPI tạo trace riêng theo request bằng ContextVar. Các adapter OpenAI/Groq ghi nhận từng lần gọi, trạng thái và thời gian; lấy model từ response provider khi có, không lấy một mutable last_used_model dùng chung để xác nhận nguồn cuối.
- Wrapper `/chat` bổ sung metadata sau khi handler thật chạy. Metadata tự khai trong JSON của LLM không quyết định provenance.
- Khi fact repair thất bại và thay answer bằng trích đoạn local: processingMode=fallback, provider/model cuối để trống, answerGeneratedByLlm=false. Các lần gọi trước vẫn nằm trong providerCalls dành cho kiểm tra kỹ thuật.
- Frontend thay reply yếu bằng local draft/document answer cũng thay metadata tương ứng, bỏ model và sources cũ. Upstream ghi lại nguồn đã xác nhận trước khi thay, không tiếp tục gắn nguồn LLM vào nội dung cuối.
- Câu hỏi kiến thức chung không còn tự mang taskSummary không liên quan vào prompt; nhãn hybrid phản ánh context cá nhân thực sự được đưa vào.
- Request ID frontend được truyền qua header X-TamCam-Request-Id và được backend phản hồi. Các lượt local cũng có ID của lượt xử lý để đối chiếu.

## Response contract

Giữ reply/answer, intent, suggestedTasks, structuredActions, calendarPlan và các field cũ; thêm metadata có phiên bản. `normalizeChatResponse` giữ nguyên các field mở rộng như taskId/updatedFields thay vì làm mất chúng khi chuẩn hóa.

Metadata sử dụng:

- provenanceVersion=1; messageId, conversationId, requestId, createdAt.
- processingMode và responseType: answer/action_proposal/action_result.
- provider/model của **nguồn tạo nội dung cuối**; để trống khi cuối cùng là rule/local/fallback.
- llmCalled cho biết đã có lần thử gọi provider; answerGeneratedByLlm xác nhận nội dung cuối vẫn do LLM tạo. Một request có thể có llmCalled=true nhưng answerGeneratedByLlm=false.
- sources: nguồn được đối chiếu với nội dung thực đã truy xuất; actions: mô tả trạng thái đề xuất hoặc kết quả.
- latencyMs; frontend giữ serverLatencyMs khi có để phân biệt thời gian server và toàn lượt.
- fallbackReason; providerCalls hoặc upstream để theo dõi nguồn trước khi thay nội dung.

Không lưu API key, token, prompt, raw provider error body vào trace mới. Model trong một attempt thất bại là model đã được yêu cầu, không phải bằng chứng provider đã tạo được câu trả lời. Chỉ attempt thành công được dùng để xác nhận model của nội dung LLM cuối.

## Bảo vệ khỏi tuyên bố sai năng lực

- Không lấy cấu hình GPT‑4o làm nguồn cho câu trả lời rule. Kể cả trong Developer Mode, metadata cũ chưa xác minh không được tự hiển thị như model thực đã dùng.
- Chỉ có metadata/tên file nhưng không có nội dung liên quan: trả giới hạn rõ ràng, không tuyên bố đã đọc file. Có guard cho trường hợp LLM tự tuyên bố đã đọc tài liệu khi không có evidence.
- Sources LLM trả về phải khớp citationId/tên file trong evidence. Thay tên file/page/line/URL mà model tự đưa ra bằng giá trị canonical từ evidence; loại citation không xác minh được. Không hiển thị sources cũ chưa được xác nhận như nguồn mới.
- `/chat` không ghi task/calendar. Draft luôn cần xác nhận; các câu “tôi đã tạo/lưu/cập nhật…” không có thực thi được thay bằng thông báo chưa ghi thay đổi. Khi thay toàn bộ answer như vậy, nguồn cũng chuyển fallback.
- Thông báo tạo/sửa/xóa thành công yêu cầu kết quả server `verified=true` và trạng thái thành công hợp lệ. `ok=true` hoặc status created một mình chưa đủ. Checklist fallback đã kiểm tra lỗi lưu, không luôn nói đã lưu; cập nhật tạm trên máy được nói rõ là chưa lưu vào tài khoản.
- Không thêm confidence MEDIUM mặc định nếu response không có. UI không render confidenceLevel như điểm đo; bỏ các dòng confidence không được đánh giá trong phần hiển thị hội thoại cũ, giữ nguyên dữ liệu lưu. Phần trăm nghiệp vụ hợp lệ như doanh thu tăng 20% vẫn được giữ.
- Lỗi người dùng nhận được là thông báo tiếng Việt ngắn gọn; không chèn endpoint, lệnh terminal, API key/project hay mã kỹ thuật vào tin nhắn thông thường.

## Developer Mode và hội thoại cũ

Thông thường chỉ hiển thị nhãn nguồn và phần Nguồn tham chiếu có thể mở xem tên file/trang/dòng. Không hiển thị intent kỹ thuật, provider/model, requestId hoặc fallbackReason trên hàng nhãn.

Thông tin kỹ thuật được bật có chủ đích khi chạy dev với `VITE_CHAT_DEVELOPER_MODE=true`. Điều kiện `import.meta.env.DEV` ngăn vô tình bật panel này trong production build. Panel không cấp thêm quyền API và không chứa credential.

Hội thoại cũ vẫn mở và giữ nội dung/ID cũ. Không backfill nguồn dựa trên suy đoán; hiển thị Nguồn chưa được ghi nhận. Khi thêm tin mới, metadata phiên bản mới chỉ được gắn cho tin mới. Bộ lọc confidence là thay đổi hiển thị, không viết lại lịch sử.

## Kiểm thử

- `npm run test:ai-chat-provenance`: hợp đồng provenance, yêu cầu call thành công, thay nguồn, hội thoại cũ, guard thông báo thực thi, render ChatMessages thật, nhãn tiếng Việt, source đã xác minh, Developer Mode và request ID qua chat API client với transport mock.
- Python `tests/test_response_provenance.py`: 12 tests — rule không quảng cáo GPT‑4o, model thực từ adapter với HTTP mock, hybrid, OpenAI lỗi/Groq thành công, toàn bộ provider lỗi, local thay sau repair, chống nguồn giả, thiếu nội dung file, chống tuyên bố đã đọc/đã tạo, draft chưa lưu và tách trace giữa hai thread.
- Hồi quy: action review UX, Calendar UI, sáu câu hỏi nghiệp vụ Phase 2; lint các file thay đổi và Vite build.

Các bài trên dùng fixture/provider/HTTP mock, không tiêu tốn API và không ghi dữ liệu Production. Chúng chứng minh đường đi và metadata trong mã kiểm thử, không thay thế việc đối chiếu log của một request dịch vụ thật sau deploy. Luồng kiểm thử upload → hỏi đáp → duyệt → lưu lịch với embedding thật vẫn phải được xác minh riêng.

Các mục ngoài Phase 3 chưa được tuyên bố đã xử lý: chiến lược timeout/retry tổng thể, tách Chat.jsx và yêu cầu review mọi mutation fallback. Đợt này sửa tính trung thực của thông báo thực thi; không coi đó là bằng chứng toàn bộ luồng xác nhận đã được tái thiết kế.
