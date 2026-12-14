# Production promotion — 07/12/2026

Theo yêu cầu deploy web thật, đã phát hành đúng nguồn staging `c2decbe881110400728eccbb7355a84f82390711` lên **https://tamcam---ai.web.app**. Giữ UI hồng, bản sửa bố cục Calendar và GPT-4o. Không chuyển tài khoản/dữ liệu staging vào Production, không đổi key/backend environment và không deploy Firestore Rules hoặc indexes.

## Phiên bản đang chạy

| Thành phần | Bằng chứng |
| --- | --- |
| Nhánh release | `codex/release-20261203`, fast-forward từ `f2f6e7d` đến `c2decbe` |
| FastAPI | `srv-d9j37dsm0tmc73abl230`, deploy `dep-dcb5ocsipgvc73b4ou8g`, Live |
| Node | `srv-d9j357navr4c73bp6svg`, deploy `dep-dcb5ocsipgvc73b4ou00`, Live |
| Firebase Hosting | `tamcam---ai`, deploy thành công; HTML public khớp SHA-256 của bundle đã chuẩn bị |

Push release tự kích hoạt Render; không trigger thêm deploy trùng. Chỉ phát hành Hosting sau khi cả hai backend báo Live đúng commit. Bundle guard xác nhận đúng Firebase/API Production, không chứa URL staging, provider key hoặc private key. HTML public trả 200 và khớp SHA-256 `ad4f219d953518be6b0384734c64ac25e2a588daf5a3af06ce7638361fb262f7`.

## Kiểm tra sau deploy

9 kiểm tra ứng dụng trong smoke bằng tài khoản thử tạm đã đạt: Node/FastAPI authenticated health, từ chối thiếu token và giả userId, login browser, GPT-4o thật, knowledge response không đề xuất ghi dữ liệu, giữ phiên qua điều hướng/reload, không request staging hoặc browser script error. Model trả về `gpt-4o-2024-08-06`, processing mode `llm`. Không tạo/sửa công việc, lịch hoặc tài liệu để kiểm thử Production; không dùng dữ liệu của tài khoản người dùng thật.

Metadata health Production xác nhận cấu hình `text-embedding-3-small`, 1536 dimensions, semantic mode và Firestore native vector index sẵn sàng. Đây là kiểm tra cấu hình; pipeline RAG ghi dữ liệu thật đã được kiểm tra riêng trên staging, không lặp corpus/benchmark trên Production.

Raw smoke `smoke-1796627733855/report.json` giữ nguyên trạng thái Failed vì cleanup client gặp quyền bị từ chối khi query `chatFeedback`, sau khi các kiểm tra ứng dụng đã qua. Hai check health trong raw report ghi HTTP 200 thay vì nhãn Passed do tên field bị trùng; helper đã sửa cho lần sau, không sửa raw bằng chứng hoặc gọi LLM lại chỉ để làm đẹp report.

Cleanup được khôi phục bằng quyền người triển khai, lọc đúng marker email và cửa sổ tạo của run, kiểm tra UID trước mọi thao tác. Tài khoản thử đã xóa và xác nhận không còn; conversation đã dọn, số task/calendarEvent/document của UID thử bằng 0. Không quét xóa dữ liệu người dùng khác. Tổng hợp cuối: `artifacts/production-phase12-20261207.local/final-report.json`; raw smoke và cleanup recovery vẫn giữ riêng.

## Hạn chế hiện có

Rules Production khác Rules staging và chưa có quyền client cho collection `chatFeedback`; nút đánh giá chat chưa lưu được phản hồi. Không tự nới Rules để làm cleanup hoặc che lỗi này. Calendar Event Dialog hiện dùng backend action đã xác thực, nên rule calendar read-only phía client không tự đồng nghĩa thao tác Calendar qua backend bị chặn.

Deployment smoke không xác nhận mọi chức năng, mọi viewport hoặc toàn benchmark AI đã đạt. Human Evaluation vẫn cần bổ sung các mục/minh chứng đã báo. Đã deploy không đồng nghĩa đã chứng nhận production readiness toàn hệ thống.

## Rollback đã ghi nhận

- Hosting version trước: `sites/tamcam---ai/versions/120f2e05f97c5069`.
- Node deploy trước: `dep-dcahqlss728c73903m4g`.
- FastAPI deploy trước: `dep-dcahct4ipgvc73ad05ng`.

Không thực hiện rollback vì các kiểm tra hoạt động ứng dụng đạt. Dữ liệu rollback, Hosting verification, bundle checks, raw smoke và cleanup recovery ở `artifacts/production-phase12-20261207.local/`, được ignore khỏi Git. Workspace chính và các thay đổi chưa commit của người dùng được giữ nguyên.
