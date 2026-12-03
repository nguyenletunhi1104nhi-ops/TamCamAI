# Kiểm thử với dịch vụ thật

Luồng API và Chrome đã đạt với dịch vụ thật ngày 03/12/2026.
Xem [báo cáo kết quả và phạm vi xác minh](TAMCAM_REAL_SERVICE_TEST_REPORT.md).

## Chạy bằng phiên Firebase CLI hiện có

Có thể dùng `firebase login` đang hoạt động thay vì tạo service-account key.
Máy cần Firebase CLI, Python virtualenv trong `ai-service/.venv`, Chrome và
`OPENAI_API_KEY` hoạt động trong `ai-service/.env`.

```powershell
npm install
$env:INTEGRATION_BROWSER = "1"
npm run test:integration:local
```

Runner chờ các index trong `firestore.indexes.json` ở trạng thái READY, khởi động
Node/FastAPI/Vite trên cổng local riêng, dùng OpenAI `text-embedding-3-small`
(1536 chiều), và tạo tài khoản Firebase thử tạm. Nó dùng chứng thực ADC tạm
từ phiên Firebase CLI; khóa/token không được ghi vào source hoặc in ra terminal.
Nếu Firebase CLI nằm ngoài vị trí npm mặc định, đặt `FIREBASE_CLI_LIB` tới thư mục
`firebase-tools/lib`. Có thể đặt `PLAYWRIGHT_EXECUTABLE_PATH` nếu Chrome nằm nơi khác.

Bật `INTEGRATION_BROWSER=1` để kiểm tra thêm đăng nhập, upload, semantic Q&A,
modal duyệt, hủy không ghi dữ liệu, xác nhận hai lần và hiển thị Calendar trong
một Chrome context riêng. Ảnh và kết quả nằm trong `artifacts/integration.local/`
(được Git bỏ qua). Runner dừng backend local, xóa tài khoản thử và credentials tạm
sau khi chạy; dữ liệu thử được dọn bởi các bài kiểm tra, audit logs được giữ lại.

Chạy này xác minh mã local với dịch vụ cloud thật; không tự deploy frontend,
backend hoặc Firestore rules. Chỉ mục cần được bổ sung trước bằng cấu hình đã nêu.

## Chạy trên backend được chỉ định

## Cấu hình

Dùng tài khoản kiểm thử riêng. Tạo `.env.integration.local` (được Git bỏ qua):

```env
API_BASE_URL=https://your-node-service.example.com
AI_SERVICE_BASE_URL=https://your-fastapi-service.example.com
FIREBASE_PROJECT_ID=tamcam---ai
FIREBASE_TEST_UID=uid-of-test-account
FIREBASE_ID_TOKEN=fresh-firebase-id-token-of-that-account
GOOGLE_APPLICATION_CREDENTIALS=C:/secure/path/service-account.json
```

Có thể dùng các biến `FIREBASE_SERVICE_ACCOUNT_*` được hỗ trợ bởi
`server/utils/serverFirebase.js` thay cho `GOOGLE_APPLICATION_CREDENTIALS`.
Không đặt ID token hoặc service account trong biến `VITE_`, không đưa vào Git.
Backend Node và script phải trỏ tới cùng Firebase project.

Backend Node cần `RAG_EMBEDDING_PROVIDER=openai-compatible`,
`RAG_EMBEDDING_API_KEY`, `RAG_EMBEDDING_BASE_URL`, `RAG_EMBEDDING_MODEL`,
`RAG_VECTOR_STORE=firestore-native`, Firebase Admin credentials và vector index thật.
FastAPI cần AI provider hoạt động và `FIREBASE_PROJECT_ID` cùng project.
Triển khai backend mới và Firestore rules trước khi chạy.

```powershell
npm run test:integration:real
```

Lệnh gọi AI/embedding thật, tạo một tài liệu và lịch thử trong tài khoản đã chọn.
Nó kiểm tra upload, lưu tài liệu, index semantic, hỏi đáp có mã xác minh duy nhất,
bản nháp từ AI, từ chối ghi trước xác nhận, tạo lịch sau xác nhận, đọc lại và chống trùng.
Nếu backend dùng hash/lexical fallback hoặc AI không đề xuất được bản nháp hợp lệ,
kiểm tra phải thất bại. Script dọn tài liệu, vector và lịch riêng của lần chạy;
nhật ký xác nhận/thực thi được giữ lại. Nếu cleanup lỗi, đầu ra ghi run ID để dọn tiếp.

Đây là kiểm thử tích hợp API. Sau khi đạt, kiểm tra giao diện bằng chính tài khoản đó:
upload → hỏi đáp → mở modal duyệt → sửa giờ nếu cần → xác nhận → xem Calendar.
Kiểm tra thêm đóng modal không tạo lịch và bấm xác nhận hai lần không tạo bản sao.

## Kiểm tra cục bộ

```powershell
cd ai-service
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
cd ..
npm run test:task-onboarding
npm run lint
npm run build
```

Kiểm tra xác thực dùng chữ ký RSA và chứng chỉ cục bộ, không gọi AI.
Kiểm tra React xác minh đăng nhập/đăng xuất, đổi tài khoản, đổi quyền thông báo,
cleanup watcher, trạng thái tải/rỗng/lỗi và thử đồng bộ lại.
