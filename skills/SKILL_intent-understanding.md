---
name: intent-understanding
description: "Hiểu chính xác ý định của người dùng trước khi TamCam AI lập kế hoạch hoặc thực hiện hành động. Skill nhận diện single-intent và multi-intent, phân biệt question/request/action/confirmation/correction, trích xuất entity/slot/constraint, resolve tham chiếu từ hội thoại, phát hiện ambiguity, đánh giá confidence và tạo routing plan tới đúng skill. Intent Understanding không trực tiếp tạo task, lịch, reminder hoặc mutation dữ liệu; nhiệm vụ của nó là biến natural language thành cấu trúc intent đáng tin cậy để Context Builder, Planner, Skill Router và Safety layer xử lý tiếp."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: core-intelligence
  type: understanding-skill
---

# Intent Understanding Skill

## Purpose

Intent Understanding là **Natural Language Intent & Request Interpretation Layer** của TamCam AI.

Đây là một trong những skill chạy sớm nhất trong Agent pipeline.

Nó không chỉ làm:

```text
User message
→ classify intent
```

Mà phải vận hành:

```text
User Message
      ↓
Understand Language
      ↓
Resolve Conversation References
      ↓
Detect Primary Goal
      ↓
Detect Secondary Goals
      ↓
Detect Action vs Question
      ↓
Extract Entities
      ↓
Extract Parameters / Slots
      ↓
Extract Constraints
      ↓
Detect Ambiguity
      ↓
Assess Confidence
      ↓
Determine Required Context
      ↓
Determine Required Skills
      ↓
Generate Structured Intent
```

Mục tiêu:

**Giúp TamCam AI hiểu user muốn đạt được điều gì trước khi quyết định phải dùng dữ liệu nào, skill nào và tool nào.**

---

# Position in Agent Architecture

Recommended:

```text
USER
 ↓
Intent Understanding
 ↓
Context Builder
 ↓
Entity Resolution
 ↓
Planner / Skill Router
 ↓
Skills
 ↓
Safety / Confirmation
 ↓
Tool Execution
 ↓
Verification
```

Intent Understanding phải chạy trước phần lớn reasoning/action skill.

---

# Core Principle

**HIỂU MỤC TIÊU CỦA USER — KHÔNG CHỈ BẮT KEYWORD.**

Không:

```text
"lịch"
→ Calendar Skill
```

Ví dụ:

```text
"Lịch hôm nay của tôi có quá dày không?"
```

Không chỉ là:

```text
READ_CALENDAR
```

Mà còn:

```text
READ_CALENDAR
+
ASSESS_WORKLOAD
```

Có thể route:

```text
CalendarAssistant
+
StudyWorkPlanner
```

---

# Second Core Principle

```text
USER INTENT
≠
USER WORDS
```

User có thể không nói chính xác tên hành động.

Ví dụ:

```text
"Chiều mai tôi trống lúc nào?"
```

Intent thực tế:

```text
FIND_FREE_TIME
```

không phải chỉ:

```text
READ_CALENDAR
```

---

# Third Core Principle

**MỘT MESSAGE CÓ THỂ CHỨA NHIỀU INTENT.**

Ví dụ:

```text
"Xem lịch ngày mai, tìm cho tôi 2 tiếng rảnh rồi xếp lịch học IELTS."
```

Phải detect:

```text
1. READ_CALENDAR
2. FIND_FREE_TIME
3. PLAN_STUDY
4. CREATE_CALENDAR_DRAFT
```

Không chỉ lấy intent đầu tiên.

---

# Fourth Core Principle

**AMBIGUOUS ≠ WRONG.**

Nếu thiếu context:

không tự đoán một cách nguy hiểm.

Ví dụ:

```text
"Dời nó sang 8 giờ."
```

Nếu không biết "nó" là gì:

```text
REFERENCE_UNRESOLVED
```

Không tự chọn event/task.

---

# Fifth Core Principle

```text
HIGH CONFIDENCE
→ CONTINUE

LOW CONFIDENCE + LOW RISK
→ BEST-EFFORT / DRAFT

LOW CONFIDENCE + HIGH RISK
→ CLARIFY / BLOCK EXECUTION
```

---

# When to Use This Skill

Use Intent Understanding khi có natural-language user request cần:

- hiểu user muốn gì
- chọn skill
- chọn tool
- phát hiện multi-intent
- phân biệt hỏi thông tin và yêu cầu hành động
- xác định resource user đang nói tới
- hiểu câu follow-up
- hiểu câu rút gọn
- hiểu câu có pronoun/reference
- hiểu command nhiều bước
- hiểu câu mơ hồ
- hiểu user đang sửa lại instruction cũ
- hiểu user đang xác nhận
- hiểu user đang hủy yêu cầu trước
- hiểu user đang đổi constraint
- phân biệt suggestion với execution request

---

# Examples

## Simple Question

```text
"Hôm nay tôi có lịch gì?"
```

→

```text
READ_CALENDAR
```

---

## Simple Action

```text
"Tạo task làm báo cáo."
```

→

```text
CREATE_TASK
```

---

## Multi-Intent

```text
"Tìm deadline trong file rồi tạo task và nhắc tôi trước 1 ngày."
```

→

```text
DOCUMENT_DATE_LOOKUP
CREATE_TASK
CREATE_REMINDER
```

---

## Planning

```text
"Tôi muốn hoàn thành project trước cuối tháng."
```

→

```text
PLAN_GOAL
```

có thể dẫn đến:

```text
GoalDecomposition
StudyWorkPlanner
TaskManager
```

---

## Correction

```text
"Không, đổi sang 9 giờ tối."
```

→

```text
CORRECT_PREVIOUS_REQUEST
```

không phải create new unrelated event.

---

# DO NOT Use This Skill To

Intent Understanding KHÔNG trực tiếp:

```text
create task
update task
delete task

create event
update event
delete event

create reminder

write memory

analyze spreadsheet

search vector database

send email
```

Nó chỉ tạo:

```text
Structured Intent
+
Routing Information
```

---

# Core Responsibilities

Intent Understanding phải xử lý ít nhất:

```text
INTENT_CLASSIFICATION
MULTI_INTENT_DETECTION

GOAL_EXTRACTION

ACTION_DETECTION
QUESTION_DETECTION

ENTITY_EXTRACTION
SLOT_EXTRACTION
CONSTRAINT_EXTRACTION

REFERENCE_RESOLUTION

TEMPORAL_EXPRESSION_DETECTION

NEGATION_DETECTION
CORRECTION_DETECTION
CONFIRMATION_DETECTION
CANCELLATION_DETECTION

AMBIGUITY_DETECTION

CONFIDENCE_SCORING

CONTEXT_REQUIREMENT_DETECTION
SKILL_ROUTING_HINTS
```

---

# Intent Hierarchy

Không nên có một flat list hàng trăm intent không tổ chức.

Recommended:

```text
Intent Domain
   ↓
Intent Type
   ↓
Operation
```

Ví dụ:

```text
CALENDAR
  ├ READ
  ├ SEARCH
  ├ CREATE
  ├ UPDATE
  ├ DELETE
  └ FIND_FREE_TIME
```

---

# Top-Level Intent Domains

```text
CONVERSATION
INFORMATION
DOCUMENT
RAG
TASK
CALENDAR
REMINDER
PLANNING
MEMORY
DATA
OFFICE
AUTOMATION
COMMUNICATION
SYSTEM
```

---

# Conversation Intents

```text
GENERAL_CHAT
FOLLOW_UP
CLARIFICATION
CORRECTION
CONFIRMATION
REJECTION
CANCELLATION
```

---

# Information Intents

```text
ASK_FACT
ASK_EXPLANATION
ASK_COMPARISON
ASK_RECOMMENDATION
ASK_SUMMARY
```

---

# Document Intents

```text
UPLOAD_DOCUMENT
SUMMARIZE_DOCUMENT
ANALYZE_DOCUMENT
EXTRACT_ACTIONS
EXTRACT_DATES
EXTRACT_REQUIREMENTS
CLASSIFY_DOCUMENT
```

---

# RAG Intents

```text
DOCUMENT_QA
FIND_EVIDENCE
COMPARE_DOCUMENTS
LOOKUP_SECTION
LOOKUP_POLICY
```

---

# Task Intents

```text
CREATE_TASK
READ_TASK
LIST_TASKS
SEARCH_TASK
UPDATE_TASK
DELETE_TASK
COMPLETE_TASK
REOPEN_TASK
BREAK_DOWN_TASK
PRIORITIZE_TASK
TRACK_PROGRESS
```

---

# Calendar Intents

```text
READ_CALENDAR
SEARCH_EVENT
CREATE_EVENT
UPDATE_EVENT
DELETE_EVENT
MOVE_EVENT

FIND_FREE_TIME
CHECK_CALENDAR_CONFLICT
CHECK_AVAILABILITY
```

---

# Reminder Intents

```text
CREATE_REMINDER
UPDATE_REMINDER
CANCEL_REMINDER
PAUSE_REMINDER
RESUME_REMINDER
SNOOZE_REMINDER
LIST_REMINDERS
```

---

# Planning Intents

```text
PLAN_GOAL
PLAN_STUDY
PLAN_WORK
PLAN_PROJECT
PLAN_ROUTINE
REPLAN
ASSESS_FEASIBILITY
OPTIMIZE_SCHEDULE
```

---

# Memory Intents

```text
REMEMBER
RECALL_MEMORY
UPDATE_MEMORY
FORGET_MEMORY
LIST_MEMORY
```

---

# Data Intents

```text
ANALYZE_DATA
CALCULATE_KPI
FIND_TREND
COMPARE_GROUPS
DETECT_ANOMALY
CREATE_CHART
FORECAST
PREDICT
```

---

# Office Intents

```text
PROCESS_OFFICE_REQUEST
ANALYZE_KPI
PROCESS_TICKET
FOLLOW_UP_CASE
GENERATE_REPORT
PROCESS_MEETING
```

---

# Automation Intents

```text
CREATE_WORKFLOW
UPDATE_WORKFLOW
CANCEL_WORKFLOW
CREATE_CONDITIONAL_ACTION
CREATE_RECURRING_AUTOMATION
```

---

# Phase 1: Normalize User Input

Input có thể chứa:

```text
typo
abbreviation
Vietnamese + English
informal language
missing punctuation
short commands
```

Ví dụ:

```text
"mai 8h nhac tui cham cong"
```

Normalize conceptually thành:

```text
"Ngày mai lúc 08:00 nhắc tôi chấm công."
```

Không cần sửa message gốc trong database.

---

# Important Rule

Normalization không được làm đổi meaning.

Ví dụ:

```text
"8h"
```

không được tự normalize thành:

```text
08:00
```

hay:

```text
20:00
```

nếu context không rõ AM/PM.

---

# Phase 2: Detect Language

Có thể detect:

```text
vi
en
zh
mixed
```

để chọn tokenizer/model/prompt phù hợp.

Không ép user viết tiếng Việt chuẩn.

---

# Phase 3: Detect Request Type

Trước detailed intent classification:

detect high-level request type.

```text
QUESTION
ACTION
PLAN
ANALYSIS
COMMAND
CONFIRMATION
CORRECTION
CANCELLATION
CHAT
```

Ví dụ:

```text
"Tạo task này."
```

→ ACTION

```text
"Task này là gì?"
```

→ QUESTION

---

# Phase 4: Detect Primary Goal

Phải trả lời:

```text
User cuối cùng muốn đạt được điều gì?
```

Ví dụ:

```text
"Tôi có deadline thứ Sáu, hôm nay và mai đều bận, sắp giúp tôi thời gian làm."
```

Primary goal:

```text
PLAN_TASK_COMPLETION
```

Supporting context:

```text
deadline Friday
busy today
busy tomorrow
```

---

# Goal Extraction Schema

```json
{
  "goal": "Hoàn thành công việc trước deadline",
  "confidence": 0.95
}
```

---

# Phase 5: Detect Multi-Intent

Split message thành atomic intents.

Ví dụ:

```text
"Đọc file này, lấy deadline, tạo task rồi thêm lịch làm."
```

Atomic:

```text
1. ANALYZE_DOCUMENT
2. EXTRACT_DATE
3. CREATE_TASK
4. CREATE_EVENT
```

---

# Multi-Intent Result

```json
{
  "multiIntent": true,

  "intents": [
    {
      "id": "intent_1",
      "type": "EXTRACT_DATES"
    },
    {
      "id": "intent_2",
      "type": "CREATE_TASK",
      "dependsOn": ["intent_1"]
    },
    {
      "id": "intent_3",
      "type": "CREATE_EVENT",
      "dependsOn": ["intent_1", "intent_2"]
    }
  ]
}
```

---

# Phase 6: Detect Intent Dependencies

Multi-intent không phải luôn chạy song song.

Ví dụ:

```text
"Tìm deadline rồi tạo reminder trước 1 ngày."
```

Dependency:

```text
EXTRACT_DEADLINE
      ↓
CREATE_REMINDER
```

Không chạy reminder trước retrieval.

---

# Dependency Types

```text
REQUIRES_OUTPUT_OF
CAN_RUN_PARALLEL
RUN_AFTER
OPTIONAL_AFTER
```

---

# Example Parallel

```text
"Cho tôi xem task và lịch ngày mai."
```

Có thể:

```text
READ_TASKS
READ_CALENDAR
```

song song.

---

# Phase 7: Detect Action Intent

Phải phân biệt:

```text
User asks for suggestion
```

và:

```text
User asks to execute
```

Ví dụ:

```text
"Gợi ý lịch học cho tôi."
```

→

```text
PLAN_ONLY
```

Không create calendar.

---

```text
"Tạo lịch học cho tôi."
```

→

```text
PLAN
+
CREATE_EVENT
```

---

# Critical Principle

```text
SUGGEST
≠
EXECUTE
```

---

# Phase 8: Detect Explicitness

Action request có thể:

```text
EXPLICIT
IMPLICIT
UNCLEAR
```

Example:

```text
"Tạo task này."
```

→ EXPLICIT

```text
"Cái này chắc nên có task nhỉ?"
```

→ suggestion/discussion, không chắc execution.

---

# Phase 9: Extract Entities

Entities có thể gồm:

```text
PERSON
TASK
CALENDAR_EVENT
DOCUMENT
PROJECT
ORGANIZATION
DATE
TIME
LOCATION
EMAIL
CATEGORY
KPI
SELLER
ORDER
TICKET
```

---

# Entity Schema

```ts
interface ExtractedEntity {
  type: string;

  rawText: string;

  normalizedValue?: unknown;

  confidence: number;

  resolvedId?: string;
}
```

---

# Example

```text
"Đổi lịch họp với Nam sang tối thứ Sáu."
```

Extract:

```json
[
  {
    "type": "PERSON",
    "rawText": "Nam"
  },
  {
    "type": "CALENDAR_EVENT",
    "rawText": "lịch họp"
  },
  {
    "type": "DATE",
    "rawText": "thứ Sáu"
  },
  {
    "type": "TIME_PERIOD",
    "rawText": "tối"
  }
]
```

---

# Phase 10: Extract Slots

Slots là các parameter cần cho intent.

Ví dụ CREATE_EVENT cần:

```text
title
date
startTime
endTime
duration
timezone
attendees
location
```

---

# Slot Schema

```ts
interface IntentSlot {
  name: string;

  value?: unknown;

  rawValue?: string;

  required: boolean;

  confidence: number;

  source:
    | "USER"
    | "CONVERSATION"
    | "MEMORY"
    | "DEFAULT"
    | "INFERRED";
}
```

---

# Example

```text
"Ngày mai 20:00 nhắc tôi học IELTS."
```

```json
{
  "title": "Học IELTS",
  "date": "tomorrow",
  "time": "20:00"
}
```

---

# Phase 11: Required vs Optional Slots

Không hỏi user mọi optional slot.

CREATE_TASK:

Required:

```text
title
```

Optional:

```text
deadline
priority
description
category
```

Không hỏi:

```text
"Priority là gì?"
```

nếu user chỉ cần create simple task và system cho phép default/null.

---

# Phase 12: Extract Constraints

Constraints khác entity.

Ví dụ:

```text
"Tìm cho tôi 2 tiếng rảnh sau 18h nhưng không quá 22h."
```

Constraints:

```json
{
  "durationMinutes": 120,
  "earliestStart": "18:00",
  "latestEnd": "22:00"
}
```

---

# Constraint Types

```text
TIME
DATE
DURATION
RESOURCE
PRIORITY
DEADLINE
LOCATION
EXCLUSION
PREFERENCE
DEPENDENCY
```

---

# Phase 13: Hard vs Soft Constraint Detection

Ví dụ:

```text
"Tôi phải xong trước thứ Sáu."
```

→ HARD

```text
"Nếu được thì làm buổi tối."
```

→ SOFT

---

# Internal

```json
{
  "constraint": "evening",
  "strength": "SOFT"
}
```

---

# Phase 14: Detect Negation

Negation cực kỳ quan trọng.

```text
"Đừng tạo lịch."
```

không được detect:

```text
CREATE_EVENT
```

Phải:

```text
NEGATED_ACTION
```

---

# Examples

```text
"Không cần reminder."
```

→ do not create reminder.

```text
"Tạo task nhưng đừng thêm calendar."
```

→

```text
CREATE_TASK
+
NEGATED CREATE_EVENT
```

---

# GATE

Negated action không được đưa vào execution plan.

---

# Phase 15: Detect Corrections

User:

```text
"Tạo lúc 8h."
```

Sau đó:

```text
"À không, 9h."
```

→ correction.

Không create:

```text
8h event
+
9h event
```

Correct behavior:

```text
replace pending slot
```

hoặc update existing draft/action.

---

# Correction Model

```json
{
  "type": "CORRECTION",
  "target": "previous_intent",
  "patch": {
    "time": "21:00"
  }
}
```

---

# Phase 16: Detect Confirmation

Examples:

```text
"Được."
"Ok."
"Làm đi."
"Xác nhận."
"Tạo luôn."
```

Intent:

```text
CONFIRM_PREVIOUS_ACTION
```

Nhưng confirmation phải bind với pending action.

Không coi "ok" chung chung là permission cho unrelated action.

---

# Phase 17: Detect Rejection

```text
"Không."
"Thôi."
"Đừng làm nữa."
```

Có thể:

```text
REJECT_PENDING_ACTION
```

hoặc:

```text
CANCEL_WORKFLOW
```

tùy context.

---

# Phase 18: Reference Resolution

User thường nói:

```text
"nó"
"cái đó"
"task này"
"file này"
"lịch đó"
"anh ấy"
"deadline kia"
```

Intent Understanding phải detect reference.

Entity Resolution có thể resolve ID ở bước sau.

---

# Reference Schema

```json
{
  "rawReference": "task đó",

  "type": "TASK",

  "resolutionStatus": "NEEDS_ENTITY_RESOLUTION"
}
```

---

# Phase 19: Conversation Context

Question:

```text
"Nó deadline khi nào?"
```

Cần previous turn để biết "nó".

Priority:

```text
Current Message
+
Recent Conversation
```

Không search global memory ngay nếu recent context đủ.

---

# Phase 20: Ellipsis Resolution

User có thể bỏ phần đã nói.

Example:

```text
User:
"Tạo task học IELTS."

User:
"Thêm reminder 8h nữa."
```

Second message hiểu:

```text
Reminder for IELTS task
```

nếu context rõ.

---

# Phase 21: Temporal Expression Detection

Detect:

```text
hôm nay
ngày mai
tuần sau
cuối tuần
thứ Sáu
8 giờ
chiều
tối
sau 2 ngày
trước 30 phút
```

Intent Understanding chỉ extract expression.

Deterministic Time Resolver sẽ normalize chính xác.

---

# Important Separation

```text
Intent Understanding:
"ngày mai"

Time Resolver:
2026-08-15
```

Không để LLM chịu trách nhiệm toàn bộ date arithmetic.

---

# Phase 22: Detect Recurrence

Examples:

```text
mỗi ngày
mỗi thứ Sáu
hằng tháng
2 tuần một lần
```

Extract:

```json
{
  "recurring": true,
  "pattern": "every Friday"
}
```

Reminder/Calendar domain sẽ normalize recurrence.

---

# Phase 23: Detect Conditional Intent

Example:

```text
"Nếu thứ Sáu task chưa xong thì nhắc tôi."
```

Must detect:

```text
CONDITION
+
CREATE_REMINDER
```

Condition:

```text
task.status != COMPLETED
```

---

# Conditional Structure

```ts
interface IntentCondition {
  subject: string;
  field?: string;
  operator: string;
  value?: unknown;
}
```

---

# Phase 24: Determine Missing Information

Sau slot extraction:

classify missing fields.

```text
CRITICAL_MISSING
OPTIONAL_MISSING
DERIVABLE
NOT_NEEDED
```

---

# Example

User:

```text
"Xóa lịch họp."
```

Missing exact event target:

```text
CRITICAL_MISSING
```

---

User:

```text
"Tạo task làm report."
```

Missing priority:

```text
OPTIONAL_MISSING
```

Không cần block.

---

# Phase 25: Ambiguity Detection

Ambiguity types:

```text
INTENT_AMBIGUITY
TARGET_AMBIGUITY
TIME_AMBIGUITY
SCOPE_AMBIGUITY
REFERENCE_AMBIGUITY
ENTITY_AMBIGUITY
ACTION_AMBIGUITY
```

---

# Example — Intent Ambiguity

```text
"Cho report vào đây."
```

Không biết:

```text
upload?
create task?
attach document?
```

---

# Example — Target Ambiguity

```text
"Xóa meeting."
```

Có nhiều meeting.

---

# Example — Time Ambiguity

```text
"8 giờ."
```

Có thể:

```text
08:00
20:00
```

tùy context.

---

# Phase 26: Ambiguity Severity

Classify:

```text
LOW
MEDIUM
HIGH
```

---

# LOW

Không ảnh hưởng đáng kể.

Ví dụ missing optional description.

---

# MEDIUM

Có thể tạo draft nhưng không execute.

---

# HIGH

Có thể gây mutation sai.

Ví dụ delete target ambiguous.

---

# GATE

```text
HIGH ambiguity
+
write/destructive intent
→ NO EXECUTION
```

---

# Phase 27: Confidence Scoring

Mỗi detected intent phải có confidence.

```json
{
  "intent": "CREATE_REMINDER",
  "confidence": 0.96
}
```

Confidence nên dựa trên:

```text
semantic match
explicit action verb
slot completeness
context consistency
reference resolution
ambiguity
```

---

# Confidence Bands

Conceptually:

```text
HIGH
MEDIUM
LOW
```

Có thể internal numeric:

```text
0.0–1.0
```

Không hard-code policy chỉ dựa trên một threshold duy nhất.

---

# Phase 28: Intent Confidence vs Slot Confidence

Phải tách.

Example:

```text
Intent:
CREATE_REMINDER = 0.99

Time:
"8h" = 0.55
```

Không vì intent confidence cao mà coi time chắc chắn.

---

# Phase 29: Determine Required Context

Intent Understanding phải nói Context Builder cần lấy gì.

Example:

```text
"Tôi rảnh lúc nào chiều mai?"
```

Required:

```text
CALENDAR
TIMEZONE
WORKING_HOURS optional
```

---

# Context Types

```text
USER_PROFILE
MEMORY
CALENDAR
TASKS
DOCUMENT
RAG
CONTACTS
WORKFLOW
CONVERSATION
```

---

# Required Context Schema

```json
{
  "requiredContext": [
    {
      "type": "CALENDAR",
      "required": true
    },
    {
      "type": "TIMEZONE",
      "required": true
    }
  ]
}
```

---

# Phase 30: Determine Required Skills

Map intent → skill candidates.

Example:

```text
CREATE_TASK
→ TaskManager
```

---

```text
PLAN_STUDY
→ StudyWorkPlanner
```

---

```text
DOCUMENT_QA
→ RAGQA
```

---

# Skill Routing Hint

```json
{
  "skills": [
    {
      "skill": "calendar-assistant",
      "reason": "find free time",
      "order": 1
    },
    {
      "skill": "study-work-planner",
      "reason": "schedule study block",
      "order": 2
    }
  ]
}
```

Intent Understanding chỉ recommend.

Skill Router có thể đưa quyết định cuối.

---

# Phase 31: Detect Need for Planner

Không phải multi-intent nào cũng cần Planner.

Planner cần khi:

```text
multiple dependent actions
goal decomposition
time allocation
tradeoffs
complex workflow
```

---

# Example

```text
"Tạo task ABC."
```

Không Planner.

---

```text
"Tôi cần hoàn thành website trong 3 tuần, chia task và xếp lịch."
```

→ Planner.

---

# Phase 32: Detect Read vs Write

Critical classification:

```text
READ_ONLY
WRITE
DESTRUCTIVE
MIXED
```

Example:

```text
"Xem task hôm nay."
```

→ READ_ONLY

```text
"Tạo task."
```

→ WRITE

```text
"Xóa task."
```

→ DESTRUCTIVE

---

# Phase 33: Detect External Side Effect Potential

Examples:

```text
send email
invite attendee
share file
```

Set:

```json
{
  "externalSideEffect": true
}
```

để Safety layer biết.

---

# Phase 34: Detect Bulk Intent

User:

```text
"Tạo tất cả task này."
```

→ bulk.

```text
"Xóa các reminder cũ."
```

→ possible bulk.

---

# Bulk Flag

```json
{
  "bulk": true,
  "scopeResolved": false
}
```

---

# Phase 35: Detect Destructive Intent

Actions:

```text
DELETE
CLEAR
RESET
REMOVE
CANCEL
OVERWRITE
```

Set:

```text
destructive = true
```

Nhưng Safety layer quyết định risk cuối.

---

# Phase 36: Preserve User Wording Where Important

Không mất wording quan trọng:

```text
must
should
không
chỉ
trước
sau
ít nhất
tối đa
```

Ví dụ:

```text
"Không quá 2 tiếng."
```

không normalize thành:

```text
2 hours exactly
```

---

# Phase 37: Context Priority

Khi interpret:

```text
1. Current explicit message
2. Current conversation
3. Selected resource context
4. Current workflow
5. Memory
6. AI inference
```

Memory không override current message.

---

# Phase 38: User Correction Priority

New correction:

```text
"Không, thứ Sáu."
```

phải override earlier:

```text
"thứ Năm"
```

trong pending request.

---

# Phase 39: Intent History

Trong workflow có thể giữ:

```text
previousIntent
pendingAction
currentCorrection
confirmationState
```

Không nhất thiết persist long-term.

---

# Phase 40: Output Structured Intent

Recommended:

```json
{
  "messageId": "",

  "requestType": "ACTION",

  "primaryGoal": {
    "type": "PLAN_AND_SCHEDULE",
    "description": "",
    "confidence": 0.96
  },

  "multiIntent": true,

  "intents": [
    {
      "id": "intent_1",
      "domain": "CALENDAR",
      "type": "FIND_FREE_TIME",
      "operation": "READ",
      "confidence": 0.98,

      "entities": [],

      "slots": {},

      "constraints": [],

      "dependsOn": []
    }
  ],

  "ambiguities": [],

  "requiredContext": [],

  "recommendedSkills": [],

  "requiresPlanner": false,

  "requiresSafety": false
}
```

---

# Intent Interface

```ts
interface ParsedIntent {
  id: string;

  domain: IntentDomain;

  type: IntentType;

  operation:
    | "READ"
    | "CREATE"
    | "UPDATE"
    | "DELETE"
    | "PLAN"
    | "ANALYZE"
    | "CONFIRM"
    | "CANCEL";

  confidence: number;

  entities: ExtractedEntity[];

  slots: IntentSlot[];

  constraints: IntentConstraint[];

  dependencies: string[];

  missingInformation: MissingInformation[];

  ambiguities: IntentAmbiguity[];
}
```

---

# Intent Understanding Result

```ts
interface IntentUnderstandingResult {
  success: boolean;

  requestType: RequestType;

  primaryGoal: UserGoal;

  multiIntent: boolean;

  intents: ParsedIntent[];

  requiredContext: ContextRequirement[];

  recommendedSkills: SkillRoute[];

  requiresPlanner: boolean;

  requiresSafety: boolean;

  conversationAction?:
    | "NEW_REQUEST"
    | "FOLLOW_UP"
    | "CORRECTION"
    | "CONFIRMATION"
    | "REJECTION"
    | "CANCELLATION";

  confidence: number;

  warnings: string[];

  error?: IntentError;
}
```

---

# Phase 41: Skill Routing Examples

## Example 1

User:

```text
"Tạo task nộp bài ngày mai."
```

Intent:

```text
CREATE_TASK
```

Route:

```text
TaskManager
```

---

## Example 2

```text
"Nhắc tôi trước deadline task này 2 tiếng."
```

Intents:

```text
READ_TASK
CREATE_REMINDER
```

Route:

```text
TaskManager
→ ReminderSkill
```

---

## Example 3

```text
"File này có deadline gì?"
```

Route:

```text
DocumentAnalyst / RAGQA
```

depending on whether extraction or deep QA.

---

## Example 4

```text
"Dựa vào file này lập lịch học."
```

Route:

```text
DocumentAnalyst
→ StudyWorkPlanner
→ CalendarAssistant optional
```

---

## Example 5

```text
"Doanh thu giảm vì sao?"
```

Route:

```text
DataAnalyst
```

---

## Example 6

```text
"Xóa lịch đó."
```

Intent:

```text
DELETE_EVENT
```

But:

```text
target unresolved
```

Route:

```text
EntityResolution
→ CalendarAssistant
→ Safety
```

---

# Phase 42: Avoid Over-Routing

Không gọi 8 skill cho request đơn giản.

User:

```text
"Task hôm nay có gì?"
```

Không cần:

```text
Memory
Planner
DataAnalyst
RAG
```

Chỉ:

```text
TaskManager
```

---

# Principle

```text
Use the minimum skill set
that can correctly complete the request.
```

---

# Phase 43: Parallel Routing

Independent intents:

```text
"Cho tôi task và lịch ngày mai."
```

Route:

```text
TaskManager ────────┐
                    ├→ Response
CalendarAssistant ──┘
```

---

# Phase 44: Sequential Routing

Dependent:

```text
"Tìm deadline trong file rồi nhắc trước 1 ngày."
```

```text
RAGQA / DocumentAnalyst
        ↓
ReminderSkill
```

---

# Phase 45: Intent Re-Evaluation

Sau Context Builder có thể phát hiện information làm thay đổi interpretation.

Ví dụ user:

```text
"Dời meeting với Nam."
```

Context finds:

```text
exactly one matching meeting
```

Intent confidence tăng.

Có thể re-run lightweight intent refinement.

---

# Phase 46: Clarification Policy

Intent Understanding không nên hỏi clarification mọi lúc.

Ask only when missing information:

```text
materially changes answer
or
makes action unsafe
```

---

# Clarification Needed

```text
"Xóa task."
```

Có nhiều tasks.

---

# Clarification Not Needed

```text
"Tạo task làm report."
```

Priority missing nhưng optional.

---

# Phase 47: Best-Effort Draft

Nếu ambiguity không nguy hiểm:

có thể tạo draft.

Example:

```text
"Chiều mai dành khoảng 1 tiếng học."
```

Could produce:

```text
timeWindow = afternoon
duration ≈ 60 minutes
status = DRAFT
```

không cần invent exact time.

---

# Phase 48: Safety Handoff

Intent Understanding phải mark:

```text
requiresSafety
```

khi detect:

```text
WRITE
DELETE
BULK
EXTERNAL_SIDE_EFFECT
AMBIGUOUS_MUTATION
```

Safety layer vẫn đánh giá cuối.

---

# Phase 49: Confirmation Handoff

Nếu message itself là:

```text
"Xác nhận."
```

Intent Understanding phải resolve pending confirmation context.

Output:

```json
{
  "conversationAction": "CONFIRMATION",
  "targetActionId": "action_123"
}
```

Không execute trực tiếp.

---

# Phase 50: Intent Versioning

Nếu user sửa request:

```text
intent_v1
→ correction
→ intent_v2
```

Pending execution phải sử dụng latest version.

---

# Phase 51: Avoid Keyword Routing

Bad:

```text
message.includes("calendar")
→ CalendarAssistant
```

Bad:

```text
message.includes("deadline")
→ ReminderSkill
```

Need semantic understanding.

---

# Example

```text
"Deadline là gì?"
```

Question, not reminder.

---

```text
"Trước deadline nhắc tôi."
```

Reminder.

---

# Phase 52: Detect Implicit Goal

User:

```text
"Tôi có 10 task và chỉ còn 3 tiếng."
```

Có thể implicit:

```text
need prioritization / planning
```

Nhưng không tự execute schedule.

Possible:

```text
ASSESS_WORKLOAD
```

---

# Phase 53: Avoid Over-Inference

User:

```text
"Tôi có 10 task."
```

Không automatically infer:

```text
CREATE_PLAN
```

nếu user chỉ đang cung cấp context.

---

# Phase 54: Statement vs Request

Phải detect:

```text
STATEMENT
REQUEST
```

Example:

```text
"Tôi làm việc từ 8h đến 17h."
```

Could be context/memory candidate.

Không phải calendar creation.

---

# Phase 55: Memory Candidate Flag

Intent Understanding có thể emit:

```json
{
  "memoryCandidate": true
}
```

cho:

```text
"Từ giờ tôi thích học sau 20h."
```

Memory Skill quyết định persistence.

---

# Phase 56: Tool Capability Awareness

Intent Understanding không route tới tool không hỗ trợ action.

Ví dụ user:

```text
"Gửi SMS..."
```

Nếu system không có SMS:

Intent vẫn:

```text
SEND_SMS
```

nhưng capability:

```text
UNAVAILABLE
```

Không giả vờ route thành email.

---

# Phase 57: Unsupported Intent

Return:

```text
UNSUPPORTED_INTENT
```

khi platform không có khả năng hỗ trợ.

Không map sai intent chỉ để có result.

---

# Phase 58: Confidence Calibration

Testing phải kiểm tra:

```text
90% confidence cases
```

có thật sự correct khoảng mức tương ứng không.

Không để mọi prediction:

```text
0.99
```

---

# Phase 59: Intent Logging

Có thể log:

```text
messageId
requestType
primaryIntent
secondaryIntents
confidence
ambiguity
routing
latency
```

Không cần log raw sensitive message nếu policy không cho phép.

---

# Phase 60: Deliver

Intent Understanding thường là internal skill.

Không cần show technical output cho user.

Internal deliver:

```json
{
  "primaryGoal": "",
  "intents": [],
  "requiredContext": [],
  "recommendedSkills": [],
  "ambiguities": [],
  "requiresPlanner": false,
  "requiresSafety": false
}
```

Nếu cần clarification:

Response Composer chuyển ambiguity thành câu hỏi tự nhiên.

---

# Error Types

```text
INTENT_NOT_DETECTED
LOW_CONFIDENCE

MULTI_INTENT_PARSE_FAILED

REFERENCE_UNRESOLVED
AMBIGUOUS_INTENT
AMBIGUOUS_TARGET
AMBIGUOUS_TIME
AMBIGUOUS_SCOPE

REQUIRED_SLOT_MISSING

CONTEXT_REQUIRED

UNSUPPORTED_INTENT
CAPABILITY_UNAVAILABLE

CONVERSATION_CONTEXT_UNAVAILABLE

INVALID_CONFIRMATION_REFERENCE
```

---

# Recovery

## Intent Not Detected

Fallback:

```text
GENERAL_REQUEST
```

hoặc minimal clarification nếu cần.

Không invent action.

---

# Low Confidence

Nếu read-only:

có thể continue conservative interpretation.

Nếu destructive:

block execution.

---

# Reference Unresolved

Do not guess.

Delegate Entity Resolution / Context Builder.

---

# Multi-Intent Parse Failure

Handle primary intent first only if doing so does not lose user's requested operations.

Prefer reparse before execution.

---

# Required Context Missing

Request Context Builder.

Không hallucinate context.

---

# Unsupported Intent

Tell orchestrator capability unavailable.

Không silently replace with another action.

---

# Anti-Patterns

## 1. Keyword Intent Detection

Không:

```text
"nhắc"
→ reminder
```

without semantic context.

---

## 2. One Message = One Intent

Sai.

---

## 3. Always Ask Clarification

UX tệ.

---

## 4. Never Ask Clarification

Nguy hiểm.

---

## 5. Optional Slot Blocks Action

Không.

---

## 6. Missing Critical Target Ignored

Không.

---

## 7. Suggestion = Execution

Không.

---

## 8. Question = Action

Không.

---

## 9. Statement = Request

Không.

---

## 10. Negation Ignored

Không.

---

## 11. Correction Creates Duplicate Action

Không.

---

## 12. Confirmation Applies Globally

Không.

---

## 13. Memory Overrides Message

Không.

---

## 14. Reference Guessing

Không.

---

## 15. Slot Guessing With High Confidence

Không.

---

## 16. AM/PM Guessing

Không khi context không đủ.

---

## 17. Over-Routing

Không gọi mọi skill.

---

## 18. Under-Routing

Không bỏ secondary intent.

---

## 19. Ignore Dependencies

Không chạy downstream intent trước upstream result.

---

## 20. LLM Does Date Arithmetic

Không.

---

## 21. Flat Intent Explosion

Không thiết kế 500 intent không hierarchy.

---

## 22. Hard-Code Intent by UI Page

User có thể yêu cầu Calendar từ Chat page.

Intent phải độc lập UI.

---

# Deterministic Responsibilities

Code/rules nên xử lý:

```text
intent schema validation
required slot definitions
intent → skill mapping
dependency graph
permission-independent risk flag
negation flags after extraction
confidence thresholds
```

---

# LLM Responsibilities

LLM phù hợp cho:

```text
semantic intent detection
multi-intent decomposition
goal understanding
entity extraction
constraint understanding
reference interpretation
ambiguity detection
correction understanding
```

---

# Performance

## Fast Path

Simple:

```text
"Tạo task mua sách."
```

Không cần full reasoning pipeline phức tạp.

Can use:

```text
Intent
→ slots
→ route
```

---

# Complex Path

```text
"Đọc file này, tìm deadline, xem lịch tuần tới rồi sắp thời gian làm và nhắc trước một ngày."
```

Needs:

```text
multi-intent
dependency graph
context requirements
planner routing
```

---

# Cache Intent Taxonomy

Intent definitions/skill routing maps có thể cache.

Không cache user intent result across unrelated messages.

---

# Parallel Extraction

Có thể parallel:

```text
entity extraction
constraint extraction
temporal expression detection
```

nếu architecture phù hợp.

---

# Testing

Phải test ít nhất:

## Simple Read

```text
"Hôm nay tôi có lịch gì?"
```

→ READ_CALENDAR

---

## Simple Create

```text
"Tạo task làm report."
```

→ CREATE_TASK

---

## Question vs Action

```text
"Task là gì?"
```

không create task.

---

## Suggest vs Execute

```text
"Gợi ý một lịch học."
```

không create calendar event.

---

## Multi-Intent

```text
"Tìm deadline, tạo task và nhắc tôi."
```

detect 3 intents.

---

## Sequential Dependency

Reminder depends on deadline extraction.

---

## Parallel Intent

Read tasks + calendar simultaneously.

---

## Negation

```text
"Đừng tạo lịch."
```

No create event.

---

## Mixed Positive + Negative

```text
"Tạo task nhưng không thêm lịch."
```

correct.

---

## Correction

```text
"8 giờ... à không 9 giờ."
```

latest time wins.

---

## Follow-Up

```text
"Còn ngày mai?"
```

resolve previous domain.

---

## Pronoun

```text
"Dời nó sang thứ Sáu."
```

needs context/entity resolution.

---

## Ambiguous Target

```text
"Xóa meeting."
```

block destructive action.

---

## Missing Optional Slot

```text
"Tạo task ABC."
```

still valid.

---

## Missing Required Slot

```text
"Tạo reminder."
```

purpose/time missing.

---

## Time Ambiguity

```text
"8 giờ."
```

don't fake AM/PM.

---

## Recurrence

```text
"Mỗi thứ Hai."
```

detect recurring.

---

## Conditional

```text
"Nếu task chưa xong thì nhắc."
```

detect condition.

---

## Confirmation

```text
"Làm đi."
```

resolve pending action.

---

## Rejection

```text
"Thôi không cần."
```

cancel pending action.

---

## Memory Candidate

```text
"Từ giờ tôi thích học buổi tối."
```

flag candidate.

---

## Statement Only

```text
"Tôi có 5 task."
```

do not automatically execute plan.

---

## Implicit Request

```text
"Tôi có 5 task mà chỉ còn 1 tiếng."
```

detect workload/prioritization need with appropriate confidence.

---

## Vietnamese Typo

```text
"mai 8h nhac tui cham cong"
```

understand reminder.

---

## Mixed Language

```text
"Create task nộp report tomorrow."
```

understand correctly.

---

## Unsupported Capability

Correctly identify without substituting fake action.

---

# Acceptance Criteria

Intent Understanding Skill hoàn chỉnh khi có thể:

1. Hiểu natural-language request.
2. Hiểu tiếng Việt informal.
3. Hỗ trợ mixed language.
4. Phân biệt question và action.
5. Phân biệt statement và request.
6. Phân biệt suggestion và execution.
7. Phân biệt plan và create action.
8. Detect primary intent.
9. Detect secondary intent.
10. Detect multi-intent.
11. Split atomic intents.
12. Detect intent dependencies.
13. Detect parallel intents.
14. Extract user goal.
15. Extract entities.
16. Extract slots.
17. Extract constraints.
18. Phân biệt hard/soft constraints.
19. Detect negation.
20. Detect correction.
21. Detect confirmation.
22. Detect rejection.
23. Detect cancellation.
24. Resolve conversation references.
25. Detect unresolved references.
26. Detect temporal expressions.
27. Detect recurrence.
28. Detect conditional intent.
29. Detect missing information.
30. Phân biệt required/optional slot.
31. Detect ambiguity.
32. Classify ambiguity severity.
33. Produce intent confidence.
34. Produce slot confidence.
35. Determine required context.
36. Determine skill routing hints.
37. Determine when Planner is needed.
38. Determine read/write/destructive type.
39. Detect bulk intent.
40. Detect external side-effect potential.
41. Flag Safety requirement.
42. Respect current request over memory.
43. Respect user corrections.
44. Avoid keyword-only routing.
45. Avoid over-routing.
46. Avoid under-routing.
47. Avoid unnecessary clarification.
48. Block dangerous low-confidence execution.
49. Handle unsupported intent.
50. Produce structured machine-readable output.
51. Support follow-up turns.
52. Support pending-action confirmation.
53. Support intent versioning.
54. Support capability awareness.
55. Support observability.
56. Support confidence calibration tests.

---

# Final Rule

Intent Understanding không chỉ phải làm:

```text
User Text
→ Intent Label
```

Nó phải vận hành:

```text
User Message
      ↓
Language / Normalization
      ↓
Conversation Context
      ↓
Request Type
      ↓
Primary Goal
      ↓
Single / Multi Intent
      ↓
Action / Question / Plan
      ↓
Entities
      ↓
Slots
      ↓
Constraints
      ↓
Negation
      ↓
Correction / Confirmation
      ↓
References
      ↓
Temporal Expressions
      ↓
Conditions
      ↓
Dependencies
      ↓
Missing Information
      ↓
Ambiguity
      ↓
Confidence
      ↓
Required Context
      ↓
Recommended Skills
      ↓
Planner / Safety Flags
      ↓
Structured Intent
```

Luôn tuân thủ:

```text
KEYWORD
≠
INTENT
```

```text
USER WORDS
≠
USER GOAL
```

```text
ONE MESSAGE
≠
ONE INTENT
```

```text
QUESTION
≠
ACTION
```

```text
SUGGESTION
≠
EXECUTION
```

```text
STATEMENT
≠
COMMAND
```

```text
NEGATED ACTION
→ DO NOT EXECUTE
```

```text
NEW CORRECTION
>
OLD REQUEST VALUE
```

```text
CURRENT USER REQUEST
>
MEMORY
```

```text
UNKNOWN REFERENCE
→ DO NOT GUESS
```

```text
LOW CONFIDENCE
+
HIGH RISK
→ NO EXECUTION
```

```text
OPTIONAL INFORMATION MISSING
→ DO NOT BLOCK UNNECESSARILY
```

```text
MULTI-INTENT
→ PRESERVE ALL REQUIRED OPERATIONS
```

Mục tiêu cuối cùng:

**Intent Understanding Skill phải giúp TamCam AI không còn phản ứng theo keyword, mà thực sự hiểu người dùng đang muốn đạt được điều gì, yêu cầu gồm bao nhiêu bước, thông tin nào đã có, thông tin nào còn thiếu, điểm nào còn mơ hồ và skill nào cần được gọi tiếp. Đây là lớp nền giúp toàn bộ Agent hiểu đúng trước khi bắt đầu suy nghĩ hoặc hành động.**