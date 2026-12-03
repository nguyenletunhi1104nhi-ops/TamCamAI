---
name: task-manager
description: "Quản lý vòng đời công việc cho TamCam AI: tạo, đọc, cập nhật, hoàn thành và xóa task; phân rã công việc thành checklist/subtask; xác định priority, deadline, dependency, effort và trạng thái; phát hiện task trùng, quá hạn, blocked và nguy cơ trễ; theo dõi tiến độ và phối hợp với Planner, Calendar Assistant, Reminder, Document Analyst, Office Admin và Memory. Skill phải phân biệt rõ task được gợi ý, bản nháp và task đã thực sự được ghi/verify; không tự tạo task từ nội dung mô tả không có tính hành động."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: task-management
  type: action-skill
---

# Task Manager

## Purpose

Task Manager là **task lifecycle management layer** của TamCam AI.

Skill này KHÔNG chỉ làm:

```text
User:
"Tạo task làm báo cáo."

→ add task
```

Mà phải quản lý:

```text
User Goal / Request
       ↓
Understand Task Intent
       ↓
Resolve Task Information
       ↓
Check Existing Tasks
       ↓
Normalize Task
       ↓
Break Down If Needed
       ↓
Prioritize
       ↓
Resolve Dependencies
       ↓
Estimate Effort
       ↓
Validate Deadline
       ↓
Detect Duplicate
       ↓
Create / Update / Complete / Delete
       ↓
Verify
       ↓
Track Progress
       ↓
Detect Risks
       ↓
Reprioritize / Replan
```

Mục tiêu:

**Biến công việc của người dùng thành các đơn vị hành động rõ ràng, có mức ưu tiên, deadline, tiến độ và bước tiếp theo có thể theo dõi được.**

---

# Core Capabilities

Task Manager phải hỗ trợ ít nhất:

```text
CREATE_TASK
READ_TASK
SEARCH_TASK
LIST_TASKS
UPDATE_TASK
DELETE_TASK
COMPLETE_TASK
REOPEN_TASK

CREATE_SUBTASK
UPDATE_SUBTASK
COMPLETE_SUBTASK

GENERATE_CHECKLIST

PRIORITIZE
REPRIORITIZE

SET_DEADLINE
UPDATE_DEADLINE

SET_ESTIMATE
UPDATE_ESTIMATE

ADD_DEPENDENCY
REMOVE_DEPENDENCY

ASSIGN_TASK

TRACK_PROGRESS
CALCULATE_PROGRESS

DETECT_OVERDUE
DETECT_BLOCKED
DETECT_DUPLICATE
DETECT_DEADLINE_RISK

BULK_CREATE
BULK_UPDATE
BULK_COMPLETE
BULK_DELETE

VERIFY
```

---

# When to Use This Skill

Use this skill khi user muốn:

- Tạo task
- Xem task
- Tìm task
- Sửa task
- Xóa task
- Hoàn thành task
- Mở lại task
- Chia task thành checklist
- Chia goal thành subtasks
- Xác định việc cần làm trước
- Ưu tiên công việc
- Đổi priority
- Đặt deadline
- Theo dõi tiến độ
- Xem task quá hạn
- Xem task đang bị blocked
- Xem task nào cần làm hôm nay
- Theo dõi project bằng task
- Tạo task từ tài liệu
- Tạo task từ kế hoạch
- Tạo task từ biên bản họp
- Tạo task từ Office workflow
- Chuyển task thành calendar block
- Gắn reminder cho task

Ví dụ:

```text
"Tạo task làm báo cáo."
```

```text
"Chia project này thành checklist."
```

```text
"Task nào quan trọng nhất hôm nay?"
```

```text
"Cho tôi xem những task quá hạn."
```

```text
"Đánh dấu bài Machine Learning là hoàn thành."
```

```text
"Dời deadline task này sang thứ Sáu."
```

```text
"Tôi đã làm được khoảng một nửa project."
```

```text
"Task này đang bị chặn vì chưa có dữ liệu."
```

```text
"Tạo các task từ biên bản này."
```

---

# DO NOT Use This Skill As Primary Skill When

## User needs scheduling

Ví dụ:

```text
"Tôi nên làm task này lúc nào?"
```

Nếu cần phân bổ thời gian:

```text
StudyWorkPlanner
→ CalendarAssistant
```

Task Manager chỉ cung cấp:

```text
task
deadline
priority
effort
dependency
```

---

## User asks only for Calendar

```text
"Tạo lịch làm report lúc 8 giờ."
```

→ `CalendarAssistantSkill`

---

## User asks only for Reminder

```text
"Nhắc tôi nộp bài ngày mai."
```

→ `ReminderSkill`

---

## User asks to extract tasks from document

```text
"File này có những việc gì?"
```

→ `DocumentAnalystSkill`

Sau extraction:

```text
DocumentAnalyst
→ TaskManager
```

---

## User asks for large goal planning

```text
"Tôi muốn hoàn thành project trong 6 tuần."
```

→ `StudyWorkPlanner`

Sau đó:

```text
Planner
→ TaskManager
```

---

# Core Principle

**TASK PHẢI LÀ MỘT HÀNH ĐỘNG CÓ THỂ THỰC HIỆN VÀ XÁC ĐỊNH ĐƯỢC TRẠNG THÁI.**

Không tạo task từ mọi câu.

Ví dụ:

```text
"AI giúp tăng hiệu suất."
```

Không phải task.

```text
"Hoàn thành báo cáo KPI trước thứ Sáu."
```

Là task.

---

# Task Quality Principle

Một task tốt nên trả lời được:

```text
WHAT?
WHY?
WHEN?
PRIORITY?
STATUS?
OWNER?
DEPENDENCIES?
DONE WHEN?
```

Không phải task nào cũng cần đầy đủ mọi field.

Nhưng:

```text
title
status
```

là tối thiểu.

---

# Task Lifecycle

Task Manager phải hỗ trợ:

```text
SUGGESTED
    ↓
DRAFT
    ↓
CONFIRMED
    ↓
NOT_STARTED
    ↓
IN_PROGRESS
    ↓
COMPLETED
```

Ngoài ra:

```text
BLOCKED
WAITING
OVERDUE
CANCELLED
ARCHIVED
```

---

# Suggested vs Real Task

Phải phân biệt:

```text
"AI tìm thấy 5 việc cần làm."
```

với:

```text
"AI đã tạo 5 task."
```

State:

```text
EXTRACTED
→ SUGGESTED
→ DRAFT
→ EXECUTED
→ VERIFIED
```

---

# Task Data Model

```ts
interface Task {
  id?: string;

  userId: string;

  title: string;

  description?: string;

  category?: string;

  status: TaskStatus;

  priority: Priority;

  startDate?: DateTime;

  deadline?: DateTime;

  estimatedMinutes?: number;

  actualMinutes?: number;

  progress?: number;

  assignee?: Entity;

  dependencies?: string[];

  subtasks?: Subtask[];

  tags?: string[];

  source?: TaskSource;

  calendarEventId?: string;

  reminderIds?: string[];

  createdAt?: DateTime;

  updatedAt?: DateTime;

  completedAt?: DateTime;
}
```

---

# Task Status

```text
NOT_STARTED
IN_PROGRESS
BLOCKED
WAITING
COMPLETED
OVERDUE
CANCELLED
ARCHIVED
```

`OVERDUE` có thể là derived status thay vì persisted status tùy architecture.

---

# Priority Levels

Dùng chuẩn:

```text
P0 — CRITICAL
P1 — HIGH
P2 — MEDIUM
P3 — LOW
```

Hoặc map UI:

```text
Critical
High
Medium
Low
```

---

# Phase 1: Understand Intent

Detect:

```text
CREATE
READ
SEARCH
UPDATE
DELETE
COMPLETE
REOPEN
BREAK_DOWN
PRIORITIZE
TRACK_PROGRESS
BULK_ACTION
```

Ví dụ:

```text
"Chia task làm website thành từng bước."
```

→

```json
{
  "intent": "BREAK_DOWN",
  "target": "task làm website"
}
```

---

# GATE

Không mutation nếu không xác định được:

```text
intent
target
```

ở mức đủ an toàn.

---

# Phase 2: Resolve Target Task

Bắt buộc cho:

```text
UPDATE
DELETE
COMPLETE
REOPEN
```

Ví dụ user nói:

```text
"Đánh dấu báo cáo là xong."
```

Có 3 task:

```text
Báo cáo KPI
Báo cáo tuần
Báo cáo nhân sự
```

Không tự chọn.

---

# Task Matching

Có thể dùng:

```text
taskId
title
deadline
category
status
sourceId
semantic similarity
```

Output:

```json
{
  "matches": [],
  "confidence": 0
}
```

---

# GATE

Nếu nhiều candidate và không xác định an toàn:

```text
AMBIGUOUS_TASK_TARGET
```

Không update/delete/complete.

---

# Phase 3: Read Existing Task State

Trước mutation:

```text
get current task
```

Để biết:

```text
status
deadline
priority
progress
dependencies
subtasks
```

Không update từ state cũ trong conversation nếu database có state mới hơn.

---

# Source of Truth

Ưu tiên:

```text
1. Task database
2. Verified tool result
3. Current explicit user instruction
4. Conversation
5. Memory
6. AI inference
```

---

# Phase 4: Normalize Task

Một task mới phải được normalize.

Ví dụ:

```text
"Làm báo cáo KPI trước tối thứ Sáu."
```

→

```json
{
  "title": "Hoàn thành báo cáo KPI",
  "deadline": "...",
  "priority": null,
  "status": "NOT_STARTED"
}
```

---

# Task Naming Rule

Task title nên:

```text
Action Verb + Object
```

Ví dụ tốt:

```text
Hoàn thành báo cáo KPI
Chuẩn bị slide thuyết trình
Kiểm tra đơn quá hạn
Review pull request
```

Không nên:

```text
Báo cáo
IELTS
Project
Công việc
```

nếu có đủ context để cụ thể hóa.

---

# Phase 5: Detect Task vs Information

Không tạo task nếu nội dung chỉ là:

```text
fact
description
reference
decision
context
```

---

# Example

```text
"Khách hàng phản hồi giao hàng chậm."
```

Đây là:

```text
information / issue
```

Chỉ khi context yêu cầu hành động:

```text
"Liên hệ khách hàng để xử lý phản hồi giao hàng chậm."
```

mới thành task.

---

# Phase 6: Duplicate Detection

Trước create:

kiểm tra task hiện tại.

Có thể dựa trên:

```text
normalized title
deadline
sourceId
assignee
category
semantic similarity
```

---

# Duplicate Levels

```text
EXACT_DUPLICATE
LIKELY_DUPLICATE
SIMILAR_TASK
NONE
```

---

# Exact Duplicate Example

Existing:

```text
Hoàn thành báo cáo KPI
Deadline: 20/08
```

New:

```text
Hoàn thành báo cáo KPI
Deadline: 20/08
```

→ không tạo thêm.

---

# Deduplication Key

Có thể:

```text
hash(
  userId
  + normalizedTitle
  + deadline
  + sourceId
)
```

---

# GATE

Không tạo duplicate task nếu có exact match chưa bị cancelled/archived.

---

# Phase 7: Break Down Large Tasks

Nếu task quá lớn:

```text
"Hoàn thành website portfolio."
```

có thể chia:

```text
1. Xác định cấu trúc website
2. Tạo HTML
3. Viết CSS
4. Thêm nội dung
5. Kiểm tra responsive
6. Test
7. Submit
```

---

# Breakdown Principle

Checklist phải:

```text
actionable
ordered
meaningful
measurable
not overly granular
```

---

# Bad Breakdown

Không tạo:

```text
1. Mở laptop
2. Mở VS Code
3. Tạo folder
4. Bấm file
5. Gõ code
```

trừ khi user cần hướng dẫn beginner cực chi tiết.

---

# Subtask Model

```ts
interface Subtask {
  id: string;

  title: string;

  status:
    | "NOT_STARTED"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "BLOCKED";

  estimatedMinutes?: number;

  dependencies?: string[];

  completedAt?: DateTime;
}
```

---

# Phase 8: Determine Dependency

Task Manager phải hiểu:

```text
Task A
→ blocks
Task B
```

Ví dụ:

```text
Thu thập dữ liệu
→ Phân tích dữ liệu
→ Viết báo cáo
```

---

# Dependency Types

```text
BLOCKS
REQUIRES
APPROVAL_BEFORE
REVIEW_BEFORE
DATA_REQUIRED
START_AFTER
```

---

# Dependency Schema

```json
{
  "from": "task_a",
  "to": "task_b",
  "type": "BLOCKS"
}
```

---

# Circular Dependency

Không cho phép:

```text
A depends on B
B depends on A
```

Return:

```text
CIRCULAR_DEPENDENCY
```

---

# GATE

Dependency graph phải valid trước khi lưu.

---

# Phase 9: Estimate Effort

Nếu user cung cấp:

```text
"Task này mất khoảng 2 tiếng."
```

ưu tiên user estimate.

Nếu không:

AI có thể estimate nếu cần.

---

# Effort Fields

```text
estimatedMinutes
difficulty
cognitiveLoad
splittable
```

Cognitive load:

```text
LOW
MEDIUM
HIGH
```

---

# Estimate Principle

AI estimate phải được đánh dấu là estimate.

Không nói:

```text
"Task này mất chính xác 120 phút."
```

nếu chỉ suy luận.

---

# Phase 10: Set Priority

Không chỉ dùng deadline.

Có thể xem:

```text
urgency
importance
deadlineRisk
dependencyImpact
businessImpact
userPriority
```

---

# Priority Logic

Ví dụ internal:

```text
PriorityScore =
Urgency
× Importance
× DependencyImpact
× DeadlineRisk
```

Không nhất thiết hiển thị công thức.

---

# Priority Override

Nếu user nói:

```text
"Task này là ưu tiên cao nhất."
```

explicit user input override AI scoring.

---

# Phase 11: Deadline Validation

Deadline phải được normalize.

Check:

```text
valid date
timezone
deadline in past
deadline conflict
dependency feasibility
```

---

# Past Deadline

Nếu create mới nhưng deadline đã qua:

```text
DEADLINE_ALREADY_PASSED
```

Không tự đổi sang tương lai.

---

# Phase 12: Deadline Risk

Tính nguy cơ trễ từ:

```text
remainingWork
timeUntilDeadline
progress
dependencies
blockedStatus
```

Risk:

```text
LOW
MEDIUM
HIGH
CRITICAL
```

---

# Example

```text
Task còn 6 giờ
Deadline còn 4 giờ
```

→

```text
CRITICAL
```

---

# Phase 13: Create Task Draft

Trước mutation:

```json
{
  "action": "task.create",
  "status": "DRAFT",

  "task": {
    "title": "Hoàn thành báo cáo KPI",
    "priority": "HIGH",
    "deadline": "...",
    "status": "NOT_STARTED"
  },

  "duplicateStatus": "NONE"
}
```

---

# Phase 14: Create Task

Write phải đi qua Task Repository/Adapter.

```text
TaskManager
→ TaskAdapter
→ Database
```

Không để LLM tự mutation Firestore trực tiếp.

---

# Task Adapter

```ts
interface TaskAdapter {
  getTask(id: string): Promise<Task>;

  listTasks(filter: TaskFilter): Promise<Task[]>;

  createTask(
    input: CreateTaskInput
  ): Promise<CreateTaskResult>;

  updateTask(
    id: string,
    patch: UpdateTaskInput
  ): Promise<UpdateTaskResult>;

  deleteTask(
    id: string
  ): Promise<DeleteTaskResult>;
}
```

---

# Phase 15: Verify Creation

Sau create:

```text
create
→ taskId
→ read task
→ compare
→ VERIFIED
```

Check:

```text
title
deadline
priority
status
assignee
```

---

# GATE

Không nói:

```text
"Đã tạo task."
```

nếu chưa verify hoặc provider không xác nhận.

---

# Phase 16: Update Task

Flow:

```text
identify target
→ read current
→ calculate patch
→ validate
→ update
→ read back
→ verify
```

---

# Partial Update Principle

User:

```text
"Đổi deadline sang thứ Sáu."
```

Chỉ update:

```text
deadline
```

Không thay:

```text
title
priority
description
assignee
```

---

# Update Diff

```json
{
  "deadline": {
    "before": "...",
    "after": "..."
  }
}
```

---

# Phase 17: Complete Task

User:

```text
"Task này xong rồi."
```

Flow:

```text
identify
→ read
→ validate
→ complete
→ completedAt
→ verify
```

---

# Completion Rules

Nếu task có mandatory subtasks chưa xong:

có thể:

```text
warn
```

không nhất thiết block completion nếu product policy cho phép.

---

# Completion Metadata

```json
{
  "status": "COMPLETED",
  "completedAt": "",
  "progress": 100
}
```

---

# Phase 18: Reopen Task

Nếu user:

```text
"Mở lại task này."
```

→

```text
COMPLETED
→ IN_PROGRESS / NOT_STARTED
```

tùy state trước đó hoặc policy.

Không xóa history completion.

---

# Phase 19: Delete Task

Delete là destructive action.

Flow:

```text
identify exact task
→ read
→ check dependencies
→ check linked resources
→ confirmation
→ delete
→ verify
```

---

# Delete Safety

Check:

```text
subtasks
calendar event
reminders
dependencies
source workflow
```

---

# Example

Task có:

```text
calendarEventId
reminderIds
```

Không được âm thầm xóa tất cả linked resources trừ khi user/policy yêu cầu.

---

# Delete Scope

Phải phân biệt:

```text
delete task only
delete task + subtasks
delete task + linked calendar
delete task + linked reminders
```

---

# Phase 20: Progress Tracking

Task progress có thể đến từ:

```text
manual %
completed subtasks
time spent
milestones
status
```

---

# Checklist Progress

Nếu có:

```text
8 subtasks
6 completed
```

→

```text
75%
```

Tính deterministic.

---

# Weighted Progress

Nếu subtasks có weights:

```text
progress =
Σ completedWeight / totalWeight
```

Không dùng LLM để tính.

---

# Manual Progress

User:

```text
"Tôi làm được khoảng 60%."
```

Có thể set:

```text
progress = 60
source = USER
```

---

# Phase 21: Detect Overdue

Task overdue nếu:

```text
currentTime > deadline
AND
status != COMPLETED
AND
status != CANCELLED
```

---

# Overdue Result

```json
{
  "overdue": true,
  "overdueMinutes": 0,
  "severity": "HIGH"
}
```

---

# Overdue Severity

Có thể phụ thuộc:

```text
delay duration
priority
dependency impact
business impact
```

---

# Phase 22: Detect Blocked Tasks

Task có thể blocked vì:

```text
dependency unfinished
waiting approval
missing data
missing document
external dependency
permission
resource unavailable
```

---

# Block Reason

```json
{
  "status": "BLOCKED",
  "blockedBy": ["task_123"],
  "reason": "Waiting for data"
}
```

---

# Phase 23: Next Action

Task Manager nên xác định:

```text
nextAction
```

Ví dụ project:

```text
Data collected ✅
Analysis ⏳
Report ⬜
```

Next:

```text
Phân tích dữ liệu
```

---

# Phase 24: Task Prioritization View

User:

```text
"Tôi nên làm gì trước?"
```

Task Manager nên xét:

```text
P0
deadline
dependency
blocked status
effort
```

Không chỉ sort theo createdAt.

---

# Recommended Ordering

Ví dụ:

```text
1. Unblock critical tasks
2. P0 near deadline
3. Blocking tasks
4. P1
5. P2
6. P3
```

---

# Phase 25: Daily Task View

User:

```text
"Hôm nay tôi cần làm gì?"
```

Có thể lấy:

```text
due today
overdue
high priority
scheduled today
in progress
```

---

# Output Example

```text
Hôm nay bạn có 5 task cần chú ý:

🔴 1 task quá hạn
🟠 2 task ưu tiên cao
🟡 2 task còn lại
```

---

# Phase 26: Bulk Creation

Ví dụ:

```text
"Tạo 15 task từ kế hoạch này."
```

Flow:

```text
normalize all
→ duplicate check
→ dependency check
→ validation
→ confirmation if required
→ create
→ verify each
```

---

# Bulk Result

```json
{
  "requested": 15,
  "created": 12,
  "duplicates": 2,
  "failed": 1
}
```

Không báo:

```text
15 tasks created
```

nếu chỉ có 12 thành công.

---

# Phase 27: Bulk Update

Ví dụ:

```text
"Đổi deadline tất cả task project sang cuối tháng."
```

Đây là high-impact.

Phải:

```text
preview changes
→ confirmation
→ execute
→ verify
```

---

# Phase 28: Bulk Complete

User:

```text
"Đánh dấu toàn bộ checklist này là xong."
```

Có thể execute nếu target rõ.

Vẫn phải verify.

---

# Phase 29: Planner Integration

Study & Work Planner tạo:

```text
PlannedTask[]
```

Task Manager chịu trách nhiệm:

```text
normalize
deduplicate
create
track status
```

---

# Responsibility Separation

```text
Planner
= What work should exist?
  What order?
  How much time?

Task Manager
= Persist and manage task lifecycle.
```

---

# Phase 30: Calendar Integration

User:

```text
"Đưa task này vào lịch."
```

Pipeline:

```text
TaskManager.getTask()
→ CalendarAssistant.findSlot()
→ CalendarAssistant.createEvent()
→ link eventId
```

---

# Task / Event Link

```json
{
  "taskId": "task_123",
  "calendarEventId": "event_456"
}
```

---

# Calendar Block Does Not Mean Complete

Task scheduled:

```text
≠
task completed
```

Không tự mark complete khi calendar block kết thúc.

---

# Phase 31: Reminder Integration

User:

```text
"Nhắc tôi trước deadline task này 1 ngày."
```

Pipeline:

```text
TaskManager
→ get deadline
→ ReminderSkill
→ create reminder
→ link reminderId
```

---

# Phase 32: Document Analyst Integration

Document Analyst extract:

```text
action items
```

Task Manager phải validate trước create.

Không tạo tất cả extracted sentences.

---

# Pipeline

```text
Document
→ DocumentAnalyst
→ ExtractedAction[]
→ TaskManager
→ Deduplication
→ Draft
→ Confirmation / Execution
```

---

# Phase 33: Office Admin Integration

Office Admin có thể tạo:

```text
office action
owner
deadline
priority
```

Task Manager persist chúng thành task.

---

# Phase 34: RAG Integration

RAG QA không trực tiếp tạo task.

Ví dụ:

```text
"Từ policy này tạo checklist onboarding."
```

Pipeline:

```text
RAGQA
→ grounded requirements
→ OfficeAdmin / DocumentAnalyst
→ TaskManager
```

---

# Phase 35: Memory Integration

Memory có thể hỗ trợ:

```text
default priority preference
usual working category
preferred checklist granularity
recurring responsibilities
```

Nhưng không dùng memory cũ để thay đổi task explicit hiện tại.

---

# Phase 36: Recurring Tasks

Task có thể recurring:

```text
daily
weekly
monthly
custom
```

Ví dụ:

```text
"Gửi báo cáo mỗi thứ Sáu."
```

Task Manager có thể tạo recurring task rule.

Reminder hoặc Calendar là domain khác.

---

# Recurrence Model

```json
{
  "frequency": "WEEKLY",
  "interval": 1,
  "daysOfWeek": ["FR"],
  "until": null
}
```

---

# Recurrence Generation

Không tạo vô hạn records.

Có thể:

```text
recurrence rule
+ generated instances as needed
```

---

# Phase 37: Task History

Task lifecycle nên giữ history:

```text
created
priority changed
deadline changed
status changed
completed
reopened
```

---

# Audit Entry

```json
{
  "taskId": "",
  "action": "UPDATE_DEADLINE",
  "before": "",
  "after": "",
  "timestamp": "",
  "actor": ""
}
```

---

# Phase 38: Task Risk Analysis

Có thể phát hiện:

```text
OVERDUE
NEAR_DEADLINE
BLOCKED
NO_OWNER
NO_DEADLINE
HIGH_PRIORITY_NO_PROGRESS
DEPENDENCY_DELAY
WORKLOAD_OVERLOAD
DUPLICATE
```

---

# Task Risk Level

```text
INFO
LOW
MEDIUM
HIGH
CRITICAL
```

---

# Phase 39: Deadline Risk Recalculation

Khi:

```text
deadline changes
progress changes
dependency delayed
estimate changes
```

risk phải recalculate.

---

# Phase 40: Reprioritization

Khi có task mới:

```text
new urgent task
```

Task Manager không append đơn giản.

Nó phải:

```text
compare priority
dependency
deadline
current progress
```

---

# Planner Delegation Trigger

Nếu reprioritization ảnh hưởng schedule:

```text
TaskManager
→ StudyWorkPlanner
```

---

# Phase 41: Task Completion Criteria

Nếu task có Definition of Done:

```text
doneCriteria
```

có thể lưu.

Ví dụ:

```text
Task:
Hoàn thành báo cáo

Done when:
- dữ liệu đã kiểm tra
- báo cáo đã review
- file đã submit
```

Điều này giúp tránh completion giả.

---

# Done Criteria Schema

```json
{
  "criteria": [
    {
      "text": "",
      "satisfied": false
    }
  ]
}
```

---

# Phase 42: Confirmation Policy

Không cần confirmation cho:

```text
read
search
prioritize
analyze
generate checklist draft
create task draft
```

---

# Single Explicit Create

User:

```text
"Tạo task làm báo cáo KPI trước thứ Sáu."
```

Nếu request rõ, non-destructive và policy cho phép:

có thể execute trực tiếp.

---

# Confirmation Required

Bắt buộc hoặc nên có với:

```text
delete
bulk delete
bulk update
mass reassignment
overwrite deadlines
close many tasks
destructive dependency changes
uncertain target
```

---

# Confirmation Principle

Không hỏi lại vô nghĩa.

User:

```text
"Xóa task ABC."
```

Nếu exact task đã resolve và policy xem explicit delete request là confirmation:

có thể tiếp tục theo safety policy.

---

# Phase 43: Action Model

Mọi mutation phải structured.

```ts
interface TaskAction {
  id: string;

  type:
    | "task.create"
    | "task.update"
    | "task.delete"
    | "task.complete"
    | "task.reopen"
    | "task.bulkCreate"
    | "task.bulkUpdate"
    | "task.bulkDelete";

  targetId?: string;

  risk:
    | "LOW"
    | "MEDIUM"
    | "HIGH"
    | "CRITICAL";

  requiresConfirmation: boolean;

  payload: unknown;

  deduplicationKey?: string;

  status:
    | "DRAFT"
    | "CONFIRMED"
    | "EXECUTING"
    | "EXECUTED"
    | "VERIFIED"
    | "FAILED";
}
```

---

# Phase 44: Verification

Mọi write phải verify.

## Create

```text
create
→ taskId
→ read
→ compare
```

## Update

```text
update
→ read
→ compare changed fields
```

## Complete

```text
complete
→ read
→ status == COMPLETED
```

## Delete

```text
delete
→ read
→ not found / archived
```

---

# GATE

Không trả success cuối cùng nếu:

```text
verificationStatus != VERIFIED
```

---

# Phase 45: Partial Failure

Bulk action:

```text
20 requested
17 succeeded
3 failed
```

Return:

```text
PARTIAL_SUCCESS
```

---

# Never Retry Blindly

Nếu timeout sau create:

```text
search by deduplicationKey
```

trước retry.

Không tạo duplicate do retry.

---

# Idempotency

Mutation nên có:

```text
requestId
idempotencyKey
deduplicationKey
```

---

# Phase 46: Deliver

## Task List Mode

```text
# TASKS

🔴 P0
- ...

🟠 P1
- ...

🟡 P2
- ...

🟢 P3
- ...
```

---

# Task Detail Mode

```text
# TASK — <title>

Trạng thái:
Ưu tiên:
Deadline:
Tiến độ:
Estimate:
Owner:

## Checklist

- ...
- ...

## Blockers

- ...

## Next Action

- ...
```

---

# Progress Mode

```text
# TIẾN ĐỘ

Hoàn thành: 7/10
Progress: 70%

Overdue: 1
Blocked: 2
High risk: 1

## Việc tiếp theo
...
```

---

# Priority Mode

```text
# NÊN LÀM TRƯỚC

1. <task>
   - Priority:
   - Deadline:
   - Vì sao:

2. ...
```

---

# Bulk Result Mode

```text
# KẾT QUẢ

Yêu cầu: 10
Đã tạo và xác minh: 8
Bỏ qua do trùng: 1
Thất bại: 1
```

---

# Response Adaptation

User:

```text
"Task nào quá hạn?"
```

Không trả full task management report.

User:

```text
"Phân tích toàn bộ project và cho tôi biết tiến độ."
```

Có thể trả detailed result.

---

# Input Schema

```json
{
  "userId": "",
  "intent": "",

  "task": {
    "id": null,
    "title": null,
    "description": null,
    "priority": null,
    "status": null,
    "deadline": null,
    "estimatedMinutes": null,
    "progress": null,
    "assignee": null
  },

  "options": {
    "generateChecklist": false,
    "checkDuplicate": true,
    "calculatePriority": false,
    "trackProgress": false
  }
}
```

---

# Output Schema

```json
{
  "skill": "task-manager",

  "intent": "",

  "status": "",

  "resolvedTask": {},

  "tasks": [],

  "checklist": [],

  "dependencies": [],

  "assessment": {
    "priority": "",
    "progress": 0,
    "overdue": false,
    "deadlineRisk": "",
    "blocked": false
  },

  "duplicates": [],

  "draftActions": [],

  "execution": {
    "requested": 0,
    "succeeded": 0,
    "failed": 0,
    "skipped": 0
  },

  "verification": {
    "verified": false,
    "resources": []
  },

  "requiresConfirmation": false,

  "warnings": []
}
```

---

# Task Manager Result

```ts
interface TaskManagerResult {
  success: boolean;

  intent: TaskIntent;

  confidence: number;

  tasks: Task[];

  duplicates: DuplicateTask[];

  dependencies: TaskDependency[];

  risks: TaskRisk[];

  actions: TaskAction[];

  requiresConfirmation: boolean;

  execution?: TaskExecutionResult;

  verification?: VerificationResult;

  warnings: string[];

  error?: TaskError;
}
```

---

# Error Types

```text
TASK_NOT_FOUND
AMBIGUOUS_TASK_TARGET
INVALID_TASK
INVALID_STATUS
INVALID_PRIORITY
INVALID_DEADLINE
DEADLINE_ALREADY_PASSED
INVALID_PROGRESS
DUPLICATE_TASK
CIRCULAR_DEPENDENCY
DEPENDENCY_NOT_FOUND
TASK_BLOCKED
PERMISSION_DENIED
CONFIRMATION_REQUIRED
EXECUTION_FAILED
PARTIAL_SUCCESS
VERIFICATION_FAILED
TASK_SYSTEM_UNAVAILABLE
PROVIDER_TIMEOUT
RATE_LIMITED
```

---

# Recovery

## Task system unavailable

Không nói task đã tạo.

Tạo:

```text
TaskDraft
```

và trả:

```text
TASK_SYSTEM_UNAVAILABLE
```

---

# Task not found

Không invent task.

Return:

```text
TASK_NOT_FOUND
```

---

# Ambiguous target

Không update/delete.

Return candidate tasks.

---

# Duplicate task

Không create lại.

Có thể trả existing task.

---

# Invalid deadline

Không tự sửa.

---

# Circular dependency

Reject dependency change.

---

# Verification failure

Không báo success.

---

# Partial bulk failure

Giữ những task đã thành công.

Báo chính xác:

```text
succeeded
failed
skipped
```

---

# Provider Timeout

Không retry create ngay.

Search theo:

```text
idempotencyKey
deduplicationKey
```

trước.

---

# Anti-Patterns

## 1. Everything Becomes a Task

Không biến mọi câu thành task.

---

## 2. Generic Task Titles

Không tạo:

```text
"Làm việc"
"Project"
"Study"
```

nếu context đủ để tạo title cụ thể.

---

## 3. Task Spam

Không tạo hàng chục task nhỏ không cần thiết.

---

## 4. Duplicate Creation

Không tạo lại task giống task đang tồn tại.

---

## 5. Fake Completion

Không nói task đã xong nếu status thật chưa được update/verified.

---

## 6. Fake Progress

Không tự đặt:

```text
progress = 80%
```

nếu không có evidence.

---

## 7. Fake Priority

Không trình bày AI priority như yêu cầu bắt buộc nếu chỉ là recommendation.

---

## 8. Ignore Dependencies

Không làm task B trước A nếu B phụ thuộc A.

---

## 9. Silent Deadline Change

Không tự dời deadline để làm plan đẹp hơn.

---

## 10. Delete Wrong Task

Không delete dựa trên title mơ hồ.

---

## 11. Overwrite Full Task

User đổi priority không đồng nghĩa sửa toàn task.

---

## 12. LLM Arithmetic

Không dùng LLM để tính:

```text
progress
overdue duration
completion rate
remaining time
```

nếu code làm được.

---

## 13. Fake Scheduling

Task Manager không tự nói:

```text
"Đã xếp task vào lịch."
```

nếu Calendar Assistant chưa thực hiện.

---

## 14. Fake Reminder

Không nói reminder đã tạo nếu Reminder Skill chưa execute.

---

## 15. Ignore Existing State

Không update từ stale conversation state khi database có state mới.

---

## 16. Blind Retry

Không retry create sau timeout mà không deduplicate.

---

## 17. One Status Fits All

Không ép mọi task vào:

```text
TODO
DONE
```

nếu product hỗ trợ trạng thái chi tiết hơn.

---

# Performance

## Parallel Reads

Có thể song song:

```text
get active tasks
get dependencies
get relevant project tasks
```

nếu độc lập.

---

# Deterministic Code

Dùng code cho:

```text
progress calculation
overdue detection
deadline comparison
sorting
dedup exact match
dependency graph validation
completion rate
```

---

# LLM Responsibilities

LLM dùng cho:

```text
intent understanding
semantic task extraction
task naming
breakdown
priority reasoning
dependency inference
risk explanation
```

---

# Context Minimization

Chỉ lấy:

```text
relevant task
related project
related dependencies
relevant date range
```

Không tải toàn bộ task history nếu không cần.

---

# Caching

Có thể cache:

```text
task categories
stable workflow templates
priority policy
```

Không cache task state quá lâu.

---

# Observability

Log:

```text
requestId
userId
intent
taskId
projectId
actionType
priority
duplicateStatus
dependencyCount
riskCount
executionLatency
executionStatus
verificationStatus
errorCode
```

Không log:

```text
password
access token
API key
unnecessary sensitive task content
```

---

# Testing

Phải test ít nhất:

## Simple Create

```text
"Tạo task làm báo cáo."
```

Expected:

```text
normalize
→ duplicate check
→ create
→ verify
```

---

# Duplicate Create

Existing task giống hệt.

Không tạo lại.

---

# Task Breakdown

```text
"Chia project thành checklist."
```

Checklist phải hợp lý.

---

# No Over-Breakdown

Không tạo task kiểu:

```text
Mở laptop
Mở Word
```

---

# Priority

Task deadline sớm + blocking task khác phải được ưu tiên đúng.

---

# Explicit User Priority

User priority override AI.

---

# Dependency

A → B.

Không cho B trước A nếu workflow yêu cầu.

---

# Circular Dependency

Reject.

---

# Complete Task

Update + verify.

---

# Reopen Task

Preserve history.

---

# Ambiguous Completion

Hai task cùng tên.

Không tự chọn.

---

# Delete

Exact target + safety.

---

# Bulk Create

Deduplicate trước create.

---

# Bulk Partial Failure

Return:

```text
PARTIAL_SUCCESS
```

---

# Progress from Checklist

6/8 = 75%.

---

# Manual Progress

User says 60%.

Store source=user.

---

# Overdue

Tính chính xác.

---

# Blocked

Dependency chưa xong.

---

# Deadline Risk

Remaining work > time remaining.

---

# Calendar Integration

Task linked đúng calendarEventId.

---

# Reminder Integration

ReminderId linked đúng task.

---

# Document Integration

Không tạo task từ descriptive sentence.

---

# Planner Integration

Không tạo duplicate giữa Planner và Task Manager.

---

# Provider Timeout

Deduplicate trước retry.

---

# Verification Failure

Không báo success.

---

# Current Request Overrides Memory

Memory không override task explicit.

---

# Acceptance Criteria

Task Manager hoàn chỉnh khi có thể:

1. Hiểu task intent bằng natural language.
2. Tạo task.
3. Đọc task.
4. Search task.
5. Update task.
6. Complete task.
7. Reopen task.
8. Delete task an toàn.
9. Resolve đúng target task.
10. Phát hiện target mơ hồ.
11. Tạo checklist.
12. Tạo subtask.
13. Không over-breakdown.
14. Phân biệt task và information.
15. Detect duplicate.
16. Không tạo duplicate.
17. Quản lý priority.
18. Tôn trọng user priority.
19. Quản lý deadline.
20. Detect deadline quá hạn.
21. Detect deadline risk.
22. Estimate effort.
23. Track progress.
24. Tính progress deterministic.
25. Detect overdue.
26. Detect blocked task.
27. Quản lý dependency.
28. Detect circular dependency.
29. Xác định next action.
30. Bulk create.
31. Bulk update.
32. Bulk complete.
33. Bulk delete an toàn.
34. Kết nối Planner.
35. Kết nối Calendar.
36. Kết nối Reminder.
37. Kết nối Document Analyst.
38. Kết nối Office Admin.
39. Kết nối Memory.
40. Không fake scheduling.
41. Không fake reminder.
42. Không fake completion.
43. Không fake progress.
44. Có confirmation policy.
45. Có action model.
46. Có idempotency.
47. Có duplicate protection.
48. Có partial failure handling.
49. Verify mọi write action.
50. Phân biệt Suggested / Draft / Executed / Verified.

---

# Final Rule

Task Manager không chỉ phải làm:

```text
"Tạo task."
```

Nó phải quản lý toàn bộ lifecycle:

```text
User Goal / Request
        ↓
Understand Intent
        ↓
Resolve Task
        ↓
Read Current State
        ↓
Normalize
        ↓
Detect Task vs Information
        ↓
Duplicate Check
        ↓
Break Down
        ↓
Priority
        ↓
Dependency
        ↓
Effort
        ↓
Deadline
        ↓
Risk
        ↓
Structured Task Draft
        ↓
Safety / Confirmation
        ↓
Execute
        ↓
Verify
        ↓
Progress Tracking
        ↓
Overdue / Blocked Detection
        ↓
Next Action
        ↓
Reprioritize
        ↓
Planner / Calendar / Reminder Integration
```

Và luôn tuân thủ:

```text
INFORMATION
≠
TASK
```

```text
SUGGESTED TASK
≠
CREATED TASK
```

```text
SCHEDULED
≠
COMPLETED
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

```text
UNKNOWN TARGET
→ NO UPDATE / DELETE
```

```text
EXACT DUPLICATE
→ DO NOT CREATE AGAIN
```

Mục tiêu cuối cùng:

**Task Manager phải giúp TamCam AI không chỉ lưu danh sách việc cần làm, mà thực sự hiểu công việc, chia nhỏ đúng mức, xác định ưu tiên và dependency, theo dõi trạng thái và tiến độ, phát hiện nguy cơ trễ, kết nối lịch/reminder và quản lý toàn bộ vòng đời công việc cho đến khi hoàn thành có thể kiểm chứng.**