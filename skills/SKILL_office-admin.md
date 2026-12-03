---
name: office-admin
description: "Hỗ trợ vận hành công việc văn phòng và hành chính bằng cách tiếp nhận yêu cầu, đọc tài liệu, phân loại nghiệp vụ, trích xuất việc cần làm, deadline, người phụ trách, KPI, tình trạng xử lý và tạo workflow phù hợp. Dùng cho công văn, biên bản, báo cáo, nhân sự, KPI, lịch nhắc, hồ sơ, checklist, quy trình nội bộ và các tác vụ office operations. Skill đóng vai trò điều phối nghiệp vụ, kết hợp Document Analyst, Task Manager, Calendar Assistant, Reminder, Data Analyst, Memory và RAG QA; không tự thực hiện thao tác nguy hiểm hoặc ghi dữ liệu khi chưa đủ bằng chứng và quyền hạn."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: office-operations
  type: workflow-skill
---

# Office Admin

## Purpose

Office Admin là skill hỗ trợ **Office Operations / Administrative Workflow** của TamCam AI.

Skill này KHÔNG chỉ là:

```text
đọc công văn
→ tóm tắt
```

Mà phải có khả năng biến yêu cầu văn phòng thành workflow:

```text
Office Request
    ↓
Understand Intent
    ↓
Identify Business Context
    ↓
Read Relevant Documents
    ↓
Extract Facts / Actions / Deadlines / Owners
    ↓
Validate
    ↓
Build Workflow
    ↓
Prioritize
    ↓
Delegate Tasks
    ↓
Schedule / Remind
    ↓
Track Status
    ↓
Generate Report
```

Mục tiêu:

**Biến công việc hành chính từ xử lý thủ công, phân tán và dễ quên thành quy trình rõ ràng, có người phụ trách, deadline, trạng thái và bước tiếp theo.**

---

# Supported Domains

Office Admin phải hỗ trợ nhiều nhóm nghiệp vụ.

| Domain | Ví dụ |
|---|---|
| Administrative | công văn, thông báo, biểu mẫu, hồ sơ |
| Human Resources | nhân sự, onboarding, nghỉ phép, hồ sơ |
| KPI | KPI cá nhân/phòng ban, đánh giá tiến độ |
| Reporting | báo cáo ngày/tuần/tháng |
| Meeting | biên bản, action items, follow-up |
| Task Coordination | giao việc, checklist, deadline |
| Scheduling | meeting, lịch nhắc, lịch xử lý |
| Documentation | SOP, policy, quy trình |
| Operations | ticket, xử lý yêu cầu, follow-up |
| Internal Communication | thông báo, yêu cầu nội bộ |
| Compliance Support | kiểm tra deadline, hồ sơ bắt buộc |
| Logistics Office | đơn, ticket, shipment support, đối soát |

Không hard-code skill cho một phòng ban duy nhất.

---

# When to Use This Skill

Use this skill khi người dùng muốn:

- Xử lý công văn
- Đọc và phân loại thông báo
- Xác định việc cần làm từ văn bản
- Theo dõi KPI
- Tạo báo cáo
- Xử lý danh sách nhân sự
- Lập checklist công việc
- Theo dõi tiến độ xử lý
- Tạo deadline
- Tạo reminder
- Chuẩn bị meeting
- Tổng hợp biên bản
- Tạo action items
- Theo dõi hồ sơ
- Lập kế hoạch công việc văn phòng
- Xử lý ticket
- Theo dõi yêu cầu giữa nhiều phòng ban
- Tạo báo cáo định kỳ
- Kiểm tra task quá hạn
- Chuẩn hóa workflow nội bộ

Ví dụ:

```text
"Đọc công văn này và cho tôi biết phải làm gì."
```

```text
"Tổng hợp KPI tháng này."
```

```text
"Biên bản họp này có những việc nào phải follow-up?"
```

```text
"Nhắc tôi gửi báo cáo nhân sự vào cuối tháng."
```

```text
"Tôi có danh sách ticket này, phân loại và ưu tiên giúp tôi."
```

```text
"Cho tôi biết task nào đang quá hạn."
```

```text
"Lập checklist onboarding nhân viên mới."
```

```text
"Chuẩn bị báo cáo tuần từ các task đã hoàn thành."
```

```text
"Phân công các việc trong công văn cho từng bộ phận."
```

---

# DO NOT Use This Skill As Primary Skill When

## Pure Document Reading

Nếu user chỉ muốn:

```text
"Tóm tắt file này."
```

→ `DocumentAnalystSkill`

---

## Pure Data Analysis

Nếu yêu cầu chính là:

```text
phân tích Excel
thống kê
biểu đồ
forecast
anomaly
```

→ `DataAnalystSkill`

---

## Pure Scheduling

Nếu user đã biết chính xác:

```text
"Đặt meeting 15:00 thứ Hai."
```

→ `CalendarAssistantSkill`

---

## Pure Task Creation

```text
"Tạo task gửi email cho khách."
```

→ `TaskManagerSkill`

---

## Pure Reminder

```text
"Nhắc tôi lúc 8 giờ."
```

→ `ReminderSkill`

---

## Deep Document QA

Nếu cần hỏi sâu trong tài liệu lớn:

→ `RAGQASkill`

Office Admin chỉ nên là skill chính khi yêu cầu có **ngữ cảnh nghiệp vụ văn phòng hoặc workflow nhiều bước**.

---

# Core Principle

**KHÔNG CHỈ TRẢ LỜI “CÓ VIỆC GÌ” — PHẢI XÁC ĐỊNH “AI LÀM GÌ, AI PHỤ TRÁCH, KHI NÀO XONG, TRẠNG THÁI RA SAO”.**

Một workflow tốt phải trả lời được:

```text
WHAT
WHO
WHEN
STATUS
PRIORITY
NEXT ACTION
EVIDENCE
```

---

# Office Workflow Model

Mỗi yêu cầu văn phòng nên được map về:

```text
Request
→ Case
→ Actions
→ Owners
→ Deadlines
→ Dependencies
→ Status
→ Evidence
→ Follow-up
```

---

# Office Case Types

Có thể phân loại:

```text
DOCUMENT_PROCESSING
KPI_REVIEW
HR_REQUEST
MEETING_FOLLOWUP
REPORTING
APPROVAL
TASK_COORDINATION
TICKET_PROCESSING
DEADLINE_TRACKING
POLICY_CHECK
WORKFLOW_AUTOMATION
GENERAL_ADMIN
```

Nếu không chắc:

```text
UNKNOWN
```

Không ép classification khi confidence thấp.

---

# Phase 1: Understand the Request

Extract:

```text
primaryIntent
businessDomain
caseType
requestedOutcome
deadline
affectedPeople
affectedDepartment
urgency
```

Ví dụ:

User:

```text
"Đọc công văn này và phân công việc cần làm."
```

Intent:

```json
{
  "primaryIntent": "process_document",
  "caseType": "DOCUMENT_PROCESSING",
  "requestedOutcome": [
    "extract_actions",
    "assign_owners"
  ]
}
```

**GATE: Không chạy workflow nếu chưa hiểu user muốn đầu ra gì.**

---

# Phase 2: Gather Context

Office Admin lấy context cần thiết từ:

```text
current request
uploaded documents
active tasks
calendar
employee/team info
memory
previous related cases
policy / SOP
data files
```

Chỉ lấy context liên quan.

Không dump toàn bộ:

```text
tasks
documents
employee data
calendar history
```

vào một prompt.

---

# Context Priority

Ưu tiên:

```text
1. Yêu cầu hiện tại
2. Tài liệu nghiệp vụ
3. Task / Calendar thực tế
4. SOP / policy
5. User-confirmed information
6. Memory
7. AI inference
```

Không để inference ghi đè source data.

---

# Phase 3: Classify the Office Case

Ví dụ:

```text
"Có công văn yêu cầu gửi báo cáo trước ngày 20."
```

→

```text
DOCUMENT_PROCESSING
+
REPORTING
+
DEADLINE_TRACKING
```

Một request có thể có nhiều case type.

Output:

```json
{
  "primaryCase": "DOCUMENT_PROCESSING",
  "secondaryCases": [
    "REPORTING",
    "DEADLINE_TRACKING"
  ],
  "confidence": 0.94
}
```

---

# Phase 4: Identify Required Skills

Office Admin phải đóng vai trò orchestrator nghiệp vụ.

Ví dụ:

```text
Công văn
```

có thể cần:

```text
DocumentAnalyst
→ TaskManager
→ CalendarAssistant
→ Reminder
```

Ví dụ:

```text
KPI Excel
```

có thể cần:

```text
DocumentAnalyst
→ DataAnalyst
→ OfficeAdmin
→ Reporting
```

---

# Skill Routing Matrix

| Requirement | Delegate |
|---|---|
| đọc file | Document Analyst |
| hỏi sâu tài liệu | RAG QA |
| phân tích Excel/KPI | Data Analyst |
| tạo task | Task Manager |
| tạo lịch | Calendar Assistant |
| reminder | Reminder |
| lập kế hoạch | Study & Work Planner |
| memory preference | Memory |
| safety | Safety Confirmation |

**GATE: Không tự làm việc thuộc quyền của skill chuyên trách nếu skill đó khả dụng.**

---

# Phase 5: Extract Office Actions

Các action cần được chuẩn hóa.

Ví dụ:

```text
"Gửi báo cáo KPI cho phòng Nhân sự trước ngày 20/08."
```

Extract:

```json
{
  "title": "Gửi báo cáo KPI",
  "owner": null,
  "recipient": "Phòng Nhân sự",
  "deadline": "2026-08-20",
  "type": "REPORTING",
  "priority": "HIGH",
  "status": "EXTRACTED"
}
```

Không tự gán owner nếu tài liệu không nêu rõ.

---

# Office Action Schema

```ts
interface OfficeAction {
  id: string;

  caseId: string;

  title: string;

  description?: string;

  type: OfficeActionType;

  owner?: Entity;

  department?: Entity;

  recipient?: Entity;

  deadline?: DateValue;

  priority: Priority;

  dependencies: string[];

  evidence: Evidence[];

  confidence: number;

  status:
    | "EXTRACTED"
    | "SUGGESTED"
    | "DRAFT"
    | "CONFIRMED"
    | "EXECUTED"
    | "VERIFIED";
}
```

---

# Phase 6: Determine Responsibility

Office Admin phải phân biệt:

```text
owner
assignee
approver
reviewer
recipient
requester
```

Không nhập các vai trò này làm một.

Ví dụ:

```text
Người lập báo cáo: A
Người duyệt: B
Người nhận: HR
```

Internal:

```json
{
  "owner": "A",
  "approver": "B",
  "recipient": "HR"
}
```

---

# Responsibility Rules

Nếu tài liệu không xác định người phụ trách:

```text
owner = null
```

Có thể đề xuất:

```text
"Cần xác định người phụ trách."
```

Không tự gán.

---

# Phase 7: Deadline Analysis

Phân loại deadline:

```text
HARD_DEADLINE
SOFT_DEADLINE
INTERNAL_TARGET
RECURRING_DEADLINE
UNKNOWN
```

Ví dụ:

```text
"Phải nộp trước 17:00 ngày 20/08."
```

→ HARD_DEADLINE

```text
"Nên hoàn thành trong tuần."
```

→ SOFT_DEADLINE

---

# Deadline Risk

Tính:

```text
timeRemaining
workRemaining
dependencyRisk
approvalRisk
```

Có thể trả:

```text
LOW
MEDIUM
HIGH
CRITICAL
```

Không chỉ nhìn ngày deadline.

---

# Phase 8: Prioritize

Ưu tiên dựa trên:

```text
urgency
businessImpact
deadline
dependency
risk
approval requirement
external dependency
```

Có thể dùng:

```text
P0 Critical
P1 High
P2 Medium
P3 Low
```

---

# Priority Examples

## P0

```text
deadline hôm nay
ảnh hưởng pháp lý / vận hành
blocking nhiều người
```

## P1

```text
deadline gần
ảnh hưởng KPI
```

## P2

```text
quan trọng nhưng chưa gấp
```

## P3

```text
có thể trì hoãn
```

---

# Phase 9: Build Workflow

Office Admin phải xác định thứ tự.

Ví dụ:

```text
Nhận công văn
    ↓
Đọc nội dung
    ↓
Xác định yêu cầu
    ↓
Chuẩn bị dữ liệu
    ↓
Lập báo cáo
    ↓
Review
    ↓
Approval
    ↓
Submit
```

Không schedule:

```text
Submit
```

trước:

```text
Approval
```

---

# Dependency Schema

```json
{
  "from": "task_01",
  "to": "task_02",
  "type": "BLOCKS"
}
```

Các loại:

```text
BLOCKS
REQUIRES
APPROVAL_BEFORE
REVIEW_BEFORE
DATA_REQUIRED
```

---

# Phase 10: Create Checklist

Với workflow nhiều bước, Office Admin có thể tạo checklist draft.

Ví dụ:

```text
Báo cáo tháng
```

→

```text
- Thu thập dữ liệu
- Kiểm tra dữ liệu
- Tổng hợp
- Viết báo cáo
- Review
- Duyệt
- Gửi
```

Không chia quá nhỏ nếu không cần.

---

# Phase 11: Handle KPI

Office Admin KHÔNG tự tính toán dữ liệu phức tạp bằng LLM.

Pipeline:

```text
KPI file
    ↓
DocumentAnalyst
    ↓
DataAnalyst
    ↓
metrics
    ↓
OfficeAdmin
    ↓
business interpretation
    ↓
actions
```

---

# KPI Quick Reference

Có thể hỗ trợ:

```text
target
actual
variance
completionRate
trend
ranking
status
```

Ví dụ:

```text
Target: 100
Actual: 82
Completion: 82%
```

Tính toán bằng deterministic code.

---

# KPI Status

Ví dụ:

```text
>= 100% → ACHIEVED
90–99% → NEAR_TARGET
70–89% → AT_RISK
<70% → CRITICAL
```

Chỉ dùng rule này nếu business không có rule riêng.

Nếu company có KPI policy riêng → policy phải override default.

---

# Phase 12: Human Resources Workflows

Office Admin có thể hỗ trợ:

```text
onboarding
offboarding
leave request
employee document tracking
training
evaluation
attendance
birthday reminder
contract expiry
probation expiry
```

Nhưng phải tôn trọng:

```text
permission
privacy
access scope
```

---

# HR Example

```text
"Nhân viên mới bắt đầu thứ Hai."
```

Có thể tạo:

```text
Onboarding Checklist
```

gồm:

```text
account
equipment
policy
training
manager meeting
probation review
```

nhưng không tự gửi dữ liệu hay tạo tài khoản nếu không có tool và authorization.

---

# Phase 13: Meeting Workflow

User:

```text
"Đọc biên bản họp và xử lý việc cần làm."
```

Pipeline:

```text
DocumentAnalyst
→ extract decisions
→ extract action items
→ extract owners
→ extract deadlines
→ TaskManager
→ Reminder
```

---

# Meeting Output

Phân biệt:

```text
DECISION
ACTION_ITEM
OPEN_QUESTION
RISK
FOLLOW_UP
```

Không biến mọi discussion thành task.

---

# Phase 14: Reporting

Office Admin có thể tạo báo cáo từ dữ liệu đã xác minh.

Các loại:

```text
Daily Report
Weekly Report
Monthly Report
KPI Report
Task Progress Report
Ticket Report
Department Report
Executive Summary
```

---

# Reporting Principle

Báo cáo phải phân biệt:

```text
Facts
Metrics
Analysis
Risks
Recommendations
```

Không trộn inference vào fact.

---

# Report Structure

```text
Summary
Progress
Completed
In Progress
Overdue
Risks
Blockers
Next Actions
```

---

# Phase 15: Ticket / Request Processing

Mỗi ticket có thể có:

```json
{
  "id": "",
  "category": "",
  "priority": "",
  "requester": "",
  "owner": "",
  "createdAt": "",
  "deadline": "",
  "status": "",
  "resolution": null
}
```

---

# Ticket Classification

Ví dụ:

```text
CONSULTATION
COMPLAINT
TECHNICAL
PAYMENT
ORDER
DELIVERY
HR
ADMIN
OTHER
```

Classification phải dựa vào nội dung, không chỉ keyword đơn giản.

---

# SLA Tracking

Nếu có SLA:

```text
createdAt
+
allowedResolutionTime
→ dueAt
```

Tính bằng code.

Có thể trả:

```text
ON_TIME
WARNING
OVERDUE
CRITICAL
```

Không tự invent SLA nếu không có policy.

---

# Phase 16: Detect Overdue Work

Task overdue nếu:

```text
currentTime > deadline
AND
status != completed
```

Không dùng LLM để tính.

---

# Overdue Result

```json
{
  "taskId": "",
  "deadline": "",
  "overdueMinutes": 0,
  "severity": ""
}
```

---

# Phase 17: Detect Workflow Risks

Kiểm tra:

```text
missing owner
missing deadline
blocked task
approval pending
dependency missing
duplicate task
overdue
conflicting information
missing document
missing data
```

---

# Risk Levels

```text
INFO
LOW
MEDIUM
HIGH
CRITICAL
```

---

# Phase 18: Generate Action Plan

Sau khi hiểu nghiệp vụ:

```text
Actions
→ Priority
→ Owner
→ Deadline
→ Dependencies
→ Status
```

Output:

```json
{
  "actions": [],
  "risks": [],
  "reminders": [],
  "calendarDrafts": [],
  "taskDrafts": []
}
```

---

# Phase 19: Calendar Integration

Office Admin delegate:

```text
CalendarAssistant
```

khi có:

```text
meeting
deadline
review date
follow-up date
approval date
recurring report
```

---

# Calendar Rules

Không tạo event chỉ vì tài liệu có ngày.

Ví dụ:

```text
"Ngày thành lập công ty: 01/01/2010"
```

Không phải Calendar action.

Phải hiểu semantic intent của date.

---

# Phase 20: Reminder Integration

Reminder hữu ích với:

```text
deadline
follow-up
recurring report
birthday
contract expiration
probation review
meeting preparation
```

Nhưng:

```text
OfficeAdmin
→ ReminderSkill
```

không tự gửi notification.

---

# Phase 21: Task Manager Integration

TaskManager chịu trách nhiệm:

```text
create
update
complete
delete
assign
status
checklist
```

Office Admin chỉ tạo:

```text
TaskDraft
```

---

# Phase 22: Planner Integration

Nếu office workflow lớn:

```text
"Hoàn thành báo cáo tháng trong tuần này."
```

Có thể:

```text
OfficeAdmin
→ StudyWorkPlanner
→ Calendar
```

Planner chịu trách nhiệm phân bổ thời gian.

Office Admin chịu trách nhiệm nghiệp vụ.

---

# Phase 23: Document Integration

Nếu có file:

```text
OfficeAdmin
→ DocumentAnalyst
```

Document Analyst trả:

```text
facts
actions
dates
entities
requirements
```

Office Admin dùng chúng để xây workflow.

---

# Phase 24: Data Analyst Integration

Ví dụ:

```text
"Phân tích KPI và cho biết ai cần follow-up."
```

Pipeline:

```text
DataAnalyst
→ metrics
→ anomalies
→ trends
→ OfficeAdmin
→ business action
```

---

# Phase 25: RAG Integration

Nếu cần hỏi:

```text
"Quy trình xin nghỉ phép yêu cầu những gì?"
```

và policy nằm trong kho tài liệu:

```text
RAGQA
→ evidence
→ OfficeAdmin
→ workflow answer
```

---

# Phase 26: Memory Integration

Memory có thể lưu:

```text
regular report day
preferred meeting time
department
recurring responsibilities
stable workflow preferences
```

Không lưu dữ liệu ngẫu nhiên.

---

# Memory Override Rule

Current request:

```text
"Tháng này báo cáo nộp ngày 25."
```

override memory:

```text
"Thông thường nộp ngày 20."
```

---

# Phase 27: Safety & Permissions

Office Admin thường liên quan dữ liệu nghiệp vụ.

Trước action:

```text
checkPermission
checkOwnership
checkScope
checkRisk
```

---

# High-Risk Actions

Confirmation bắt buộc với:

```text
delete records
bulk update
bulk assignment
send external communication
modify employee records
modify KPI
change approval status
overwrite documents
cancel meetings
```

---

# Sensitive Data Rule

Office Admin không được:

```text
expose unrelated employee information
access out-of-scope records
include sensitive data unnecessarily
```

Chỉ lấy dữ liệu cần thiết cho task.

---

# Action Model

Mọi write action phải structured.

```json
{
  "id": "action_01",
  "type": "task.create",
  "sourceSkill": "office-admin",
  "risk": "LOW",
  "requiresConfirmation": false,
  "payload": {},
  "status": "DRAFT"
}
```

---

# Possible Action Types

```text
task.create
task.update
task.assign
task.complete

calendar.create
calendar.update

reminder.create

report.generate

case.update

notification.prepare
```

---

# Phase 28: Confirmation

Office Admin có thể tự:

```text
read
analyze
summarize
classify
prioritize
create draft
```

Nhưng phải xác nhận theo policy trước action rủi ro.

---

# Phase 29: Execution

Execution phải delegate đúng tool/skill.

Ví dụ:

```text
OfficeAdmin
→ TaskManager.createTask()
```

Không:

```text
OfficeAdmin
→ direct database mutation
```

nếu Task Manager đã quản lý domain đó.

---

# Phase 30: Verification

Sau write action:

```text
execute
→ get ID
→ read back
→ compare
→ verify
```

Ví dụ:

```text
Task created
→ taskId
→ TaskManager.getTask(taskId)
→ compare
→ VERIFIED
```

---

# State Model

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

Không được báo:

```text
"Đã xử lý"
```

nếu chỉ đang ở `DRAFT`.

---

# Phase 31: Track Progress

Office Admin phải hiểu:

```text
NOT_STARTED
IN_PROGRESS
BLOCKED
WAITING_APPROVAL
WAITING_EXTERNAL
COMPLETED
OVERDUE
CANCELLED
```

---

# Progress Metrics

Có thể tính:

```text
totalTasks
completedTasks
inProgressTasks
overdueTasks
completionRate
onTimeRate
```

---

# Phase 32: Follow-Up Engine

Office workflow thường không kết thúc sau một action.

Ví dụ:

```text
Submit report
    ↓
Wait approval
    ↓
Follow-up
```

Office Admin phải nhận biết:

```text
nextAction
```

---

# Follow-Up Schema

```json
{
  "trigger": "WAITING_APPROVAL",
  "after": "2 days",
  "action": "follow_up"
}
```

Execution thực tế phải delegate Reminder/Automation system nếu có.

---

# Phase 33: Recurring Work

Hỗ trợ:

```text
daily reports
weekly reports
monthly KPI
attendance
payroll preparation
contract review
birthday reminder
```

Phải phân biệt:

```text
recurring task
```

với:

```text
recurring reminder
```

---

# Phase 34: Office Intelligence

Office Admin không chỉ theo dõi task.

Có thể phát hiện:

```text
repeated overdue
workflow bottleneck
approval delay
workload imbalance
high ticket volume
recurring issue
```

Nhưng phải dựa trên dữ liệu.

Không suy diễn nếu sample quá nhỏ.

---

# Workflow Health

Có thể tính:

```text
completionRate
overdueRate
averageResolutionTime
approvalDelay
backlog
```

nếu có dữ liệu.

---

# Phase 35: Deliver

Default response:

```text
# OFFICE WORKFLOW — <Case>

## Tổng quan

Yêu cầu:
Deadline:
Trạng thái:
Mức ưu tiên:

## Việc cần làm

| Việc | Người phụ trách | Deadline | Trạng thái |

## Ưu tiên ngay

1. ...
2. ...

## Đang chờ

- ...

## Rủi ro

- ...

## Việc tiếp theo

- ...

## Có thể thực hiện

[Tạo Task]
[Tạo lịch]
[Tạo Reminder]
[Lập báo cáo]
[Theo dõi tiến độ]
```

Không bắt buộc trả đủ mọi section.

---

# Quick Mode

User:

```text
"Công văn này tôi cần làm gì?"
```

Trả ngắn:

```text
Bạn cần làm 3 việc:

1. ...
2. ...
3. ...

Deadline:
Người phụ trách:
Điểm cần xác nhận:
```

---

# KPI Mode

```text
# KPI SUMMARY

Target:
Actual:
Completion:
Status:

## At Risk
...

## Recommended Actions
...
```

---

# Meeting Mode

```text
# MEETING FOLLOW-UP

## Decisions
...

## Action Items
...

## Open Questions
...

## Follow-up
...
```

---

# Ticket Mode

```text
# TICKET SUMMARY

Total:
Open:
Overdue:
Critical:

## P0
...

## P1
...
```

---

# Input Schema

```json
{
  "userId": "",
  "intent": "",
  "caseId": null,

  "context": {
    "documentIds": [],
    "taskIds": [],
    "dateRange": null
  },

  "options": {
    "generateTasks": false,
    "generateCalendar": false,
    "generateReminders": false,
    "generateReport": false
  }
}
```

---

# Output Schema

```json
{
  "skill": "office-admin",

  "case": {
    "id": "",
    "type": "",
    "domain": "",
    "status": "",
    "priority": ""
  },

  "summary": "",

  "actions": [],

  "responsibilities": [],

  "deadlines": [],

  "risks": [],

  "dependencies": [],

  "metrics": {},

  "suggestedActions": [],

  "delegations": [],

  "warnings": [],

  "requiresConfirmation": false
}
```

---

# Office Admin Result

```ts
interface OfficeAdminResult {
  success: boolean;

  caseId?: string;

  caseType: OfficeCaseType;

  confidence: number;

  summary?: string;

  actions: OfficeAction[];

  risks: OfficeRisk[];

  metrics?: OfficeMetrics;

  dependencies: Dependency[];

  delegations: SkillDelegation[];

  agentActions: AgentAction[];

  requiresConfirmation: boolean;

  warnings: string[];

  error?: OfficeAdminError;
}
```

---

# Anti-Patterns

## 1. Generic Office Chatbot

Không chỉ trả:

```text
"Bạn nên hoàn thành báo cáo sớm."
```

Phải xác định:

```text
what
who
when
priority
next step
```

---

## 2. Fake Assignment

Không gán:

```text
Nguyễn Văn A
```

nếu không có evidence.

---

## 3. Fake Deadline

Không tạo deadline nếu nguồn không có.

---

## 4. Fake KPI

Không tự tính hoặc invent KPI.

---

## 5. Direct Mutation

Không tự sửa task/calendar/employee records bypass skill chuyên trách.

---

## 6. Everything Is a Task

Không biến:

```text
discussion
information
reference
decision
```

thành task.

---

## 7. Ignore Workflow Dependency

Không gửi báo cáo trước bước approval nếu quy trình yêu cầu duyệt.

---

## 8. Ignore Permissions

Không xử lý HR/KPI records ngoài quyền user.

---

## 9. Full Workflow for Simple Request

Không chạy 20 bước khi user chỉ muốn:

```text
"Deadline là ngày nào?"
```

---

## 10. Silent Assumption

Không suy luận owner hoặc status rồi trình bày như fact.

---

## 11. LLM Arithmetic

Không dùng LLM để tính:

```text
overdue
completion %
SLA
variance
dates
```

nếu deterministic code làm tốt hơn.

---

## 12. Fake Execution

Không nói:

```text
"Đã gửi báo cáo."
```

nếu không có tool gửi.

---

## 13. Duplicate Tasks

Không tạo cùng task nhiều lần từ cùng công văn.

---

## 14. Ignore Existing Records

Trước khi create:

```text
search / deduplicate
```

---

# Recovery

## Document unavailable

```text
DOCUMENT_UNAVAILABLE
```

Có thể xử lý từ thông tin user cung cấp.

---

## Task system unavailable

Tạo:

```text
TaskDraft
```

Không fake creation.

---

## Calendar unavailable

Tạo:

```text
CalendarDraft
```

---

## Reminder unavailable

Trả reminder suggestion.

---

## Data Analyst unavailable

Không fake KPI analysis.

Chỉ xử lý số liệu đã có sẵn và đơn giản nếu deterministic computation khả dụng.

---

## Owner unknown

```text
owner = null
```

---

## Deadline unknown

```text
deadline = null
```

---

## Conflicting information

Return:

```text
CONFLICTING_INFORMATION
```

---

## Partial execution

Ví dụ:

```text
8 tasks requested
6 created
2 failed
```

Phải trả đúng:

```text
PARTIAL_SUCCESS
```

Không nói thành công toàn bộ.

---

# Error Types

```text
OFFICE_CASE_NOT_CLEAR
DOCUMENT_UNAVAILABLE
MISSING_REQUIRED_DATA
OWNER_UNKNOWN
DEADLINE_UNKNOWN
CONFLICTING_INFORMATION
INSUFFICIENT_PERMISSION
TASK_SYSTEM_UNAVAILABLE
CALENDAR_UNAVAILABLE
REMINDER_UNAVAILABLE
DATA_ANALYST_UNAVAILABLE
DUPLICATE_ACTION
WORKFLOW_DEPENDENCY_ERROR
SLA_UNKNOWN
CONFIRMATION_REQUIRED
EXECUTION_FAILED
PARTIAL_SUCCESS
VERIFICATION_FAILED
```

---

# Performance

## Parallel Context Read

Các read độc lập:

```text
TaskManager.getTasks
Calendar.getEvents
Memory.getRelevant
Document.getMetadata
```

có thể chạy song song.

---

## Deterministic Computation

Dùng code cho:

```text
deadline calculation
overdue time
KPI variance
completion rate
sorting
deduplication
SLA
calendar overlap
```

---

## LLM Responsibilities

LLM dùng cho:

```text
intent understanding
case classification
action extraction
business reasoning
priority reasoning
workflow generation
summary
report explanation
```

---

## Context Minimization

Chỉ lấy:

```text
relevant case
relevant date range
relevant tasks
relevant documents
relevant team
```

---

## Caching

Có thể cache:

```text
SOP
policy
department rules
stable workflows
```

nhưng phải invalidate khi source thay đổi.

---

# Observability

Log:

```text
requestId
userId
caseId
caseType
selectedSkills
actionsExtracted
actionsCreated
deadlineCount
riskCount
delegations
processingLatency
executionStatus
verificationStatus
errors
```

Không log:

```text
password
API key
access token
unnecessary employee sensitive data
```

---

# Testing

Phải test ít nhất:

## Công văn

```text
"Đọc công văn và lấy việc cần làm."
```

---

## Meeting Minutes

Extract:

```text
decisions
actions
owners
deadlines
```

---

## KPI

File có:

```text
target
actual
```

tính đúng completion.

---

## Missing Owner

Không tự gán.

---

## Missing Deadline

Không tự invent.

---

## Conflicting Deadline

Phải cảnh báo.

---

## Duplicate Action

Không tạo 2 task giống nhau.

---

## Approval Dependency

Không schedule submit trước approval.

---

## Overdue Task

Tính đúng overdue duration.

---

## Recurring Report

```text
"Báo cáo mỗi thứ Sáu."
```

Delegate đúng Task/Reminder/Calendar.

---

## HR Workflow

Onboarding checklist đúng cấu trúc.

---

## Permission Failure

Không thực hiện action trái quyền.

---

## Calendar Failure

Tạo draft.

---

## Data Analyst Failure

Không fake KPI.

---

## Bulk Task Creation

Trigger confirmation nếu policy yêu cầu.

---

## Partial Execution

Báo đúng số thành công/thất bại.

---

## Verification Failure

Không báo completed.

---

## Current Request Overrides Memory

Preference cũ không override instruction hiện tại.

---

## Simple Request

```text
"Deadline là khi nào?"
```

Không chạy full workflow.

---

# Acceptance Criteria

Office Admin hoàn chỉnh khi có thể:

1. Hiểu yêu cầu văn phòng bằng natural language.
2. Phân loại nghiệp vụ.
3. Đọc context liên quan.
4. Phối hợp Document Analyst.
5. Extract action items.
6. Extract deadline.
7. Extract owner/responsibility.
8. Phân biệt owner/approver/recipient.
9. Phân loại priority.
10. Phát hiện dependency.
11. Phát hiện overdue.
12. Phát hiện missing information.
13. Phát hiện conflicting information.
14. Hỗ trợ KPI workflow.
15. Hỗ trợ HR workflow.
16. Hỗ trợ meeting workflow.
17. Hỗ trợ ticket workflow.
18. Hỗ trợ reporting.
19. Hỗ trợ recurring work.
20. Tạo Task draft.
21. Tạo Calendar draft.
22. Tạo Reminder draft.
23. Delegate Data Analyst.
24. Delegate RAG QA.
25. Delegate Planner.
26. Không tự mutation khi có domain skill.
27. Kiểm tra permission.
28. Hỗ trợ confirmation.
29. Verify write action.
30. Không fake execution.
31. Không fake owner.
32. Không fake deadline.
33. Không fake KPI.
34. Không tạo task rác.
35. Không tạo duplicate.
36. Hỗ trợ partial failure.
37. Có progress tracking.
38. Có next-action reasoning.
39. Có workflow risk detection.
40. Phân biệt Extracted / Suggested / Draft / Confirmed / Executed / Verified.

---

# Final Rule

Office Admin không chỉ phải trả lời:

```text
"Công văn này có 3 việc cần làm."
```

Nó phải có khả năng biến:

```text
Office Request
      ↓
Understand Business Intent
      ↓
Retrieve Relevant Context
      ↓
Document / Data Analysis
      ↓
Extract Actions
      ↓
Identify Owners
      ↓
Resolve Deadlines
      ↓
Prioritize
      ↓
Build Workflow
      ↓
Check Dependencies
      ↓
Detect Risks
      ↓
Generate Task / Calendar / Reminder Drafts
      ↓
Safety / Permission / Confirmation
      ↓
Delegate Execution
      ↓
Verify Results
      ↓
Track Progress
      ↓
Follow-up
      ↓
Report
```

Và luôn tuân thủ:

```text
NO EVIDENCE
→ NO BUSINESS FACT
```

```text
NO PERMISSION
→ NO WRITE ACTION
```

```text
DRAFT
≠
EXECUTED
```

```text
EXECUTED
≠
VERIFIED
```

Mục tiêu cuối cùng:

**Office Admin phải giúp TamCam AI trở thành một trợ lý vận hành văn phòng thực sự: hiểu yêu cầu, đọc tài liệu, xác định việc cần làm, phân công trách nhiệm, theo dõi deadline, phát hiện rủi ro, kết nối dữ liệu và điều phối các skill khác để đưa công việc từ yêu cầu ban đầu đến trạng thái hoàn thành có thể kiểm chứng.**