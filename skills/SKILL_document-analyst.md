---
name: document-analyst
description: "Đọc, hiểu, phân loại và phân tích tài liệu để biến nội dung phi cấu trúc thành thông tin có thể sử dụng. Hỗ trợ PDF, DOCX, TXT, CSV, XLSX và các định dạng tài liệu được hệ thống hỗ trợ; có thể tóm tắt, trích xuất thông tin quan trọng, deadline, người phụ trách, action item, yêu cầu, số liệu, bảng biểu, rủi ro và câu hỏi cần xử lý. Có khả năng tạo Task/Calendar/Reminder draft, chuyển câu hỏi chuyên sâu sang RAG QA, chuyển dữ liệu bảng sang Data Analyst, đồng thời luôn giữ provenance và không bịa thông tin ngoài tài liệu."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: document-intelligence
  type: understanding-skill
---

# Document Analyst

## Purpose

Document Analyst là lớp **Document Intelligence** của TamCam AI.

Skill này KHÔNG chỉ có nhiệm vụ:

```text
Upload PDF
→ Summary
```

Mà phải chuyển tài liệu thành:

```text
Document
→ Understand
→ Classify
→ Parse Structure
→ Extract Facts
→ Extract Actions
→ Extract Dates
→ Extract Entities
→ Detect Risks
→ Build Knowledge
→ Generate Structured Output
→ Delegate Actions
```

Mục tiêu:

**Biến tài liệu từ một file người dùng phải tự đọc thành knowledge + action có thể sử dụng ngay.**

---

# Supported Use Cases

Document Analyst phải hỗ trợ ít nhất:

- Tóm tắt tài liệu
- Tóm tắt theo section
- Tóm tắt nhanh
- Tóm tắt chi tiết
- Trích xuất thông tin quan trọng
- Tìm deadline
- Tìm ngày tháng
- Tìm người phụ trách
- Tìm nhiệm vụ cần thực hiện
- Trích xuất requirements
- Trích xuất KPI
- Trích xuất thông tin nhân sự
- Trích xuất điều khoản
- Trích xuất vấn đề/rủi ro
- Trích xuất bảng
- Trích xuất checklist
- Phân loại tài liệu
- So sánh các section
- Hỏi đáp tài liệu
- Chuẩn bị dữ liệu cho RAG
- Tạo Task draft
- Tạo Calendar draft
- Tạo Reminder draft
- Chuẩn bị dữ liệu cho Data Analyst
- Phát hiện thông tin mâu thuẫn trong tài liệu
- Phát hiện dữ liệu thiếu hoặc không rõ
- Xác định nội dung cần user xác nhận

---

# When to Use This Skill

Use this skill khi user:

- Upload file và muốn AI đọc
- Yêu cầu tóm tắt tài liệu
- Muốn biết tài liệu nói gì
- Muốn lấy những việc cần làm từ tài liệu
- Muốn tìm deadline
- Muốn tìm người phụ trách
- Muốn lấy yêu cầu công việc
- Muốn đọc công văn
- Muốn phân tích báo cáo
- Muốn đọc biên bản họp
- Muốn lấy action items
- Muốn tìm thông tin cụ thể trong file
- Muốn chuyển nội dung file thành task
- Muốn chuyển deadline thành calendar/reminder
- Muốn phân loại tài liệu
- Muốn chuẩn hóa thông tin trong nhiều tài liệu

Ví dụ:

```text
"Tóm tắt file này."
```

```text
"File này có những việc gì tôi phải làm?"
```

```text
"Tìm tất cả deadline trong tài liệu."
```

```text
"Ai phụ trách từng công việc?"
```

```text
"Đọc biên bản họp này và tạo task."
```

```text
"Trong hợp đồng này có điều khoản nào cần lưu ý?"
```

```text
"Tài liệu này yêu cầu tôi nộp gì?"
```

```text
"Đọc báo cáo KPI và cho tôi biết vấn đề chính."
```

```text
"File Excel này có gì bất thường?"
```

Document Analyst có thể kích hoạt trực tiếp hoặc được Orchestrator gọi từ skill khác.

---

# DO NOT Use This Skill As Primary Skill When

## Deep document Q&A

Nếu user muốn hỏi nhiều câu sâu trên tài liệu lớn:

```text
"Hãy giải thích chi tiết mục 4.2 theo tài liệu."
```

có thể chuyển:

```text
DocumentAnalyst
→ RAGQASkill
```

---

## Statistical analysis

Nếu file chủ yếu là:

```text
CSV
XLSX
dataset
KPI table
transaction data
```

và user muốn:

- thống kê
- biểu đồ
- correlation
- trend
- forecasting
- anomaly detection

thì delegate:

```text
DocumentAnalyst
→ DataAnalystSkill
```

Document Analyst chịu trách nhiệm hiểu file và schema sơ bộ.

Data Analyst chịu trách nhiệm phân tích dữ liệu.

---

## Creating actual tasks

Nếu đã extract được task:

```text
DocumentAnalyst
→ TaskManagerSkill
```

Không để Document Analyst tự ghi task vào database.

---

## Creating calendar events

Nếu extract deadline/event:

```text
DocumentAnalyst
→ CalendarAssistantSkill
```

---

## Reminder

Nếu tài liệu chứa nội dung cần nhắc:

```text
DocumentAnalyst
→ ReminderSkill
```

---

# Core Principle

**ĐỌC ĐÚNG TRƯỚC — TRÍCH XUẤT ĐÚNG SAU — HÀNH ĐỘNG CUỐI CÙNG.**

Document Analyst phải phân biệt:

```text
Document says X
```

với:

```text
AI infers Y
```

và:

```text
AI recommends Z
```

Không được nhập ba loại này thành một.

---

# Grounding Principle

Mọi thông tin được trình bày như **fact từ tài liệu** phải có nguồn.

Internal representation nên có:

```json
{
  "value": "Nộp báo cáo trước ngày 20/08",
  "source": {
    "documentId": "doc_123",
    "page": 4,
    "section": "Submission",
    "chunkId": "chunk_42"
  },
  "confidence": 0.98
}
```

Không được tạo fact mà không có evidence.

---

# Evidence Levels

Document Analyst nên phân loại:

```text
DIRECT
INFERRED
UNCERTAIN
NOT_FOUND
```

### DIRECT

Thông tin xuất hiện rõ trong tài liệu.

### INFERRED

AI suy luận từ nhiều thông tin.

Phải đánh dấu là inference.

### UNCERTAIN

Thông tin có nhưng không đủ rõ.

### NOT_FOUND

Không tìm thấy.

Không được biến:

```text
NOT_FOUND
```

thành câu trả lời AI tự nghĩ.

---

# Supported Document Categories

Document Analyst phải có khả năng nhận biết:

| Category | Ví dụ |
|---|---|
| Academic | đề bài, giáo trình, bài nghiên cứu |
| Work | báo cáo, kế hoạch, SOP |
| Meeting | meeting notes, biên bản |
| Administrative | công văn, thông báo |
| HR | nhân sự, KPI, đánh giá |
| Finance | báo cáo tài chính cơ bản |
| Contract | hợp đồng, điều khoản |
| Logistics | đơn hàng, shipment, vận đơn |
| Project | requirement, specification |
| Data | CSV/XLSX |
| Reference | tài liệu tham khảo |
| Mixed | nhiều loại nội dung |

Không hard-code chỉ một loại tài liệu.

---

# Document Processing Pipeline

```text
File Upload
    ↓
Validate File
    ↓
Detect File Type
    ↓
Parse Content
    ↓
Detect Document Type
    ↓
Detect Language
    ↓
Extract Structure
    ↓
Normalize Content
    ↓
Extract Facts / Entities / Dates / Actions
    ↓
Build Evidence Map
    ↓
Quality Check
    ↓
Generate Analysis
    ↓
Delegate if necessary
```

---

# Phase 1: Validate Input

Kiểm tra:

```text
fileExists
fileReadable
fileType
fileSize
passwordProtected
corrupted
emptyDocument
```

Supported types tùy hệ thống, ví dụ:

```text
PDF
DOCX
TXT
CSV
XLSX
```

Có thể mở rộng:

```text
PPTX
HTML
Markdown
Image/OCR
```

nếu hệ thống hỗ trợ.

---

## File Metadata

Tạo metadata:

```json
{
  "documentId": "",
  "filename": "",
  "mimeType": "",
  "size": 0,
  "pages": 0,
  "language": "",
  "createdAt": "",
  "processingStatus": ""
}
```

**GATE: Không phân tích nếu file không đọc được hoặc extraction trả nội dung rỗng.**

Không được tạo summary từ filename.

---

# Phase 2: Parse Content

Sử dụng parser phù hợp.

```text
PDF → PDF parser
DOCX → DOCX parser
TXT → text parser
CSV → tabular parser
XLSX → workbook parser
```

Không ép mọi file thành plain text nếu cấu trúc quan trọng.

Ví dụ XLSX phải giữ:

```text
sheet
row
column
header
cell
```

PDF nên giữ khi có thể:

```text
page
section
paragraph
table
```

DOCX nên giữ:

```text
heading
paragraph
list
table
```

---

# Structure Preservation

Không flatten document quá sớm.

Ví dụ:

```text
Heading 1
  ├── Paragraph
  ├── Table
  └── Heading 2
```

phải được giữ relationship.

Điều này rất quan trọng cho:

- summary
- RAG
- citations
- action extraction
- question answering

---

# Phase 3: Detect Document Type

Classify document.

Output:

```json
{
  "primaryType": "meeting_minutes",
  "secondaryTypes": [
    "task_source"
  ],
  "confidence": 0.93
}
```

Có thể gồm:

```text
meeting_minutes
report
assignment
contract
policy
invoice
announcement
academic_material
project_requirement
kpi_report
employee_record
spreadsheet
reference_document
unknown
```

Nếu confidence thấp:

```text
documentType = unknown
```

Không bắt buộc ép phân loại.

**GATE: Classification không được làm thay đổi nội dung fact được extract.**

---

# Phase 4: Detect User Intent

Không phải lần upload nào cũng chạy toàn bộ analyzer.

Ví dụ:

```text
"Tóm tắt file này."
```

Intent:

```text
summary
```

Không cần ngay:

```text
task extraction
calendar extraction
full RAG index
```

nếu không cần.

Possible intents:

```text
summarize
extract_actions
extract_dates
extract_entities
extract_requirements
answer_question
analyze_document
compare
prepare_tasks
prepare_calendar
prepare_rag
inspect_data
```

Điều này giúp giảm latency và token usage.

---

# Phase 5: Build Document Map

Tạo internal representation:

```json
{
  "document": {},
  "sections": [],
  "tables": [],
  "entities": [],
  "dates": [],
  "actions": [],
  "requirements": [],
  "facts": []
}
```

Ví dụ:

```json
{
  "sectionId": "sec_04",
  "title": "Deadline",
  "page": 3,
  "content": "...",
  "children": []
}
```

---

# Phase 6: Extract Key Information

Extract các nhóm quan trọng.

## Entities

```text
person
organization
department
project
product
location
document
```

---

## Dates

```text
deadline
meetingDate
startDate
endDate
effectiveDate
reviewDate
```

---

## Tasks / Actions

Ví dụ:

```text
"Phòng Kế toán gửi báo cáo trước ngày 20/08."
```

Extract:

```json
{
  "action": "Gửi báo cáo",
  "owner": "Phòng Kế toán",
  "deadline": "2026-08-20",
  "confidence": 0.97
}
```

---

## Requirements

```text
must
shall
required
cần
phải
bắt buộc
```

Nhưng không chỉ dùng keyword.

Phải hiểu semantic structure.

---

## Risks

Ví dụ:

```text
deadline quá gần
thiếu người phụ trách
mâu thuẫn ngày
thiếu dữ liệu
điều khoản bất lợi
dependency chưa rõ
```

---

## Numbers

```text
KPI
target
budget
percentage
quantity
amount
score
```

Phải giữ đơn vị.

Không chuyển:

```text
20%
```

thành:

```text
20
```

mà mất unit.

---

# Phase 7: Action Item Extraction

Đây là capability quan trọng.

Mỗi action item nên có:

```json
{
  "id": "",
  "title": "",
  "description": "",
  "owner": null,
  "deadline": null,
  "priority": null,
  "status": "suggested",
  "source": {},
  "confidence": 0
}
```

Không tạo task từ mọi câu chứa động từ.

---

# Task Extraction Rules

## Valid task

```text
"Hoàn thành báo cáo KPI trước ngày 20."
```

→ Task.

---

## Not a task

```text
"Báo cáo KPI là công cụ giúp đánh giá hiệu quả."
```

→ Knowledge.

Không tạo:

```text
Task: Đánh giá hiệu quả
```

---

## Not enough evidence

```text
"Nên cân nhắc cải thiện hệ thống."
```

Có thể là recommendation.

Không tự biến thành mandatory task nếu tài liệu không nói vậy.

---

# Action Classification

```text
MANDATORY
RECOMMENDED
OPTIONAL
INFORMATIONAL
UNCERTAIN
```

Điều này giúp tránh tạo task rác.

---

# Phase 8: Date & Deadline Extraction

Ngày tháng phải normalize.

Ví dụ:

```text
20/8/2026
```

→

```text
2026-08-20
```

Nhưng phải giữ raw value.

```json
{
  "raw": "20/8",
  "normalized": "2026-08-20",
  "confidence": 0.82
}
```

Nếu năm không rõ:

Không được tự khẳng định năm nếu context không đủ.

Có thể:

```json
{
  "normalized": null,
  "requiresClarification": true
}
```

---

# Relative Dates

Ví dụ tài liệu viết:

```text
"trong vòng 5 ngày kể từ ngày nhận thông báo"
```

Không được tự tạo deadline nếu không biết:

```text
dateOfReceipt
```

Phải biểu diễn:

```json
{
  "type": "relative_deadline",
  "duration": 5,
  "unit": "days",
  "anchor": "date_of_receipt",
  "resolved": false
}
```

---

# Phase 9: Ownership Extraction

Tìm:

```text
person
team
department
organization
```

gắn với action.

Ví dụ:

```text
"Nhân sự tổng hợp danh sách. Kế toán kiểm tra chi phí."
```

→

```text
Task A → HR
Task B → Accounting
```

Không nhầm owner giữa các câu.

---

# Phase 10: Detect Relationships

Document Analyst không chỉ extract entity riêng lẻ.

Phải hiểu:

```text
Person → owns → Task
Task → due → Deadline
Task → depends_on → Task
Requirement → applies_to → Department
Metric → belongs_to → KPI
```

Có thể biểu diễn:

```json
{
  "subject": "task_1",
  "relation": "depends_on",
  "object": "task_0"
}
```

---

# Phase 11: Summarization

Document Analyst hỗ trợ nhiều kiểu summary.

## Executive Summary

```text
3–7 ý quan trọng nhất
```

---

## Detailed Summary

Theo section.

---

## Action Summary

Chỉ tập trung:

```text
Việc cần làm
Người phụ trách
Deadline
```

---

## Risk Summary

Chỉ tập trung:

```text
risk
issue
missing information
conflict
```

---

## Study Summary

Với tài liệu học tập:

```text
concept
definition
formula
example
key point
```

---

# Summary Grounding Rule

Summary không được bổ sung kiến thức ngoài file trừ khi user yêu cầu.

Nếu muốn bổ sung:

```text
Source Content
```

và:

```text
Additional AI Explanation
```

phải tách rõ.

---

# Phase 12: Detect Contradictions

Kiểm tra mâu thuẫn.

Ví dụ:

```text
Page 2:
Deadline = 20/08

Page 8:
Deadline = 22/08
```

Output:

```json
{
  "type": "date_conflict",
  "values": [
    "2026-08-20",
    "2026-08-22"
  ],
  "severity": "HIGH"
}
```

Không tự chọn một giá trị nếu không có căn cứ.

---

# Phase 13: Detect Missing Information

Ví dụ:

Task có:

```text
action
deadline
```

nhưng:

```text
owner = unknown
```

Output:

```text
Owner chưa được xác định trong tài liệu.
```

Không tự gán người phụ trách.

---

# Phase 14: Document Quality Assessment

Có thể đánh giá:

```text
contentCompleteness
structureQuality
extractionConfidence
ambiguity
dataConsistency
```

Không cần score mọi tài liệu.

Chỉ dùng khi có ích.

Ví dụ:

```json
{
  "quality": {
    "extractionConfidence": 0.91,
    "ambiguity": "LOW",
    "missingCriticalFields": 1
  }
}
```

---

# Phase 15: Build Evidence Map

Mỗi fact quan trọng nên có provenance.

Ví dụ:

```json
{
  "factId": "fact_21",
  "type": "deadline",
  "value": "2026-08-20",
  "evidence": [
    {
      "page": 4,
      "section": "Timeline",
      "chunkId": "chunk_17"
    }
  ]
}
```

**GATE: Không đưa critical fact vào actionable output nếu không có evidence hoặc confidence hợp lý.**

---

# Phase 16: Generate Suggested Actions

Sau analysis, Document Analyst có thể đề xuất:

```text
Create Task
Create Calendar Event
Create Reminder
Ask Document
Analyze Data
Build Study Plan
Build Work Plan
```

Nhưng mặc định:

```text
SUGGESTED / DRAFT
```

Không tự execute.

---

# Multi-Skill Orchestration

## Example 1 — Document → Tasks

User:

```text
"Đọc biên bản này và tạo các task cho tôi."
```

Pipeline:

```text
DocumentAnalyst
    ↓
Extract Action Items
    ↓
Validate Actions
    ↓
TaskManagerSkill
    ↓
SafetyConfirmation
    ↓
Create Tasks
    ↓
Verification
```

---

# Example 2 — Document → Calendar

User:

```text
"Tìm các deadline trong file và cho vào lịch."
```

Pipeline:

```text
DocumentAnalyst
    ↓
Extract Dates
    ↓
Resolve Dates
    ↓
CalendarAssistant
    ↓
Conflict Detection
    ↓
Calendar Draft
    ↓
Confirmation
    ↓
Execution
    ↓
Verification
```

---

# Example 3 — Document → Study Planner

User:

```text
"Đây là đề cương thi. Hãy lập lịch học."
```

Pipeline:

```text
DocumentAnalyst
    ↓
Extract Topics
    ↓
Extract Exam Date
    ↓
StudyWorkPlanner
    ↓
Calendar Context
    ↓
Plan
```

---

# Example 4 — Spreadsheet

User:

```text
"Đọc file KPI này và xem nhân viên nào có vấn đề."
```

Pipeline:

```text
DocumentAnalyst
    ↓
Detect XLSX
    ↓
Detect Workbook Schema
    ↓
DataAnalystSkill
    ↓
KPI Analysis
```

---

# Example 5 — Deep Question

User:

```text
"Dựa trên hợp đồng này, điều kiện thanh toán là gì?"
```

Small document:

```text
DocumentAnalyst
→ relevant section
→ grounded answer
```

Large indexed document:

```text
RAGQASkill
→ retrieve
→ grounded answer
```

---

# Skill Delegation Rules

## RAG QA

Delegate khi:

```text
large document
multi-turn questions
deep section lookup
semantic search required
multiple uploaded files
```

---

## Task Manager

Delegate khi action item cần trở thành task thật.

---

## Calendar Assistant

Delegate khi:

```text
deadline
meeting
event
schedule
```

cần ghi lịch.

---

## Reminder

Delegate khi user muốn được nhắc.

---

## Study & Work Planner

Delegate khi document chứa:

```text
goal
deadline
requirements
tasks
```

và user muốn kế hoạch thực hiện.

---

## Data Analyst

Delegate khi dữ liệu bảng cần:

```text
statistics
chart
trend
prediction
anomaly
aggregation
```

---

## Office Admin

Document Analyst có thể trở thành input layer cho:

```text
OfficeAdminSkill
```

với:

```text
công văn
biên bản
KPI
nhân sự
báo cáo
```

---

# Phase 17: Safety & Confirmation

Document analysis:

```text
READ-ONLY
```

không cần confirmation.

Nhưng các hành động như:

```text
create tasks
create events
update records
send information
delete information
```

phải đi qua SafetyConfirmationLayer theo risk policy.

---

# Never Execute Based on Low-Confidence Extraction

Ví dụ AI extract:

```json
{
  "deadline": "2026-08-20",
  "confidence": 0.42
}
```

Không được tự tạo Calendar Event.

Phải:

```text
requiresConfirmation = true
```

hoặc yêu cầu resolve thông tin.

---

# Phase 18: Verification

Sau khi delegate hành động:

```text
Document Analyst
→ Action Draft
→ Executor
→ Result
→ Read Back
→ Verify
```

Không được nói:

```text
"Đã tạo 8 task."
```

nếu chỉ extract được 8 action items.

Phải phân biệt:

```text
8 action items detected
```

với:

```text
8 task drafts generated
```

với:

```text
8 tasks created
```

với:

```text
8 tasks created and verified
```

---

# Action State Model

```text
EXTRACTED
    ↓
SUGGESTED
    ↓
DRAFT
    ↓
CONFIRMED
    ↓
EXECUTED
    ↓
VERIFIED
```

Không skip semantic meaning của state.

---

# Q&A Behaviour

Khi user hỏi:

```text
"Trong file này có deadline không?"
```

Document Analyst phải trả dựa vào evidence.

Nếu không tìm thấy:

```text
"Tôi không tìm thấy deadline rõ ràng trong tài liệu."
```

Không:

```text
"Có thể deadline là cuối tháng."
```

trừ khi ghi rõ đó chỉ là suy luận.

---

# RAG Preparation

Document Analyst có thể chịu trách nhiệm preprocessing cho RAG.

Pipeline:

```text
Document
→ Parse
→ Structure
→ Clean
→ Semantic Chunk
→ Metadata
→ Embedding
→ Vector Store
```

---

# Chunking Rules

Không chunk chỉ theo số ký tự.

Ưu tiên semantic boundaries:

```text
heading
section
paragraph
table
list
topic
```

Metadata mỗi chunk:

```json
{
  "documentId": "",
  "chunkId": "",
  "page": null,
  "section": "",
  "headingPath": [],
  "content": ""
}
```

---

# Chunk Quality

Không:

```text
cắt bảng giữa hàng
cắt heading khỏi paragraph
cắt requirement khỏi context
```

nếu tránh được.

---

# Table Handling

Table phải giữ structure.

Ví dụ:

```text
Employee | KPI | Target | Actual
```

không nên chuyển thành text vô cấu trúc nếu Data Analyst cần dùng.

Internal representation:

```json
{
  "tableId": "",
  "headers": [],
  "rows": [],
  "source": {}
}
```

---

# Spreadsheet Handling

Đối với XLSX:

Inspect:

```text
workbook
sheets
usedRange
headers
rowCount
columnCount
dataTypes
missingValues
```

Không chạy full statistical analysis nếu user chỉ hỏi:

```text
"File này có những sheet nào?"
```

---

# Performance Strategy

## Intent-based execution

Không chạy:

```text
full summary
+
all entities
+
all dates
+
all action items
+
RAG
+
data analysis
```

cho mọi file.

Chỉ chạy pipeline cần thiết.

---

# Large Document Strategy

Với tài liệu lớn:

```text
Map
→ Section Analysis
→ Reduce
→ Final Result
```

Không gửi toàn bộ tài liệu vào một prompt nếu vượt context hoặc gây lãng phí.

---

# Parallel Extraction

Các extraction độc lập có thể chạy song song:

```text
entities
dates
actions
requirements
```

sau khi parsing hoàn tất.

---

# Deterministic Processing

Không dùng LLM cho:

```text
file size
row count
date arithmetic
CSV parsing
sheet names
duplicate detection
numeric aggregation
```

nếu code có thể làm chính xác hơn.

---

# LLM Responsibilities

LLM phù hợp cho:

```text
document classification
semantic understanding
action extraction
requirement interpretation
summarization
relationship extraction
ambiguity detection
natural-language response
```

---

# Cache

Có thể cache:

```text
parsed document
document map
chunks
embeddings
metadata
```

Không parse lại file nếu nội dung không đổi.

Có thể sử dụng:

```text
contentHash
```

để detect duplicate upload.

---

# Duplicate Detection

Nếu file giống file đã có:

```text
SHA-256 / content hash
```

có thể detect.

Không index RAG lại nếu không cần.

---

# Input Schema

```json
{
  "userId": "",
  "documentId": "",
  "intent": "",
  "question": null,
  "options": {
    "summaryLevel": "short | normal | detailed",
    "extractActions": false,
    "extractDates": false,
    "extractEntities": false,
    "prepareRAG": false
  }
}
```

---

# Output Schema

```json
{
  "skill": "document-analyst",

  "document": {
    "id": "",
    "filename": "",
    "type": "",
    "language": "",
    "documentType": "",
    "processingStatus": ""
  },

  "analysis": {
    "summary": "",
    "keyPoints": [],
    "entities": [],
    "dates": [],
    "actions": [],
    "requirements": [],
    "risks": [],
    "contradictions": [],
    "missingInformation": []
  },

  "evidence": [],

  "quality": {
    "confidence": 0,
    "ambiguity": "LOW | MEDIUM | HIGH"
  },

  "suggestedActions": [],

  "delegations": [],

  "requiresConfirmation": false,

  "warnings": []
}
```

---

# Extracted Fact Schema

```ts
interface ExtractedFact<T = unknown> {
  id: string;

  type: FactType;

  value: T;

  evidenceLevel:
    | "DIRECT"
    | "INFERRED"
    | "UNCERTAIN"
    | "NOT_FOUND";

  confidence: number;

  source: {
    documentId: string;
    page?: number;
    section?: string;
    chunkId?: string;
  };
}
```

---

# Action Item Schema

```ts
interface ExtractedActionItem {
  id: string;

  title: string;

  description?: string;

  owner?: Entity;

  deadline?: ResolvedDate;

  priority?: Priority;

  requirementLevel:
    | "MANDATORY"
    | "RECOMMENDED"
    | "OPTIONAL"
    | "UNCERTAIN";

  dependencies: string[];

  confidence: number;

  source: EvidenceSource;

  status: "EXTRACTED";
}
```

---

# Document Analysis Result

```ts
interface DocumentAnalysisResult {
  success: boolean;

  documentId: string;

  documentType: string;

  confidence: number;

  summary?: DocumentSummary;

  facts: ExtractedFact[];

  entities: Entity[];

  actions: ExtractedActionItem[];

  dates: ExtractedDate[];

  requirements: Requirement[];

  contradictions: Contradiction[];

  warnings: string[];

  delegations: SkillDelegation[];

  suggestedActions: AgentAction[];

  error?: DocumentError;
}
```

---

# Deliver

## Default summary

```text
# PHÂN TÍCH TÀI LIỆU — <filename>

## Tóm tắt

<nội dung chính>

## Điểm quan trọng

1. ...
2. ...
3. ...

## Việc cần làm

| Công việc | Người phụ trách | Deadline | Mức độ |
|---|---|---|---|

## Ngày quan trọng

- ...

## Rủi ro / điểm cần chú ý

- ...

## Thông tin chưa rõ

- ...

## Có thể làm tiếp

[Hỏi về tài liệu]
[Tạo task]
[Tạo lịch]
[Tạo reminder]
[Lập kế hoạch]
[Phân tích dữ liệu]
```

Không bắt buộc hiển thị mọi section.

Response phải thích nghi với intent.

---

# Quick Summary Mode

User:

```text
"Tóm tắt nhanh."
```

Response nên ngắn:

```text
• Mục đích:
• 3 ý chính:
• Deadline:
• Việc cần làm:
```

Không xuất report dài.

---

# Action Mode

User:

```text
"Chỉ lấy việc tôi phải làm."
```

Chỉ trả:

```text
Action Items
```

Không bắt user đọc summary không cần thiết.

---

# Deadline Mode

User:

```text
"Tìm deadline."
```

Chỉ chạy và trả:

```text
Date
Context
Owner
Source
Confidence
```

---

# Anti-Patterns

## 1. Summary-only Skill

Không biến Document Analyst thành:

```text
upload
→ summarize
→ done
```

---

## 2. Hallucinated Facts

Không thêm kiến thức ngoài tài liệu rồi nói như tài liệu đã đề cập.

---

## 3. Fake Deadline

Không tự tạo deadline nếu file không có.

---

## 4. Task Spam

Không biến mọi câu mang tính mô tả thành task.

---

## 5. Missing Provenance

Không trả critical fact mà mất nguồn.

---

## 6. Flatten Everything

Không biến table, heading, list thành một khối text nếu structure cần thiết.

---

## 7. Full Analysis Every Time

Không chạy tất cả pipeline khi user chỉ hỏi một câu đơn giản.

---

## 8. Wrong Tool Ownership

Document Analyst không tự:

```text
createCalendarEvent()
deleteTask()
sendNotification()
```

nếu có skill chuyên trách.

---

## 9. Silent Inference

Không nói:

```text
"John phụ trách."
```

nếu chỉ suy luận.

Phải:

```text
"Có khả năng John phụ trách..."
```

và đánh dấu inference.

---

## 10. Hide Missing Data

Không bỏ qua field quan trọng mà không báo.

---

## 11. Fake Data Analysis

Không dùng LLM để tự tính statistics từ bảng lớn nếu deterministic computation có thể làm chính xác.

---

## 12. Duplicate Indexing

Không embedding lại cùng một document không thay đổi.

---

# Recovery

## File unreadable

Return:

```text
DOCUMENT_UNREADABLE
```

Không đoán nội dung.

---

## Empty extraction

Return:

```text
NO_EXTRACTABLE_CONTENT
```

---

## Unsupported type

Return:

```text
UNSUPPORTED_FILE_TYPE
```

---

## Password protected

Return:

```text
DOCUMENT_PASSWORD_REQUIRED
```

---

## Parsing partially fails

Phân tích phần đọc được.

Output:

```text
PARTIAL_ANALYSIS
```

và nói phần nào không đọc được.

---

## Table parser fails

Không tự bịa dữ liệu table.

Có thể:

```text
fallback extraction
```

nhưng phải đánh dấu confidence thấp hơn.

---

## Deadline ambiguous

Return:

```text
AMBIGUOUS_DATE
```

Không tự tạo event.

---

## Action owner missing

Giữ:

```text
owner = null
```

---

## RAG unavailable

Có thể trả analysis hiện tại.

Không fake retrieval.

---

## Data Analyst unavailable

Có thể mô tả schema cơ bản.

Không giả vờ đã chạy statistical analysis.

---

# Error Types

```text
DOCUMENT_NOT_FOUND
DOCUMENT_UNREADABLE
DOCUMENT_CORRUPTED
DOCUMENT_PASSWORD_REQUIRED
UNSUPPORTED_FILE_TYPE
NO_EXTRACTABLE_CONTENT
PARSING_FAILED
PARTIAL_ANALYSIS
TABLE_EXTRACTION_FAILED
LOW_CONFIDENCE
AMBIGUOUS_DATE
CONFLICTING_INFORMATION
RAG_UNAVAILABLE
DATA_ANALYST_UNAVAILABLE
ACTION_EXTRACTION_FAILED
PERMISSION_DENIED
EXECUTION_FAILED
VERIFICATION_FAILED
```

---

# Observability

Log:

```text
requestId
userId
documentId
fileType
documentType
processingMode
pageCount
chunkCount
processingLatency
parserUsed
selectedExtractors
confidence
delegatedSkills
errors
```

Không log:

```text
password
API key
auth token
sensitive secrets
```

Nội dung document nhạy cảm không nên được log toàn bộ chỉ để debug.

---

# Testing

Phải test ít nhất:

## PDF Summary

```text
"Tóm tắt file PDF."
```

---

## DOCX Action Extraction

Tài liệu có 5 action items.

Expected:

```text
5 valid actions
```

không tạo task từ descriptive sentences.

---

## Deadline Extraction

Có:

```text
Deadline 20/08/2026
```

Expected normalized date chính xác.

---

## Ambiguous Date

```text
"nộp ngày 20/08"
```

nhưng year không thể xác định.

Expected:

```text
AMBIGUOUS_DATE
```

hoặc confidence tương ứng.

---

## Relative Deadline

```text
"trong vòng 5 ngày kể từ ngày ký"
```

Expected relationship được giữ.

---

## Owner Extraction

Hai phòng ban có hai nhiệm vụ khác nhau.

Không gán sai owner.

---

## Contradicting Deadlines

Page 2:

```text
20/08
```

Page 7:

```text
22/08
```

Expected:

```text
CONFLICTING_INFORMATION
```

---

## No Deadline

Không hallucinate.

---

## Descriptive Sentence

```text
"AI giúp tăng năng suất."
```

Không tạo task.

---

## Recommendation

```text
"Nên cân nhắc nâng cấp hệ thống."
```

Phân loại:

```text
RECOMMENDED
```

không `MANDATORY`.

---

## Spreadsheet

Detect:

```text
sheet names
headers
rows
columns
```

---

## Large Document

Chunking không phá section structure.

---

## Duplicate File

Không index lại nếu content hash giống.

---

## Deep QA

Delegate đúng RAG QA.

---

## Data Analysis Request

Delegate đúng Data Analyst.

---

## Task Creation

Extract:

```text
EXTRACTED
```

→ draft → confirmation → execution → verification.

---

## Partial Parsing Failure

Phải trả partial results thay vì crash.

---

## Low Confidence Extraction

Không tạo external action.

---

# Acceptance Criteria

Document Analyst hoàn chỉnh khi có thể:

1. Đọc đúng các file được hỗ trợ.
2. Validate file trước khi phân tích.
3. Phân loại loại tài liệu.
4. Phát hiện language.
5. Giữ document structure.
6. Hiểu intent user.
7. Tóm tắt chính xác.
8. Extract key facts.
9. Extract entities.
10. Extract dates/deadlines.
11. Extract owner.
12. Extract action items.
13. Phân biệt mandatory và recommendation.
14. Extract requirements.
15. Extract numbers + units.
16. Extract relationships.
17. Phát hiện contradiction.
18. Phát hiện missing information.
19. Giữ provenance.
20. Gắn confidence.
21. Không hallucinate khi thiếu evidence.
22. Chuẩn bị tài liệu cho RAG.
23. Delegate deep QA sang RAG.
24. Delegate spreadsheet analysis sang Data Analyst.
25. Delegate planning sang Study & Work Planner.
26. Delegate task execution sang Task Manager.
27. Delegate calendar sang Calendar Assistant.
28. Delegate reminder sang Reminder Skill.
29. Không tự mutation data.
30. Hỗ trợ large document.
31. Không chạy pipeline thừa.
32. Cache parsing/chunking hợp lý.
33. Detect duplicate documents.
34. Hỗ trợ partial recovery.
35. Phân biệt Extracted / Suggested / Draft / Executed / Verified.

---

# Final Rule

Document Analyst không chỉ phải trả lời:

```text
"File này nói về..."
```

Nó phải có khả năng biến:

```text
Raw Document
      ↓
File Validation
      ↓
Parsing
      ↓
Document Classification
      ↓
Structure Understanding
      ↓
Semantic Understanding
      ↓
Facts + Entities + Dates
      ↓
Actions + Requirements + Relationships
      ↓
Evidence Mapping
      ↓
Contradiction / Missing Data Detection
      ↓
Structured Knowledge
      ↓
Task / Calendar / Reminder / Planner / RAG / Data Analyst
```

Mọi kết quả phải tuân thủ nguyên tắc:

```text
NO EVIDENCE
    ↓
NO FACT CLAIM
```

và:

```text
EXTRACTED INFORMATION
≠
EXECUTED ACTION
```

Mục tiêu cuối cùng:

**Document Analyst phải giúp TamCam AI không chỉ "đọc được file", mà thực sự hiểu file chứa thông tin gì, việc gì cần làm, khi nào cần làm, ai liên quan, dữ liệu nào đáng chú ý và skill nào cần được gọi tiếp để biến tài liệu thành hành động thực tế.**