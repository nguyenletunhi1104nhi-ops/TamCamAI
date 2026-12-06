# Phase 1 — Audit hệ thống AI Chat TamCam AI

Ngày kiểm tra: 05/12/2026, múi giờ Asia/Saigon. Phạm vi: đọc mã nguồn, đối chiếu release, kiểm tra endpoint công khai và chạy kiểm thử cô lập. Không sửa ứng dụng, cấu hình, tài khoản hoặc dữ liệu Production.

## 1. Kết luận chính

TamCam AI là hệ thống **hybrid nhiều tầng**: rule trong trình duyệt → memory policy trên Node → rule/orchestrator trên FastAPI → LLM khi các tầng trước không xử lý. Có cấu hình GPT‑4o không đồng nghĩa mọi phản hồi do GPT‑4o sinh.

Production hiện công khai cấu hình `provider=openai`, `openaiModel=gpt-4o`, `openaiReasoningModel=gpt-4o`. Groq cũng có key được cấu hình; mã nguồn cho phép chuyển sang Groq khi OpenAI lỗi. Vì vậy **không thể cam kết hệ thống chỉ dùng GPT‑4o**. Model Groq mặc định được khai báo là `openai/gpt-oss-20b`, không phải GPT‑4o và không phải Grok.

Production Node khai báo embedding `text-embedding-3-small`, 1536 chiều, và Firestore native vector search. Đây là model truy xuất tài liệu, không phải model tạo câu trả lời.

Các vấn đề cần ưu tiên sau audit:

1. Nhánh fallback có thể cập nhật công việc bằng `confirmed: true` mà không mở hộp duyệt; một nhánh checklist còn báo đã lưu dù cập nhật thất bại.
2. Metadata model có thể được giữ nguyên sau khi nội dung LLM bị thay bằng câu trả lời local. Nhãn GPT‑4o trên tin nhắn chưa luôn chứng minh nguồn tạo nội dung cuối.
3. Context lịch được đọc ở Node nhưng không được sử dụng thực chất trong planner/LLM như người dùng có thể kỳ vọng. Tool kiểm tra/tạo/xác minh lịch của orchestrator hiện xử lý bản nháp, không phải truy vấn/lưu lịch thật.
4. Timeout nhiều tầng không đồng bộ; frontend có thể hết giờ trước provider, rồi gửi lại cùng yêu cầu. Không có deadline tổng cho một lượt chat.
5. History và local cache chưa có ranh giới tài khoản đủ rõ; trạng thái công việc và ngày giờ vẫn dùng nhiều quy tắc khác nhau.

## 2. Bằng chứng và giới hạn

| Loại bằng chứng | Kết quả | Có thể kết luận |
| --- | --- | --- |
| FastAPI `/` hiện tại | HTTP 200, khoảng 8,37 giây; OpenAI/GPT‑4o; OpenAI và Groq keyConfigured=true | Cấu hình đang được service khai báo; không chứng minh một lượt chat đã gọi provider thành công |
| Node `/api/health`, lần đầu | Timeout khoảng 30,45 giây | Một lần kiểm tra thất bại; chưa xác định nguyên nhân là cold start hay mạng |
| Node health, kiểm tra lại | HTTP 200, khoảng 2,12 giây; checkedAt `2026-12-05T12:54:57.761Z` = 19:54:57 giờ Việt Nam | Node và kết nối đến root FastAPI phản hồi; cấu hình semantic RAG hiện diện |
| Health semantic RAG | `openai-compatible`, `text-embedding-3-small`, 1536; `firestore_native_vector`; productionReady=true | Cấu hình readiness, chưa chứng minh tài liệu của một người dùng đã được index hoặc một query embedding thật thành công |
| FastAPI `/health` và `/chat` không có token | Cả hai trả HTTP 401, `Missing Firebase ID token.` | Production có chặn hai request thiếu token đã kiểm; chưa phải kiểm thử đầy đủ mọi loại token hoặc quyền sở hữu |
| Bundle Firebase Hosting | `index-eBj8_qLO.js`, `Chat-BTPCCFIi.js` trùng byte với `.health-release.local/dist` | Frontend đang được phục vụ khớp các asset build release đã đối chiếu |
| Kiểm tra provider thật trước đây | Báo cáo ngày 04/12 ghi nhận authenticated AI probe và `/chat` OpenAI/GPT‑4o thành công | Bằng chứng lịch sử; không thay thế trace cho từng tin nhắn hôm nay |
| Kiểm thử hiện tại | API reliability pass; action runtime 14/14 pass; semantic eval chạy xong | Kiểm chứng logic cô lập, không phải toàn bộ E2E dịch vụ thật |

Không gửi một yêu cầu `/chat` có xác thực mới trong đợt audit này. Không suy đoán tỷ lệ phản hồi GPT‑4o/local từ lịch sử màn hình. Chưa đọc trạng thái deploy hiện tại trong Render dashboard, nên **không gán chắc commit cho backend Production** chỉ từ endpoint health.

Chứng cứ công khai lưu tại `artifacts/ai-chat-audit.local/`: `public-runtime.json`, `runtime-retry.json`, `production-asset-comparison.json`, `source-comparison.json`, `auth-probes.json`. Không chứa API key hoặc Firebase ID token. Bằng chứng lịch sử: [TAMCAM_AI_HEALTH_GPT4O_REPORT.md](./TAMCAM_AI_HEALTH_GPT4O_REPORT.md).

## 3. Sơ đồ kiến trúc thực tế

```mermaid
flowchart TD
  U[Người dùng gửi tin nhắn] --> F[Chat.jsx: lưu user message và lấy Firebase ID token]
  F --> M[Node: memory/extract — rule và Firestore memories]
  M --> MG{Memory đã trả lời?}
  MG -- Có --> R[Chuẩn hóa và render phản hồi]
  MG -- Không hoặc lỗi --> LG{Calendar agent / immediate local action?}
  LG -- Có --> LR[Rule frontend: trả lời hoặc bản nháp]
  LR --> R
  LG -- Không --> C[Node: context/build — tasks, calendarEvents, profile, memories]
  C --> D[Node: documents/search nếu có tài liệu]
  D --> E[Embedding + vector search; lỗi thì lexical fallback]
  E --> P[Frontend ghép context server và đoạn tài liệu local]
  P --> A[FastAPI /chat: xác thực Firebase và kiểm tra UID]
  A --> G{Guard / orchestrator / legacy intent có xử lý?}
  G -- Có --> H[Rule Python: thống kê, bản nháp, planner deterministic]
  G -- Không --> L[Chọn LLM: OpenAI GPT-4o]
  L -- Lỗi và có Groq --> Q[Groq fallback]
  L -- Thành công --> V[Parse JSON và kiểm tra fact số/ngày/giờ]
  Q -- Thành công --> V
  Q -- Lỗi --> LF[Local guidance hoặc trích tài liệu]
  L -- Không còn provider --> LF
  V --> VG{Fact được evidence hỗ trợ?}
  VG -- Có --> B[Response có metadata và đề xuất]
  VG -- Không --> FIX[Gọi model sửa một lần; vẫn lỗi thì thay answer local]
  FIX --> B
  H --> B
  LF --> B
  B --> PP[Frontend normalize; có thể thay câu trả lời yếu bằng local]
  PP --> R
  P -. Network / timeout / API error .-> FB[Frontend fallback; một số nhánh tự confirmed cập nhật]
  FB --> R
  R --> REV[Người dùng xem/sửa/xác nhận bản nháp hoặc mutation]
  REV --> EX[Node ai-actions/execute: auth, ownership, confirmation, idempotency]
  EX --> DB[(Firestore tasks / calendarEvents)]
  DB --> VERIFY[Readback, audit log, kết quả xác minh]
  VERIFY --> R
  FB -. saveTaskUpdates confirmed=true .-> EX
```

Sơ đồ tương ứng nằm riêng trong [TAMCAM_AI_CHAT_ARCHITECTURE.mmd](./TAMCAM_AI_CHAT_ARCHITECTURE.mmd). Đây là luồng thực thi trong mã, không phải sơ đồ agent lý tưởng hoặc khẳng định mọi request đi qua mọi bước.

## 4. User input, intent và routing

### 4.1 Frontend quyết định trước FastAPI

Điểm vào: `src/pages/Chat/Chat.jsx:6981`, `handleSend`.

1. Trim nội dung, tạo/chọn conversation, append user message, xóa input.
2. Phân loại Q-state/chọn Q-action, lấy Firebase ID token.
3. Chờ Node `/api/memory/extract`. Lệnh nhớ/quên/nhắc lại memory được xử lý bằng policy; nếu `handled=true`, hiển thị kết quả rồi **return**, không gọi FastAPI.
4. `createCalendarAgentReply`: calendar agent nội bộ tạo câu trả lời/bản nháp; **return**, không gọi LLM.
5. `handleImmediateLocalAction`: trợ giúp quyền, sinh nhật nhân viên từ tài liệu, xử lý lịch đang chờ, tạo công việc/nhắc việc bằng parser. Hỏi tài liệu khi không đăng nhập có thể trả lời local; khi đã đăng nhập được ưu tiên đi tiếp đến RAG server.
6. Nếu chưa xử lý: lần lượt chờ context Node, RAG Node, ghép evidence local rồi gọi FastAPI.

Q-learning ở đây là bảng policy cục bộ cập nhật theo feedback, đồng thời thêm mô tả policy vào request. **Không có bằng chứng fine-tune GPT‑4o hoặc cập nhật trọng số LLM** từ nút thích/không thích.

Không có một bộ intent detection duy nhất: cùng yêu cầu có thể bị chặn ở frontend trước khi classifier Python được chạy. Ví dụ diễn đạt khác nhau của “tạo lịch” có thể tới các handler khác nhau.

### 4.2 Thứ tự xử lý FastAPI

Điểm vào: `ai-service/app.py:4716`.

| Thứ tự | Nhánh | Nguồn tạo nội dung |
| --- | --- | --- |
| 1 | Explicit calendar slot: ngày/giờ rõ, lỗi thì hỏi lại, hợp lệ thì draft | Parser/rule, `local-guard / explicit-calendar-slot` |
| 2 | Orchestrator: resolve references, chọn skill, lập kế hoạch học/IELTS/học và làm | Python deterministic, `orchestrator / tamcam-ai-orchestrator-v1` |
| 3 | Nhắc lặp lại, sinh nhật nhân viên, lịch học theo công việc | Rule/parsing từ message và documents/tasks |
| 4 | Legacy intent: chào hỏi, tổng quan, ưu tiên, tạo/sửa/xóa/hoàn thành/mở lại, checklist, tiến độ, đếm, hạn gần nhất, hỏi ngày | Rule từ payload tasks, không mặc định gọi GPT |
| 5 | Phần còn lại: `ask_gemini_work_assistant` | Provider được chọn: hiện ưu tiên OpenAI; tên hàm không xác định provider |

`ai-service/ai/intent_detector.py` và `detect_intent` tại `app.py:464` dùng từ khóa/quy tắc. Các giá trị confidence trong intent detector là hằng số theo nhánh, không phải độ chính xác đã được hiệu chỉnh của một model intent.

Orchestrator chỉ nhận lập kế hoạch học/học và làm hoặc trả lời clarify khi tham chiếu mơ hồ; các intent khác trả `None` để đi tiếp. Skill catalog và tool registry là mã Python trong repo; không phải tất cả là công cụ ngoài đã kết nối.

## 5. Model thật và các trường hợp gọi GPT‑4o

Nguồn: `ai-service/app.py:174` (OpenAI adapter), `:224` (model chain), `:330` (routing), `:3963` (generation).

| Tình huống | Có gọi GPT‑4o không? |
| --- | --- |
| Frontend memory/local/calendar trả lời sớm | Không |
| FastAPI guard, planner hoặc legacy rule trả lời | Không |
| Không handler nào xử lý, chọn OpenAI thành công | Có, với `OPENAI_MODEL`; Production đang khai báo `gpt-4o` |
| Request phức tạp hoặc có relevantContext | Ưu tiên `OPENAI_REASONING_MODEL`, rồi base model; Production cả hai đều `gpt-4o`, chain loại trùng nên không phải hai model khác nhau |
| OpenAI lỗi và Groq fallback được cấu hình | Câu trả lời có thể do Groq; không phải GPT‑4o |
| Provider lỗi hết hoặc chưa cấu hình | Local fallback, không gọi thành công LLM |
| Answer có fact không được evidence hỗ trợ | Có thể gọi thêm một lượt sửa; cuối cùng vẫn có thể bị thay bằng local |
| `/health?probe=ai` | Thực sự gọi provider để probe; không phải câu trả lời hội thoại |
| Embedding tài liệu/query | Model embedding riêng, Production khai báo `text-embedding-3-small`; không phải GPT‑4o |

Adapter gọi HTTP `https://api.openai.com/v1/chat/completions`, `temperature=0.2`, `max_tokens=2048`, timeout 90 giây, không streaming. Prompt hệ thống, dữ liệu, history và message được nối thành **một message role=user**. Không có native OpenAI function/tool calling trong luồng `/chat`; action là JSON được parse rồi chuyển sang logic ứng dụng.

Các tên `gemini_model`, `ask_gemini_work_assistant`, log “Gemini chat guidance error” còn tồn tại dù đang dùng OpenAI. Chúng gây nhầm khi đọc log, không chứng minh Gemini đang được gọi.

Đối với từng câu trả lời, cần đồng thời biết handler đã đi qua, provider call thành công, model của call đó và bước có thay answer hay không. `metadata.model` hiện chưa đáp ứng đầy đủ yêu cầu cuối cùng này.

## 6. Database và task context

### 6.1 Nguồn dữ liệu

| Dữ liệu | Nơi lấy | Cách sử dụng |
| --- | --- | --- |
| Tasks trong Chat | Hook `useUserTasks`, Firestore theo người dùng | Toàn bộ mảng được gửi FastAPI; rule dùng trực tiếp, prompt LLM rút gọn |
| Calendar events trong Chat | `Chat.jsx:659`, `getDocs` khi mount | Local calendar handler; không subscribe realtime tại effect này |
| Documents trong Chat | Firestore documents + local cache, tải khi mount | Rule tài liệu, lựa chọn evidence local, chỉ định documentIds cho server |
| Context server | Node `/api/context/build`, `server/index.js:1967` | Đọc tasks, calendarEvents, users/{uid}, users/{uid}/memories |
| RAG | Node `/api/documents/search`, `server/index.js:2163` | Owner-checked documents và vector store |
| History | Firestore chatConversations hoặc localStorage | Browser tự gửi đoạn history; FastAPI không tự load history từ DB bằng conversationId |

FastAPI `/chat` xác minh Firebase ID token và ép userId về UID đã xác thực; không tự truy vấn Firestore để đối chiếu mọi task/document trong body. Node đọc dữ liệu thật rồi trả context qua browser, sau đó browser chuyển FastAPI. Payload task/document/context vẫn là input phía client, không phải một context server-to-server đã ký xác thực.

Firebase token verifier dùng `google.oauth2.id_token.verify_firebase_token`, kiểm audience/project, issuer và subject; cache transport chứng chỉ, timeout 5 giây. Các endpoint AI `/chat`, `/health`, `/skills`, `/analyze-document`, `/rewrite-task-draft` có dependency auth. Root `/` công khai. Không tìm thấy bằng chứng cấu hình gateway/IP allowlist trong phần mã đã đọc; CORS không thay thế xác thực.

### 6.2 Context đi vào LLM thực sự

`build_chat_context`, `app.py:2544`, đưa vào prompt:

- Tối đa 8 công việc đang làm: tiêu đề, hạn hoàn thành, giờ bắt đầu, ưu tiên; không phải toàn bộ mô tả/checklist của mọi task.
- Tối đa 4 tài liệu, mỗi preview khoảng 1.200 ký tự, ưu tiên summary/chunk đã có.
- 8 tin nhắn gần nhất, mỗi tin còn tối đa 1.000 ký tự tại backend.
- Tối đa 6 evidence, mỗi đoạn 1.400 ký tự; browser có thể gửi 8 đoạn nhưng prompt chỉ dùng 6.
- Conversation summary 2.200 ký tự, user profile 1.200, feedback 2.200, Q-policy 1.200; tối đa 8 memory.

Node context builder đọc dữ liệu thật, giới hạn 12 tasks, 12 calendar events và 8 memories. Tuy nhiên `build_chat_context` không đưa `contextBundle.taskContext/calendarContext/profileContext` vào prompt như các khối độc lập; từ bundle nó chủ yếu lấy memory khi cần. Orchestrator copy `serverTaskContext/serverCalendarContext` vào context nhưng không tìm thấy planner/tool sử dụng hai trường này để đọc lịch bận thật. Vì vậy **“đã build context” không đồng nghĩa “LLM/planner đã dùng đầy đủ context đó”**.

Filter task chưa thống nhất: Node và LLM context loại `completed=true` hoặc status chính xác `Completed`, trong khi vài rule chỉ nhìn boolean completed. Có thể tính sai dữ liệu cũ dùng `Hoàn thành`, lowercase hoặc hủy. Node gọi danh sách calendar là upcoming nhưng chỉ loại cancelled, sắp xếp từ ngày cũ lên và lấy 12, không lọc ngày tương lai. Task/context full collection được đọc trước khi cắt giới hạn.

## 7. Truy xuất tài liệu và upload

Luồng upload trong Chat:

1. `Chat.jsx:5350` gọi Node `/api/analyze-document?mode=extract`, có token.
2. Node trích text và spreadsheet insights. Chế độ extract gọi `createFallbackAnalysis` và trì hoãn AI analysis đến lúc hỏi; **upload thành công chưa đồng nghĩa GPT‑4o đã đọc file**.
3. Frontend lưu document vào Firestore nếu có đăng nhập; thêm vào state và localStorage.
4. Sau khi lưu, gọi reindex nhưng không chờ hoàn tất; lỗi reindex chỉ `console.warn` (`Chat.jsx:5455`). Có thể thấy file trong UI trước khi semantic index sẵn sàng.

Luồng hỏi tài liệu:

- Chỉ gọi RAG server khi có token và `documents.length > 0`; chọn tối đa 8 ID không mang prefix local-doc-.
- Node kiểm ownership tài liệu, embed query, tìm vector, rerank cùng điểm lexical, trả text/citationId/page/line/score và retrieval status.
- Embedding provider mặc định nếu chưa cấu hình semantic là local hash 64 chiều, không phải semantic multilingual thật. Production hiện khai báo semantic thật.
- Vector store hỗ trợ Firestore scan/cosine và native vector; Production health khai báo native.
- Semantic lỗi hoặc index thiếu có nhánh lexical/degraded; không có bằng chứng phù hợp thì evidenceSufficient=false hoặc unavailable. Browser vẫn có thể bổ sung đoạn tài liệu lấy bằng matching local.
- FastAPI ưu tiên relevantContext của request; nếu trống tự chọn đoạn từ documents bằng keyword, không tự gọi embedding/database.
- Có endpoint Node `/api/documents/answer`, nhưng normal Chat gọi `/search` rồi FastAPI. `/answer` tự xây trả lời trích đoạn có citation, không gọi LLM.

Việc thêm cả server RAG và local evidence khiến câu trả lời có thể dùng tài liệu local trong khi truy xuất semantic đã lỗi. Cần giữ nguồn của từng đoạn, không gắn toàn bộ phản hồi là “semantic success”.

## 8. Conversation history và memory

`Chat.jsx:198`, `:338`, `:529`, `:745`, `:5550`:

- Firestore `chatConversations` lưu messages, title, summary và timestamps. Mỗi lần append cập nhật cả mảng messages, không dùng message subcollection; hội thoại dài có nguy cơ chạm giới hạn document, tăng chi phí ghi và xung đột ghi.
- Khi mount đọc conversation một lần bằng getDocs; không phải đồng bộ realtime giữa nhiều tab.
- Browser gửi 8 tin gần nhất, mỗi tin tối đa 1.200 ký tự; backend cắt tiếp xuống 1.000.
- “Summary” hiện là snapshot 8 tin, mỗi tin 500 ký tự, topic/state lấy từ tin gần nhất; không phải tóm tắt LLM tích lũy lịch sử dài.
- Local cache giữ tối đa 20 conversations, 10 documents và feedback. Key như `tamcam-chat-conversations` không gắn UID; khi merge/fallback không thấy lọc owner tại hàm đọc. Có nguy cơ hiển thị/đưa context tài khoản trước trên cùng trình duyệt. Đây là finding tĩnh, chưa tái hiện bằng hai tài khoản thật.
- Persistent memory là luồng riêng: Node policy phát hiện remember/forget/recall, lưu theo UID trong Firestore; context builder xếp hạng và chọn memory. Không phải LLM tự đọc toàn bộ lịch sử người dùng.
- conversationState từ orchestrator được lưu trong assistant message, nhưng `sendChatMessage` không truyền một trường conversationState tương ứng cho lượt tiếp. Reference resolver chủ yếu tìm topic IELTS trong 8 tin gần nhất; chưa phải entity memory đầy đủ cho “đổi lịch đó”.

## 9. Response processing, UI và đề xuất hành động

FastAPI LLM path parse JSON thành answer, confidence, sources, suggestedTasks, structuredActions, calendarPlan, warnings... Sau đó kiểm số/ngày/giờ của answer so với evidence, gọi sửa một lần nếu cần. Kiểm tra này không phải bộ xác minh mọi loại sự thật và không loại bỏ mọi hallucination.

Frontend normalize ở `src/utils/normalizeChatResponse.js`: intent thiếu được gán `GENERAL_CONVERSATION`, confidence thiếu là MEDIUM. Vì vậy nhìn thấy nhãn GENERAL_CONVERSATION hoặc “độ tin cậy trung bình” **không đủ xác định model đã gọi**.

`Chat.jsx:7140–7295` mở review cho mutation; task trả về được biến thành draft. Nếu reply yếu, frontend có thể thay bằng task parser/document answer local nhưng vẫn giữ `data.metadata`, model và sources gốc. Backend cũng giữ provider/model LLM khi sửa fact thất bại rồi thay answer local (`app.py:4017`). Cần tách `attemptedProvider`, `successfulProvider`, `answerOrigin`, `postProcessing` nếu muốn UI phản ánh đúng.

UI có text, task drafts, calendar drafts/plan, review modal, conflict/warning và trace. `renderFormattedMessage` tại `Chat.jsx:7500` chỉ định dạng text đơn giản, không phải renderer Markdown/citation đầy đủ. Thành phần messages hiển thị trace/source count; chưa phải trải nghiệm kiểm chứng trực tiếp từng trích dẫn.

### Đề xuất và thực thi là hai giai đoạn

- Planner Python tạo kế hoạch deterministic và action JSON. `get_calendar_events` trả events=[]/context_only; `find_free_time` trả windows=[] và dùng ràng buộc parser (`orchestrator.py:176`).
- `create_calendar_events` trả `draft_pending_confirmation` và đếm successful=len(events); `verify_created_events` trả verified=true dựa trên số draft, **không ghi hoặc đọc lại Firestore** (`orchestrator.py:202`).
- UI preview có thể ghi “Kiểm tra lịch: xong” từ structured action. Cần hiểu đó là bước draft/constraint, chưa chứng minh đã so lịch thật.
- Luồng chính: người dùng xem/sửa/xác nhận → `aiActionExecutor` → Node `/api/ai-actions/execute` → xác thực/ownership/schema/confirmation hash/idempotency → ghi → readback → audit/execution record → cập nhật UI.
- Backend thực thi riêng cho task create/update/delete và calendar create/update/delete. Đây mới là thao tác lưu thật; không phải GPT‑4o trực tiếp sửa database.
- Runtime yêu cầu confirmation khớp actionId/type/requestHash (`aiActionServerRuntime.js:418`), có idempotency và ownership. Nhưng confirmation do client gửi, không chứng minh người dùng đã thật sự nhìn/bấm một modal.

### Ngoại lệ đáng chú ý

`Chat.jsx:1455` (`saveTaskUpdates`) truyền `confirmed: true`. `handleLocalChatAction` tại `:4874` được gọi khi request lỗi (`:7305`) có các nhánh checklist/đổi nhắc/đổi lịch dùng helper này. Như vậy fallback có thể gửi mutation mà không qua review của luồng chính. Không phải mọi fallback đều ghi; chỉ các nhánh match yêu cầu và tìm thấy task.

Nhánh checklist tại `:4938` bỏ qua kết quả `{ok:false}` rồi luôn nói đã tạo và lưu. Với task local/temporary helper chỉ sửa state nhưng một số nhánh vẫn dùng lời “đã xác minh”. Cần phân biệt lưu local, ghi server thành công và readback xác minh.

## 10. Timeout, retry và lỗi

| Tầng | Timeout / retry | Hệ quả |
| --- | --- | --- |
| Memory extract | 15s, một attempt | Lỗi bị catch thành null; chat tiếp tục |
| Context builder | 15s, một attempt | Lỗi thành null; prompt thiếu context nhưng vẫn tiếp tục |
| Document search | 15s mỗi attempt, tối đa 2, delay 300ms | Có thể khoảng 30s trước bước LLM; lỗi chuyển unavailable/local evidence |
| FastAPI `/chat` phía browser | 45s mỗi attempt, tối đa 2, delay 400ms | Có thể khoảng 90s cho bước chat; không phải deadline tổng |
| OpenAI phía FastAPI | 90s cho một HTTP call | Browser có thể abort và retry khi server/provider cũ vẫn xử lý |
| Model fallback / fact repair | Có thêm call tuần tự | Tổng thời gian có thể tiếp tục tăng |
| Embedding Node | Mặc định 12s/call; maxRetries=2 tức tối đa 3 attempts | Hạn chờ nội bộ có thể dài hơn hạn document search trên browser |
| Mutation | 30s, một attempt | Timeout/network trả unknown_execution_state; không tự retry mù |
| Health AI frontend | 60s, cache chỉ thành công 5 phút; lỗi hẹn thử lại sau 15s | Banner readiness riêng, không chứng minh provenance của từng message |

API client retry network/timeout và HTTP 408/429/502/503/504, không retry lỗi auth/validation thông thường. Request ID được giữ khi retry nhưng `/chat` không có cơ chế deduplicate provider generation tương đương action executor.

Memory → context → RAG → chat hiện chờ nối tiếp. Theo timeout client, đường đi dài có thể vượt khoảng 150 giây trước khi trả fallback, chưa tính lấy token, lập hội thoại và các xử lý khác. Không có SLA tổng cho một lần gửi.

Backend provider thất bại có thể trả HTTP 200, `success:true`, intent LOCAL_FALLBACK. API client xem là thành công, không retry; muốn đo độ ổn định phải theo outcome/source, không chỉ HTTP status.

Không thấy isSending guard, abort controller cho lượt gửi, streaming/cancel trong `handleSend`; có thể gửi chồng, đảo thứ tự hoặc dùng snapshot history cũ. Enter handler chưa kiểm isComposing. Health monitor có controller riêng nhưng không hủy toàn bộ một lượt chat.

## 11. Local và Production khác nhau ở đâu?

Mốc nguồn tham chiếu: main HEAD `579627deed39830c04b2a6f0b553a8dfa34ad1d9` với nhiều thay đổi chưa commit; release worktree HEAD `c626d6be48e72f564424f7f31cdf4d4a94d3635c` sạch ở đầu audit. Không coi main HEAD là toàn bộ nội dung local do working tree đang dirty.

| Phần | Local so với release c626d6b | Mức xác nhận Production |
| --- | --- | --- |
| Chat.jsx | Cùng 7.979 dòng, khác nhãn và UI/style; đã đọc diff | Bundle live Chat khớp release dist, không phải toàn bộ UI local mới |
| chatApi, apiClient, normalize response, aiActionExecutor | Khớp sau chuẩn hóa BOM/newline | Đối chiếu nguồn release; đã xác nhận bundle entry/Chat live |
| FastAPI app, auth, orchestrator, intent/context builder, study_work_planner | Khớp tập file được so | Root live khớp cấu hình mong đợi; chưa chứng minh commit backend live bằng deploy metadata |
| Node index/contextBuilder/retrieval/embedding/vector/action runtime | Khớp tập file được so | Health live xác nhận khả năng/config khai báo; chưa đối chiếu source live từng file |
| aiActionFirestoreDeps | Local thêm taskLifecycleFields, completedAt và transaction; release chưa có | Không được coi sửa timestamp local đã chạy trên Render |
| Cấu hình FastAPI | Local `.env` có OpenAI/gpt‑4o nhưng reasoning để trống; live reasoning gpt‑4o, Groq keyConfigured=true | Cấu hình runtime thực tế lấy từ endpoint, không suy từ `.env` local |

SHA‑256 bundle live:

- index: `b2de01986d1554541fdcbfaaf4805deb109febba65d6d4384f0661bcbe4a8e85`.
- Chat: `1b6d28928b4cef922b04cc57cee0bb2dd139f1544ba0963caee027d8082019c3`.

Việc hash trùng asset xác nhận chính asset đã kiểm, không tự chứng minh mọi file backend, mọi dynamic chunk hay mọi thay đổi đã deploy.

## 12. Danh sách phát hiện và thứ tự xử lý đề xuất

| Ưu tiên | Phát hiện | Tác động | Hướng xử lý sau Phase 1 |
| --- | --- | --- | --- |
| P1 | Fallback tự confirmed + checklist bỏ qua lỗi | Đổi dữ liệu không qua review; thông báo lưu sai | Gom mọi mutation qua cùng review; chỉ báo thành công theo execution và readback |
| P1 | Calendar context chưa được planner/LLM dùng thực chất | Đề xuất có thể bỏ sót lịch bận, dù UI ghi kiểm tra xong | Cấp calendar context thật cho planner; tách draft validation với persisted verification |
| P1 | Cache không gắn UID | Nguy cơ lẫn history/tài liệu giữa tài khoản trên cùng máy | Scope cache theo UID, migrate/clear rõ khi auth đổi; kiểm thử hai tài khoản |
| P2 | Metadata không đổi khi answer bị thay local | Người dùng/audit hiểu sai nguồn GPT‑4o | Theo dõi provenance qua từng bước và hiển thị nguồn nội dung cuối |
| P2 | Timeout/retry không có budget tổng | Chờ lâu, provider call trùng, chi phí dư | Deadline xuyên tầng, giới hạn retry và chống gửi chồng |
| P2 | Rule intent nhiều tầng, status khác nhau | Cùng ý định nhận kết quả khác; thống kê task sai | Bộ quy tắc trạng thái dùng chung, regression case theo từng route |
| P2 | Ngày giờ server/local/hardcoded | “Hôm nay” và lịch đề xuất có thể lệch | Dùng user clock chung; LLM prompt không lấy datetime.now() không timezone |
| P2 | Reindex fire-and-forget, lỗi context bị nuốt | Upload có vẻ xong nhưng RAG chưa sẵn sàng | Trạng thái indexing/retrieval cụ thể; không nhập nhằng semantic và lexical |
| P2 | History mảng lớn, snapshot ngắn | Mất ngữ cảnh dài, write conflict/giới hạn document | Đánh giá message subcollection và summary có phiên bản |
| P3 | Legacy naming và UI trace kỹ thuật | Nhầm Gemini/Groq/GPT; khó hiểu nguồn trả lời | Chuẩn hóa tên log/trace và nhãn người dùng sau khi provenance đúng |

## 13. Kiểm thử đã chạy và phần còn phải xác minh bằng dịch vụ thật

Đã chạy:

- `npm run test:api-reliability`: pass.
- `npm run test:ai-server-actions`: 14/14 pass, gồm auth/ownership/confirmation/idempotency/readback/audit failure. Dependency test được cô lập; không ghi Firestore Production.
- `npm run test:semantic-rag`: eval hoàn tất; provider báo **mock-multilingual-semantic / tamcam-eval-concept-embedding** và MemoryVectorStore. Không dùng các con số recall này để quảng bá chất lượng OpenAI embedding thật.
- GET công khai FastAPI root, Node health, Hosting HTML/JS; đối chiếu hash bundle release.
- Kiểm tra GET `/health` và POST `/chat` thiếu token đều nhận 401; không đi vào tạo phản hồi hoặc mutation.

Chưa được chứng minh trong Phase 1: trace provider mới cho từng intent trên Production, chất lượng RAG thật với tài liệu cụ thể, full upload → hỏi đáp → duyệt → lưu lịch → đọc lại, hành vi khi provider lỗi thật, cache qua hai tài khoản và commit backend đang deploy. Các nội dung này cần bộ dữ liệu kiểm thử tách biệt và trace xuyên tầng; **không đánh dấu mục kiểm thử dịch vụ thật hoàn tất chỉ vì health xanh hoặc mock pass**.

Mã nguồn trọng tâm để tái kiểm tra: `Chat.jsx:6981`, `:1455`, `:4874`, `:5583`, `:7140`; `chatApi.js:3`; `apiClient.js`; `app.py:174`, `:330`, `:2544`, `:3745`, `:4716`; `ai/orchestrator.py:18`, `:176`; `server/index.js:1783`, `:1898`, `:1967`, `:2163`; `aiActionServerRuntime.js:418`; `contextBuilder.js:127`; `embeddingProvider.js:278`; `retrievalService.js`; `vectorStore.js`.
