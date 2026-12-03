# Mục 6 — Kiểm thử bằng dịch vụ thật

Kết quả: **ĐẠT luồng kiểm thử tích hợp đã chọn**, ngày 03/12/2026,
17:53 giờ Việt Nam. Đây là kiểm thử mã hiện tại trên backend/frontend local,
kết nối OpenAI, Firebase Authentication và Firestore thật.
Frontend/backend trên Firebase Hosting/Render chưa được triển khai lại.

## Dịch vụ và bằng chứng

| Thành phần | Thực tế đã dùng |
| --- | --- |
| Chat AI | OpenAI `gpt-4o` |
| Embedding | OpenAI `text-embedding-3-small`, 1536 chiều |
| Truy xuất | Firestore native vector search, lọc theo userId và documentId |
| Đăng nhập | Tài khoản Firebase Auth thử tạm, ID token thật |
| Giao diện | Chrome riêng, React/Vite local, múi giờ Asia/Ho_Chi_Minh |

Lần API đạt: `tamcam-integration-36bd6c12-53f0-428e-9517-b7c2883e4c16`.
Lần trình duyệt đạt: `browser-28fc66ef-0eac-4ed0-bb62-aadb360b1bdc`.
Kết quả máy đọc được và ảnh nằm trong `artifacts/integration.local/`:

- `api-result.json`: success=true, semanticScore=0.6753, reranked score=0.7208.
- `browser-result.json`: success=true, semantic retrieval, tạo đúng một lịch.
- `cleanup-result.json`: success=true, không còn dữ liệu nghiệp vụ/tài khoản thử.
- `review.png`: modal duyệt trước khi lưu.
- `calendar.png`: lịch đã lưu hiển thị trên Calendar.

## API đã xác minh

1. API AI từ chối truy cập không có Firebase ID token.
2. Upload đi qua Node và FastAPI thật; lưu tài liệu thử vào Firestore.
3. Reindex bằng embedding thật; truy vấn bằng vector index thật.
4. Câu hỏi tiếng Việt nhận lại đúng mã xác minh ngẫu nhiên chỉ có trong tài liệu.
5. Câu hỏi không liên quan không qua ngưỡng bằng chứng.
6. Đề xuất lịch giữ nguyên ngày, giờ bắt đầu và kết thúc đã yêu cầu.
7. Chưa xác nhận: HTTP 409, không tạo lịch.
8. Sau xác nhận: tạo lịch, đọc lại để xác minh; gửi lại cùng khóa không tạo bản sao.
9. Firestore rules thật cho chủ sở hữu đọc lịch; đọc lịch có userId khác bị HTTP 403.

## Giao diện đã xác minh

Đăng nhập → xác nhận trạng thái chưa có công việc → upload tài liệu → index thật
→ câu hỏi đi qua `/api/documents/search` và `/chat` → đáp án đúng từ OpenAI.

Tạo đề xuất lịch → mở modal → kiểm tra ngày ISO đúng yêu cầu → hủy không ghi dữ liệu
→ mở lại/sửa → nhấn xác nhận hai lần → chỉ một lịch được tạo và xác minh
→ mở Calendar và nhìn thấy lịch. Không ghi nhận lỗi JavaScript chưa được bắt.

## Lỗi được phát hiện và sửa trong quá trình kiểm thử

- Câu hỏi tài liệu đăng nhập từng bị xử lý local trước khi gọi server RAG.
  Đã chuyển luồng này sang truy xuất server trước; logic local còn làm fallback.
- Yêu cầu một buổi ôn tập có ngày/giờ cụ thể từng bị đổi thành kế hoạch nhiều buổi.
  Đã ưu tiên slot cụ thể; ngày/giờ không hợp lệ yêu cầu làm rõ.
- Parser ngày trên frontend từng đọc một phần `YYYY-MM-DD` thành ngày/tháng.
  Đã nhận diện và kiểm tra ISO trước các định dạng ngày khác.
- Thiếu composite indexes khiến kiểm tra trùng lịch thất bại trên Firestore thật.
  Đã bổ sung cấu hình và chỉ mục cần thiết.
- Rules đang chạy thiếu quyền đọc `calendarEvents`; đã áp dụng bản sửa tối thiểu
  sau khi người dùng đồng ý rõ ràng.

Các kiểm tra hồi quy liên quan đạt: 9 bài Python; calendar utilities;
chat smoke; onboarding/notification tests; lint; production build.

## Thay đổi đã thực hiện trên cloud

Bổ sung bốn chỉ mục trong `firestore.indexes.json`:

- documentVectors: userId + embedding.
- documentVectors: userId + documentId + embedding.
- calendarEvents: userId + startDate.
- tasks: userId + createdAt giảm dần.

Rules triển khai chỉ thêm đoạn sau vào bản đang chạy, giữ nguyên các quyền cũ:

```text
match /calendarEvents/{eventId} {
  allow read: if ownsExisting();
}
```

Không triển khai toàn bộ bản `firestore.rules` local và không cập nhật Hosting/Render.
Đã đọc lại active rules để xác nhận khớp đúng bản sửa được duyệt.

## Dọn dữ liệu và phạm vi kết luận

Đã dọn tài liệu, vector, task/lịch, hội thoại, feedback, memory thử và tài khoản Auth
tạm; dừng các dịch vụ local, xóa credentials tạm. Kiểm tra độc lập sau chạy xác nhận
các collection nghiệp vụ của tài khoản thử đều còn 0 bản ghi. Audit/action logs
được giữ để truy vết thử nghiệm.

Đây là smoke test thật của một luồng tiếng Việt, chưa chứng minh chất lượng trên
toàn bộ tài liệu hoặc tải production. Một ca hỏi tiếng Việt trên tài liệu tiếng Anh
ngắn về mã ngẫu nhiên có cosine score khoảng 0.2302, dưới ngưỡng nên bị từ chối;
không hạ ngưỡng để ép ca đó thành công. Chất lượng hỏi chéo ngôn ngữ cần bộ đánh giá riêng.

Không mở rộng tính năng và không tách `Chat.jsx` trong đợt này. Các phần giao diện
phụ như mini calendar/ưu tiên/tiến độ trong sidebar chưa nằm trong phạm vi xác minh
dữ liệu thật của bài kiểm thử này.
