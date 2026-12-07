# TamCam AI — Public staging

Bàn giao và kiểm tra ngày 07/12/2026, Asia/Ho_Chi_Minh. **Đã deploy staging; không deploy Production.** Đây là kết quả triển khai và smoke test, không phải chứng nhận Phase 12 đạt mọi tiêu chí chất lượng.

## Địa chỉ

- Ứng dụng: https://tamcam-ai-staging-20261206.web.app
- Node API: https://tamcam-staging-api-20261206.onrender.com
- FastAPI: https://tamcam-staging-ai-20261206.onrender.com
- Firebase: https://console.firebase.google.com/project/tamcam-ai-staging-20261206/overview

Staging sử dụng tài khoản riêng. Chọn Đăng ký để tạo tài khoản thử; tài khoản/dữ liệu Production không được sao chép. Hai backend sử dụng Render Free tại Singapore. Dịch vụ có thể ngủ khi không có truy cập và cần thời gian khởi động lại, theo [giới hạn Render Free](https://render.com/docs/free).

## Nguồn và cấu hình

Nhánh `codex/staging-20261206` được tạo từ release `f2f6e7d5486dd65244916fa5d5819c41556da2d2`. Giữ giao diện hồng và bản sửa bố cục Calendar của release này; chỉ đưa các thay đổi logic AI/Firebase Phase 12 cần thiết vào frontend. Không đưa những thay đổi thiết kế khác còn trong workspace lên staging.

Backend chạy commit `11b0aca72b02afb23f9013f7e4e797b9eb34b03e`. Commit bổ sung frontend/parser URL trung tính và công cụ deploy: `62fac64` trên cùng nhánh. Thay đổi sau không sửa mã runtime backend, nên không tạo thêm deploy backend chỉ để cập nhật file kiểm thử.

| Dịch vụ | Service ID | Deploy ID | Trạng thái xác minh |
| --- | --- | --- | --- |
| FastAPI | `srv-dcan3ttg1s2s73bmp400` | `dep-dcan3ulg1s2s73bmp6s0` | Live, API và browser requests đạt |
| Node | `srv-dcan4drrjlhs73aj45o0` | `dep-dcan4ebrjlhs73aj47jg` | Live, Firestore/RAG/action requests đạt |

Hai dịch vụ mới có auto-deploy Off để các push tiếp theo không tự đổi staging đang nghiệm thu. Frontend deploy qua `firebase.staging.json`, luôn chỉ rõ project/site staging; không đổi `.firebaserc` mặc định Production. Render dùng TCP health checks mặc định; kiểm thử sau deploy gọi thêm HTTP thật, không coi TCP Live là đã chứng minh provider/Firestore hoạt động.

Provider giữ `openai`, `gpt-4o`, embedding `text-embedding-3-small` 1536 dimensions, Firestore native vector search. API và frontend xác thực đúng Firebase staging audience/issuer. CORS giới hạn hai domain Hosting staging. Service account riêng `tamcam-staging-node` chỉ có `roles/datastore.user` trên project staging; không cấp quyền vào Production. Key backend không được đưa vào Git hoặc frontend.

Bundle checks sau build đạt: đúng project và hai URL staging; không chứa backend/Firebase Production, OpenAI key hoặc private key. Evidence: `artifacts/staging-deploy.local/bundle-check.json`. Domain Production cũ trong URL validator Markdown được thay bằng base `.invalid` trung tính, không thay cách hiển thị hay cho phép script/HTML. Script hosting mới dừng trước deploy nếu build hoặc bundle checks không đạt.

## Kiểm thử thực tế

**API: 9 nhóm đạt** trên cả hai backend public. Hai Firebase Auth accounts mới được tạo cho mỗi run, không dùng dữ liệu người dùng thật.

- Upload/extract TXT tổng hợp, lưu document/chunk theo owner.
- Embedding thật, semantic retrieval thật và GPT-4o trả đúng hạn trong nguồn.
- Source Preview canonical và từ chối tài khoản khác mở/đọc nguồn.
- Bắt buộc xác nhận trước khi ghi; tạo task, readback, lặp xác nhận không tạo trùng; wrong-owner deny.
- Cập nhật hạn, hoàn thành với `completedAt` thực; tạo lịch/readback/idempotency và wrong-owner deny.

Evidence: `artifacts/phase12.local/phase12-72c4df2e-5188-422f-a3fe-2e8e3f2d31d2/staging-report.json`. Artifact ghi Partially Completed vì smoke này không thay thế toàn bộ benchmark, dù cả 9 nhóm đã chạy đều đạt.

**Browser: 12 bước đạt** qua public Hosting và public Render, viewport 1440×1000. Login → upload TXT thật → embedding → hỏi tài liệu/GPT-4o thật → mở nguồn → từ chối proposal không ghi → double confirm tạo một task → Dashboard/Task List/Calendar thấy task → Task Detail ghi completedAt → Dashboard/Analytics cập nhật → Chat tra cứu số hoàn thành đúng theo business handler dùng chung.

Evidence: `artifacts/staging-phase12.local/browser-1796622619575/report.json` và `final.png`; cleanup: `artifacts/staging-deploy.local/verify-1796622615387/report.json`. Provider/model của lượt QA được ghi từ metadata thực trong `modelEvidence`; câu đếm công việc cuối không bị gắn nhãn là GPT-4o.

Lượt browser public đầu dừng ở probe kết nối backend 5 giây, trước khi mở Chat; không phải bằng chứng lỗi điều hướng. Giữ artifact `browser-1796567893812` và cleanup `verify-1796567865867`. Readiness probe public trong harness sau đó được đổi thành 60 giây để chờ cold start; timeout request của ứng dụng không đổi. Lượt chạy lại đạt, không giả lập phản hồi hoặc chấp nhận fallback thay GPT-4o. Không sử dụng profile IPv4 local cho backend Render.

Cả hai run đều báo dọn thành công hai accounts và record/vectors/action logs/conversation thuộc đúng UID mới tạo. Không quét database hoặc xóa dữ liệu người dùng khác. Các URL frontend `/chat` và hai backend `/` đều được kiểm tra trả HTTP 200; thời gian từng probe không được dùng làm average/P95 tổng quát.

## Phạm vi còn lại

Không kết luận full benchmark/quality đạt: Human Evaluation vẫn thiếu hai mục và phần minh chứng; chưa triển khai OCR hoặc original-file storage; broad RAG/planning/security/performance và mọi viewport không được chứng minh bằng smoke này. Các dependency findings trong báo cáo Phase 12 chưa được tự nâng cấp cưỡng bức. Không merge staging vào release Production.

Production vẫn giữ deploy FastAPI `dep-dcahct4ipgvc73ad05ng` và Node `dep-dcahqlss728c73903m4g` trên nhánh release cũ. Không gọi thao tác deploy/update environment cho hai dịch vụ đó trong lần này.

Tái kiểm tra public staging:

```powershell
node scripts/verify-staging-deploy.mjs
# Nếu API smoke đã đạt, chỉ chạy lại browser để tránh lặp call trả phí:
node scripts/verify-staging-deploy.mjs --browser-only
```

Runner cần public web config staging và credential staging local trong thư mục ignored; không commit các file đó. Hosting release dùng `node scripts/deploy-staging-hosting.mjs`, với checkout staging và cấu hình public đã chuẩn bị. Raw artifacts `.local` không nằm trong Git.
