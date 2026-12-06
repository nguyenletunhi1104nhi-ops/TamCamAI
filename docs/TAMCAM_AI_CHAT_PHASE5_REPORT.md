# Phase 5 — RAG và nguồn tài liệu

Ngày: 06/12/2026. Phạm vi: mã nguồn local. Chưa deploy hoặc kiểm chứng lại cấu hình production.

## Kết luận audit

Hệ thống đã có pipeline RAG, không chỉ gắn toàn bộ file vào prompt. Chế độ semantic thực sự phụ thuộc cấu hình embedding và index đang chạy; local-hash/lexical là chế độ suy giảm, không được coi là bằng chứng đã gọi embedding OpenAI.

| Bước | Mã nguồn và hành vi hiện tại | Giới hạn |
| --- | --- | --- |
| Ingestion | `server/index.js`: endpoint `/api/analyze-document`, Firebase token, multer memory, giới hạn 10 MB. Chat có chế độ extract, sau đó lưu documents và yêu cầu reindex. Upload thông thường lưu qua AnalysisResult. | File nhị phân gốc không được lưu để mở lại. |
| Extraction | Text/JSON/HTML/RTF, CSV/XLS/XLSX, DOCX qua mammoth, PPTX qua XML, PDF qua pdf-parse. | PDF chỉ lấy text; không có OCR. File dạng ảnh không được xem là đã đọc nội dung. |
| Chunking | `documentIntelligence.js`: chia theo cấu trúc/dòng, block khoảng 2.200 ký tự, tối đa 48 chunk; ID gắn source hash, heading và lineStart. | Không có overlap; tài liệu dài có thể vượt phạm vi 48 chunk. Số dòng thuộc văn bản đã chuẩn hóa, không phải vị trí chính xác trên file gốc. `page` hiện null. |
| Embedding | Ban đầu có hash vector. Reindex dùng `embeddingProvider.js`: OpenAI-compatible khi cấu hình đầy đủ; thiếu cấu hình dùng hash và nhãn degraded_lexical. | Kiểm thử semantic hiện có dùng mock embedding; không chứng minh chất lượng embedding production. |
| Vector search | `vectorStore.js`: mặc định Firestore native vector, có tùy chọn scan và memory cho môi trường phù hợp. Query vector, cosine, rerank lexical, ngưỡng evidence. | Không thêm vector database mới. Query vector giới hạn tập documentIds; không đảm bảo tìm khắp toàn bộ kho tài liệu lớn. |
| Filtering | Token → UID server → documents của người dùng → vector theo UID/documentId. Phase 5 bổ sung đối chiếu chủ sở hữu/phiên bản/chunk với documents hiện tại. | Vector mồ côi không còn đủ để làm bằng chứng. |
| Context | Chat lấy tối đa 6 đoạn; selector và FastAPI giới hạn tổng context 18 KB, mỗi đoạn 1.000 ký tự. FastAPI kiểm chứng tối đa 3 tài liệu/lượt. | Giới hạn theo byte bảo thủ, không phải tokenizer riêng của model; câu trả lời không đồng nghĩa đã đọc toàn bộ file. |
| Citation | `response_metadata.py`: chỉ chấp nhận nguồn khớp evidence, loại citation ID không có thật. Phase 5 giữ documentId/chunkId/hash/heading/type/excerpt xuyên pipeline. | Khớp nguồn không tự chứng minh mọi phát biểu của model đều được nguồn hỗ trợ; chưa có đánh giá entailment đầy đủ. |

## Những thay đổi đã thực hiện

### Nguồn có thể mở xem

- Source Card thu gọn dưới câu trả lời, mở rộng theo yêu cầu; dùng nền trung tính và nhấn hồng nhẹ. Không tự tải mọi đoạn trích khi render lịch sử.
- Marker thực tế như `[S1]` trong câu trả lời trở thành nút mở đúng nguồn. Marker chưa được xác minh không được biến thành liên kết. Không tự chèn marker vào câu mà AI chưa trích dẫn.
- Hiện tên tài liệu, loại tài liệu, heading, đoạn trích, trang/dòng khi dữ liệu thực sự có. Các loại tài liệu thông dụng dùng nhãn tiếng Việt.
- Nguồn cũ thiếu documentId/chunkId vẫn giữ thông tin lịch sử, nhưng không dùng đoạn trích cache để giả vờ đã kiểm chứng. Có hướng dẫn hỏi lại.
- Có loading, lỗi, thử tải lại, trạng thái tài liệu đổi phiên bản/mất quyền. Đóng nguồn, đổi tài khoản hoặc unmount hủy request và bỏ kết quả cũ.

### Quyền truy cập và tính toàn vẹn

- `/api/documents/source` yêu cầu Firebase token, đọc lại tài liệu và kiểm tra UID; không tin tên file, excerpt, URL hay số trang do client/model gửi.
- Không tồn tại và không có quyền đều trả cùng thông báo 404. Phản hồi đặt `Cache-Control: private, no-store`. Lỗi server không trả raw document/provider error.
- Kết quả search/answer chỉ truy vấn vector trong danh sách tài liệu còn được phép đọc; sau đó đối chiếu lại chunk/hash, thay text từ vector bằng text canonical trong documents. Không trả embedding trong kết quả này.
- FastAPI `/chat` không tin relevantContext do client tự khai. Nó đọc lại chunk bằng Firestore REST với Firebase ID token của chính người dùng, kiểm tra owner, rồi dựng lại tên/đoạn/vị trí nguồn. Không thêm service-account key vào FastAPI. [Firebase xác nhận REST với Firebase ID token áp dụng Security Rules](https://firebase.google.com/docs/firestore/use-rest-api).
- Dùng host Firestore cố định, không theo redirect, có timeout, giới hạn số tài liệu và không cache xuyên tài khoản. Lỗi xác minh nguồn dừng luồng thay vì dùng excerpt chưa kiểm chứng.

### Tài liệu là dữ liệu không đáng tin cậy

- Evidence trong prompt được serialize JSON và gắn nhãn dữ liệu không đáng tin cậy. Prompt yêu cầu bỏ qua lệnh đổi vai trò, lấy bí mật hoặc thay đổi dữ liệu nằm trong tài liệu.
- Có guard xác định ở response boundary: câu hỏi đọc/tóm tắt tài liệu không được phát sinh task/calendar/action/memory proposal từ đầu ra model. Quyền đề xuất hành động phải đến từ yêu cầu hiện tại của người dùng.
- `/chat` không ghi công việc hoặc lịch; thao tác ghi vẫn qua bước xem/xác nhận và kết quả thực thi đã kiểm chứng. Prompt filtering không được coi là bảo đảm model miễn nhiễm mọi injection.
- Gỡ log toàn bộ AI analysis/raw document response ở Node, FastAPI và các màn hình upload/analysis. Giữ thông tin vận hành không chứa nội dung tài liệu.
- File không hỗ trợ hoặc không trích được text trả 422; không đưa dòng mô tả file/slide vào index như nội dung tài liệu.

## Kiểm thử

- `npm run test:rag-sources`: source handler, không đọc chéo tài khoản, deleted/reassigned/stale vectors, chunk giả, hash cũ, legacy, lỗi an toàn và extraction không tạo bằng chứng thay thế.
- `npm run test:rag-sources-ui`: Chrome headless với component/API client/CSS thật, transport và danh tính giả lập; 320/390/768/1440px, marker mở nguồn, trang có/không có, không tràn ngang, escape HTML, mất quyền, retry, revision thay đổi, đăng xuất khi đang tải. Ảnh tại `artifacts/phase5-source-preview.local/` đã được xem lại.
- 33 Python tests đạt, gồm 9 kiểm thử mới cho xác minh evidence/REST/ownership/injection boundary và hồi quy provenance/context/timezone/calendar. Bộ discover toàn bộ đã dừng khi nhánh auth test không hoàn tất; không báo toàn bộ suite đạt.
- Hồi quy JavaScript: provenance, business, request lifecycle, action review và document-rag đạt. Semantic evaluation chạy với mock như trước; không diễn giải số đo thành chất lượng production.
- Production build và ESLint tập file thay đổi được kiểm tra riêng. Không triển khai hoặc gọi embedding/LLM production để suy đoán kết quả.

## Phần chưa thể cung cấp từ dữ liệu hiện có

**Mở file gốc:** hiện chỉ có văn bản/chunk và metadata, không có file gốc hoặc URL/storage path được quản lý. Source Preview nói rõ điều này; không tạo liên kết giả hoặc dùng URL do model sinh. Muốn mở PDF tại đúng trang cần bổ sung lưu file gốc có kiểm soát truy cập và giữ page map từ extraction; đó là phần tiếp theo, không dựng thêm module lưu trữ trong đợt này.

**OCR và bao phủ tài liệu dài:** chưa triển khai OCR. Giới hạn chunk và phạm vi documentIds vẫn cần cân nhắc khi mở rộng kho tài liệu. Cần kiểm thử dịch vụ thật upload → truy xuất → câu trả lời → nguồn → duyệt/tạo lịch trước khi kết luận production sẵn sàng.

Khi triển khai, cần đồng bộ Node, FastAPI và frontend: Node bổ sung source endpoint, FastAPI yêu cầu ID nguồn hợp lệ, frontend truyền các ID đó. Không triển khai riêng một tầng rồi coi phần tích hợp đã hoàn tất.
