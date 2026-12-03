# Bản phát hành TamCamAI đã kiểm thử

## Mã nguồn

Chuẩn bị trên nhánh `codex/release-20261203`, từ main hiện tại trên GitHub.
Giữ thay đổi README mới nhất trên remote; đưa toàn bộ mã runtime đã kiểm thử vào
checkout riêng `.release.local`. Không đưa `.env`, credentials, artifacts thử,
node_modules hoặc dữ liệu người dùng lên GitHub.

## Dịch vụ đang chạy và đích triển khai

| Thành phần | Dịch vụ | URL |
| --- | --- | --- |
| Node | TamCamAI | https://tamcamai.onrender.com |
| AI | TamCamAI-1 | https://tamcamai-1.onrender.com |
| Frontend | Firebase Hosting tamcam---ai | https://tamcam---ai.web.app |

Node cần truy cập các utility dùng chung trong `src/`, nên cấu hình từ repo root:

```text
Root Directory: (để trống)
Build Command: npm ci --prefix server --omit=dev
Start Command: node server/index.js
Health Check Path: /
```

Python giữ cấu hình đang có:

```text
Root Directory: ai-service
Build Command: pip install -r requirements.txt
Start Command: python -m uvicorn app:app --host 0.0.0.0 --port $PORT
Health Check Path: /
```

Không thay plan Free, không tạo dịch vụ tính phí. Chỉ deploy Hosting sau khi hai
backend mới đã lên và vượt kiểm tra xác thực, upload, semantic Q&A, tạo lịch.

## Cấu hình cần bổ sung

Node hiện chỉ có AI_SERVICE_URL và CLIENT_ORIGINS; cần thêm:

```text
NODE_ENV=production
REQUIRE_FIREBASE_AUTH=true
FIREBASE_PROJECT_ID=tamcam---ai
RAG_EMBEDDING_PROVIDER=openai-compatible
RAG_EMBEDDING_BASE_URL=https://api.openai.com/v1
RAG_EMBEDDING_MODEL=text-embedding-3-small
RAG_EMBEDDING_DIMENSIONS=1536
RAG_VECTOR_STORE=firestore-native
RAG_EMBEDDING_API_KEY=<OpenAI key hiện có, không ghi vào Git>
FIREBASE_SERVICE_ACCOUNT_JSON=<credential server, không ghi vào Git>
```

Giữ nguyên provider Groq hiện có của dịch vụ AI trong lần triển khai đầu tiên;
thêm `FIREBASE_PROJECT_ID=tamcam---ai`. Xác minh provider bằng health probe sau deploy.

Nếu chưa có service account dùng cho backend, tạo riêng
`tamcam-render@tamcam---ai.iam.gserviceaccount.com`, chỉ cấp
`roles/datastore.user` trên project TamCamAI. Không cấp Owner/Editor. Credential
này chỉ dành cho backend Node trên Render, không đưa vào frontend.

Việc lưu OpenAI key và Firebase credential vào Render cần người dùng xác nhận rõ
trước khi truyền dữ liệu. Không in giá trị key ra terminal, báo cáo hoặc mã nguồn.

## Kiểm tra và quay lại phiên bản trước

- Kiểm tra bản cài sạch của Node và build frontend từ checkout phát hành.
- Kiểm tra các endpoint AI yêu cầu ID token.
- Chạy lại luồng thật với tài khoản thử riêng, dọn dữ liệu và tài khoản sau thử.
- Kiểm tra website public bằng Chrome riêng sau khi cập nhật Hosting.
- Nếu backend lỗi, giữ frontend cũ; dùng phiên deploy thành công trước trên Render.
  Node đang live ở commit `0d42bb7`, AI ở commit `3bd5e9d` tại thời điểm khảo sát.
