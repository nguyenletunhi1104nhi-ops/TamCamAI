---
name: reminder
description: "Quản lý hệ thống nhắc việc thông minh cho TamCam AI: tạo, đọc, sửa, hủy và theo dõi reminder một lần hoặc định kỳ; hỗ trợ deadline, sinh nhật, chấm công, task follow-up, meeting preparation, recurring routines và các mốc thời gian quan trọng. Skill phải hiểu thời gian tự nhiên, timezone, recurrence, liên kết Task/Calendar, chống reminder trùng, tự ngừng khi điều kiện không còn phù hợp và xác minh mọi thao tác ghi. Reminder Skill quyết định khi nào cần nhắc; Notification layer quyết định gửi thông báo qua kênh nào."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: temporal-automation
  type: action-skill
---

# Reminder Skill

## Purpose

Reminder Skill là **Temporal Trigger & Follow-up Engine** của TamCam AI.

Skill này KHÔNG chỉ làm:

```text
User:
"Nhắc tôi lúc 8 giờ."

→ save reminder
```

Mà phải quản lý toàn bộ lifecycle:

```text
User Request
      ↓
Understand Reminder Intent
      ↓
Resolve Time / Date / Timezone
      ↓
Resolve Trigger Type
      ↓
Resolve Recurrence
      ↓
Check Existing Reminder
      ↓
Check Task / Calendar Context
      ↓
Detect Duplicate
      ↓
Build Reminder Draft
      ↓
Safety / Confirmation
      ↓
Create / Update / Cancel
      ↓
Verify
      ↓
Trigger
      ↓
Check Current Relevance
      ↓
Deliver via Notification Layer
      ↓
Track Result
```

Mục tiêu:

**Nhắc đúng việc, đúng người, đúng thời điểm, đúng tần suất và chỉ nhắc khi reminder vẫn còn có ý nghĩa.**

---

# Reminder vs Notification

Phải tách rõ hai responsibility.

## Reminder Skill

Quyết định:

```text
WHAT to remind
WHEN to remind
WHY to remind
HOW OFTEN
WHEN to stop
```

## Notification Layer

Quyết định:

```text
HOW to deliver
```

Ví dụ:

```text
push notification
email
in-app notification
SMS
```

nếu hệ thống hỗ trợ.

Kiến trúc:

```text
Reminder Skill
      ↓
Trigger
      ↓
Notification Service
      ↓
User
```

Không để Reminder Skill phụ thuộc cứng vào một notification provider.

---

# Core Capabilities

Skill phải hỗ trợ ít nhất:

```text
CREATE_REMINDER
READ_REMINDER
LIST_REMINDERS
SEARCH_REMINDER
UPDATE_REMINDER
CANCEL_REMINDER
DELETE_REMINDER

CREATE_ONE_TIME
CREATE_RECURRING

PAUSE_REMINDER
RESUME_REMINDER

LINK_TASK
LINK_CALENDAR_EVENT

DEADLINE_REMINDER
BIRTHDAY_REMINDER
ATTENDANCE_REMINDER
FOLLOW_UP_REMINDER
ROUTINE_REMINDER
EVENT_REMINDER

SNOOZE
RESCHEDULE

DETECT_DUPLICATE
DETECT_CONFLICT

TRIGGER
VERIFY
```

---

# When to Use This Skill

Use this skill khi user muốn:

- Nhắc một việc
- Nhắc vào giờ cụ thể
- Nhắc vào ngày cụ thể
- Nhắc trước deadline
- Nhắc định kỳ
- Nhắc mỗi ngày
- Nhắc hằng tuần
- Nhắc hằng tháng
- Nhắc sinh nhật
- Nhắc chấm công
- Nhắc uống thuốc
- Nhắc học
- Nhắc làm việc
- Nhắc gửi báo cáo
- Nhắc follow-up
- Nhắc trước cuộc họp
- Nhắc khi task sắp đến hạn
- Nhắc task quá hạn
- Tạm dừng reminder
- Hủy reminder
- Đổi giờ reminder
- Snooze reminder
- Kiểm tra reminder đang có

Ví dụ:

```text
"Nhắc tôi học từ vựng lúc 20:00 mỗi ngày."
```

```text
"Nhắc tôi chấm công lúc 8 giờ sáng từ thứ Hai đến thứ Sáu."
```

```text
"Nhắc tôi trước deadline bài tập 1 ngày."
```

```text
"Nhắc sinh nhật mẹ tôi mỗi năm."
```

```text
"Nhắc tôi follow-up khách sau 2 ngày."
```

```text
"Trước meeting 30 phút nhắc tôi chuẩn bị."
```

```text
"Task này nếu chưa xong trước thứ Sáu thì nhắc tôi."
```

---

# DO NOT Use This Skill As Primary Skill When

## User chỉ muốn tạo calendar event

```text
"Tạo lịch họp 15:00."
```

→ `CalendarAssistantSkill`

---

## User chỉ muốn tạo task

```text
"Tạo task nộp báo cáo."
```

→ `TaskManagerSkill`

---

## User muốn lập lịch nhiều hoạt động

```text
"Lập lịch ôn IELTS trong 2 tuần."
```

→ `StudyWorkPlanner`

Sau đó có thể:

```text
Planner
→ Reminder Skill
```

---

## User muốn đọc deadline từ file

```text
"Tìm deadline trong tài liệu."
```

→ `DocumentAnalyst`

Sau đó:

```text
DocumentAnalyst
→ Reminder Skill
```

---

# Core Principle

**REMINDER KHÔNG PHẢI LÀ MỘT DÒNG TEXT + THỜI GIAN.**

Reminder phải có:

```text
Purpose
Trigger
Timezone
Recurrence
Context
Status
Stop Condition
Source
```

---

# Second Core Principle

**ĐỪNG NHẮC NGƯỜI DÙNG VỀ MỘT VIỆC KHÔNG CÒN CẦN NHẮC.**

Ví dụ:

```text
Task completed
```

thì reminder deadline liên quan phải:

```text
cancel
or
skip trigger
```

tùy policy.

---

# Reminder Types

Hỗ trợ:

```text
ONE_TIME
RECURRING
DEADLINE
EVENT
TASK
BIRTHDAY
ATTENDANCE
FOLLOW_UP
ROUTINE
CONDITIONAL
```

---

# Reminder Trigger Types

```text
ABSOLUTE_TIME
RELATIVE_TIME
RECURRENCE
TASK_DEADLINE
EVENT_START
DATE_ANNIVERSARY
FOLLOW_UP_DELAY
CONDITION
```

---

# Reminder Lifecycle

```text
SUGGESTED
    ↓
DRAFT
    ↓
ACTIVE
    ↓
TRIGGERED
```

Có thể tiếp tục:

```text
SNOOZED
PAUSED
COMPLETED
CANCELLED
EXPIRED
FAILED
```

Recurring reminder:

```text
ACTIVE
→ TRIGGERED
→ ACTIVE
```

cho tới stop condition.

---

# Reminder Data Model

```ts
interface Reminder {
  id?: string;

  userId: string;

  title: string;

  message?: string;

  type: ReminderType;

  trigger: ReminderTrigger;

  timezone: string;

  recurrence?: RecurrenceRule;

  status: ReminderStatus;

  source?: ReminderSource;

  taskId?: string;

  calendarEventId?: string;

  stopCondition?: StopCondition;

  notificationPolicy?: NotificationPolicy;

  createdAt?: DateTime;

  updatedAt?: DateTime;

  lastTriggeredAt?: DateTime;

  nextTriggerAt?: DateTime;
}
```

---

# Reminder Source

```text
USER
TASK
CALENDAR
PLANNER
DOCUMENT
OFFICE_ADMIN
MEMORY
SYSTEM
```

---

# Phase 1: Understand Intent

Detect:

```text
CREATE
READ
SEARCH
UPDATE
CANCEL
DELETE
PAUSE
RESUME
SNOOZE
RESCHEDULE
```

Ví dụ:

```text
"Mỗi ngày 8 giờ nhắc tôi chấm công."
```

→

```json
{
  "intent": "CREATE",
  "type": "ATTENDANCE",
  "recurring": true
}
```

---

# GATE

Không mutation nếu không xác định được reminder intent ở mức đủ an toàn.

---

# Phase 2: Resolve Reminder Purpose

Reminder phải hiểu semantic purpose.

Ví dụ:

```text
"Nhắc tôi 8 giờ."
```

chưa đủ content nếu không có context trước đó.

Nếu conversation trước đang nói:

```text
chấm công
```

thì có thể resolve:

```text
purpose = attendance
```

Nếu không:

```text
REMINDER_PURPOSE_UNCLEAR
```

---

# Reminder Purpose Examples

```text
Review vocabulary
Submit report
Clock in
Prepare meeting
Call customer
Birthday
Pay bill
Complete assignment
```

---

# Phase 3: Resolve Time

Phải parse:

```text
absolute date
absolute time
relative time
day part
weekday
timezone
```

Ví dụ:

```text
"8 giờ tối mai"
```

→ structured datetime.

---

# Timezone Rule

Reminder phải có timezone.

Ví dụ:

```json
{
  "timezone": "Asia/Ho_Chi_Minh"
}
```

Internal storage có thể dùng UTC.

Display/trigger calculation phải preserve local timezone semantics.

---

# GATE

Không create reminder nếu trigger time không thể xác định đủ an toàn.

---

# Phase 4: Relative Time

Ví dụ:

```text
"Nhắc tôi sau 2 tiếng."
```

→

```text
now + 2h
```

Dùng deterministic datetime arithmetic.

Không để LLM tự tính timestamp.

---

# Phase 5: Recurrence

Hỗ trợ ít nhất:

```text
HOURLY
DAILY
WEEKLY
MONTHLY
YEARLY
WEEKDAYS
CUSTOM
```

Ví dụ:

```text
"Mỗi thứ Hai và thứ Tư lúc 20:00."
```

→

```json
{
  "frequency": "WEEKLY",
  "daysOfWeek": [
    "MO",
    "WE"
  ],
  "time": "20:00"
}
```

---

# Recurrence Model

```ts
interface RecurrenceRule {
  frequency:
    | "DAILY"
    | "WEEKLY"
    | "MONTHLY"
    | "YEARLY"
    | "CUSTOM";

  interval: number;

  daysOfWeek?: string[];

  dayOfMonth?: number;

  startAt: DateTime;

  until?: DateTime;

  count?: number;
}
```

---

# Phase 6: Stop Conditions

Recurring reminders phải có khả năng dừng.

Các stop condition:

```text
DATE_REACHED
COUNT_REACHED
TASK_COMPLETED
EVENT_CANCELLED
USER_CANCELLED
CONDITION_RESOLVED
NEVER
```

---

# Example

Reminder:

```text
"Nhắc tôi mỗi ngày làm assignment cho đến deadline."
```

Stop:

```text
deadline reached
OR
task completed
```

Không tiếp tục nhắc sau completion.

---

# Phase 7: Existing Reminder Read

Trước CREATE/UPDATE/CANCEL:

search reminders liên quan.

Không dựa chỉ vào conversation state.

Source of truth:

```text
1. Reminder repository
2. Verified reminder result
3. Current request
4. Conversation
5. Memory
```

---

# Phase 8: Duplicate Detection

Phải chống reminder trùng.

Có thể so:

```text
normalized title
trigger
recurrence
taskId
eventId
sourceId
```

---

# Duplicate Levels

```text
EXACT_DUPLICATE
LIKELY_DUPLICATE
SIMILAR_REMINDER
NONE
```

---

# Example

Existing:

```text
20:00 daily — Học từ vựng
```

New:

```text
20:00 daily — Học từ vựng
```

→

```text
EXACT_DUPLICATE
```

Không tạo lần nữa.

---

# Deduplication Key

```text
hash(
  userId
  + normalizedPurpose
  + normalizedTrigger
  + recurrence
  + sourceId
)
```

---

# GATE

Exact duplicate → không create.

---

# Phase 9: Build Reminder Draft

Ví dụ:

```json
{
  "action": "reminder.create",

  "status": "DRAFT",

  "reminder": {
    "title": "Chấm công",
    "type": "ATTENDANCE",
    "timezone": "Asia/Ho_Chi_Minh",

    "trigger": {
      "time": "08:00"
    },

    "recurrence": {
      "frequency": "WEEKLY",
      "daysOfWeek": [
        "MO",
        "TU",
        "WE",
        "TH",
        "FR"
      ]
    }
  }
}
```

---

# Phase 10: Reminder Risk Assessment

## LOW

```text
read reminders
search
draft
```

## MEDIUM

```text
create one reminder
update own reminder
pause/resume
```

## HIGH

```text
bulk create
bulk update
cancel many reminders
modify reminders tied to shared workflows
```

---

# Phase 11: Confirmation

Không cần hỏi lại nếu user đã yêu cầu rõ:

```text
"Mỗi ngày lúc 20:00 nhắc tôi học từ vựng."
```

và không có ambiguity/duplicate/risk.

Có thể tạo trực tiếp nếu product policy cho phép.

---

# Confirmation Required

Nên yêu cầu khi:

```text
bulk create
bulk cancel
bulk modify
uncertain target
replace multiple reminders
destructive linked behavior
```

---

# Phase 12: Create Reminder

Execution:

```text
ReminderSkill
      ↓
ReminderAdapter
      ↓
Reminder Database / Scheduler
```

Không để natural-language model trực tiếp tạo scheduler job.

---

# Reminder Adapter

```ts
interface ReminderAdapter {
  getReminder(id: string): Promise<Reminder>;

  listReminders(
    filter: ReminderFilter
  ): Promise<Reminder[]>;

  createReminder(
    input: CreateReminderInput
  ): Promise<CreateReminderResult>;

  updateReminder(
    id: string,
    patch: ReminderPatch
  ): Promise<UpdateReminderResult>;

  cancelReminder(
    id: string
  ): Promise<CancelReminderResult>;
}
```

---

# Phase 13: Verify Creation

Sau create:

```text
create
→ reminderId
→ read reminder
→ compare
→ VERIFIED
```

Verify:

```text
title
nextTriggerAt
timezone
recurrence
status
source
```

---

# GATE

Không nói:

```text
"Đã tạo reminder."
```

nếu create chưa verify.

---

# Phase 14: Update Reminder

Flow:

```text
resolve target
→ read
→ calculate patch
→ validate
→ update
→ read back
→ verify
```

---

# Partial Update Rule

User:

```text
"Đổi giờ nhắc sang 8:30."
```

Chỉ thay:

```text
trigger time
```

Không tự sửa:

```text
title
recurrence
message
source
```

---

# Phase 15: Cancel Reminder

Flow:

```text
identify exact target
→ read
→ cancel
→ verify status
```

Expected:

```text
CANCELLED
```

---

# Delete vs Cancel

Ưu tiên:

```text
CANCEL
```

hơn hard delete nếu cần audit/history.

Hard delete chỉ khi architecture/policy cho phép.

---

# Phase 16: Pause / Resume

Recurring reminders có thể:

```text
ACTIVE
→ PAUSED
→ ACTIVE
```

Pause không xóa recurrence rule.

---

# Phase 17: Snooze

User:

```text
"Nhắc lại tôi sau 15 phút."
```

Không tạo reminder duplicate nếu có thể dùng snooze.

Model:

```json
{
  "action": "SNOOZE",
  "durationMinutes": 15
}
```

---

# Phase 18: Deadline Reminder

Task:

```text
Deadline = Friday 23:59
```

User:

```text
"Nhắc tôi trước 1 ngày."
```

Trigger:

```text
Thursday 23:59
```

hoặc theo reminder policy phù hợp.

Dùng deterministic calculation.

---

# Deadline Reminder Source

Nên link:

```json
{
  "taskId": "task_123",
  "source": "TASK"
}
```

---

# Phase 19: Multi-Stage Deadline Reminders

Có thể hỗ trợ:

```text
7 days before
3 days before
1 day before
2 hours before
```

Ví dụ:

```text
"Nhắc tôi trước deadline 3 ngày và 1 ngày."
```

Có thể biểu diễn thành:

```text
one reminder rule with multiple offsets
```

hoặc nhiều child reminders.

---

# Avoid Reminder Spam

Không tự tạo:

```text
7 days
6 days
5 days
4 days
3 days
...
```

trừ khi user yêu cầu.

---

# Phase 20: Birthday Reminder

Birthday reminder thường là:

```text
YEARLY
```

Ví dụ:

```text
Birthday date = 12/09
```

→ yearly trigger.

---

# Birthday Year Handling

Nếu birth year không cần thiết cho reminder:

không bắt buộc phải biết năm sinh.

---

# Birthday Reminder Options

Có thể hỗ trợ:

```text
same day
1 day before
1 week before
```

---

# Phase 21: Attendance / Clock-in Reminder

Ví dụ:

```text
"Nhắc chấm công lúc 8h từ thứ Hai đến thứ Sáu."
```

Recurrence:

```text
MO TU WE TH FR
08:00
```

---

# Attendance Intelligence

Có thể hỗ trợ:

```text
clock-in
clock-out
break check-in
timesheet submission
```

---

# Holiday Rule

Không tự bỏ reminder ngày lễ nếu hệ thống không có lịch nghỉ/holiday policy.

Nếu company calendar cung cấp holidays:

có thể apply:

```text
skipNonWorkingDays
```

---

# Phase 22: Follow-Up Reminder

Ví dụ:

```text
"Nhắc tôi follow-up seller sau 2 ngày."
```

Trigger:

```text
reference time + 2 days
```

Source có thể:

```text
TASK
OFFICE_CASE
CUSTOMER_CASE
```

---

# Follow-Up Stop Condition

Nếu case đã:

```text
RESOLVED
```

thì reminder có thể skip/cancel.

---

# Phase 23: Calendar Event Reminder

User:

```text
"Nhắc tôi trước cuộc họp 30 phút."
```

Pipeline:

```text
CalendarAssistant
→ resolve event
→ ReminderSkill
→ create relative reminder
```

---

# Event Relative Trigger

```json
{
  "type": "EVENT_START",
  "offsetMinutes": -30,
  "calendarEventId": "event_123"
}
```

---

# Event Change Sync

Nếu meeting đổi:

```text
14:00 → 16:00
```

linked reminder nên:

```text
recalculate trigger
```

Không giữ reminder cũ lúc 13:30.

---

# Phase 24: Task Integration

Task deadline changes:

```text
TaskManager
→ ReminderSkill
→ update linked deadline reminder
```

Task completed:

```text
TaskManager
→ ReminderSkill
→ cancel/disable reminder
```

---

# Phase 25: Planner Integration

Planner có thể tạo:

```text
study sessions
work sessions
routine
```

Reminder Skill chỉ tạo reminder khi cần.

Không phải mọi calendar block đều cần notification.

---

# Phase 26: Document Analyst Integration

Document:

```text
"Nộp báo cáo ngày 20."
```

Pipeline:

```text
DocumentAnalyst
→ extract deadline
→ user requests reminder
→ ReminderSkill
```

Không tự tạo reminder chỉ vì tài liệu có ngày.

---

# Phase 27: Office Admin Integration

Có thể hỗ trợ:

```text
weekly report
KPI submission
contract expiry
probation review
ticket follow-up
approval follow-up
```

Pipeline:

```text
OfficeAdmin
→ ReminderSkill
```

---

# Phase 28: Memory Integration

Memory có thể cung cấp:

```text
timezone
usual working days
preferred reminder lead time
default quiet hours
```

Nhưng current request phải override memory.

---

# Example

Memory:

```text
default reminder = 30 minutes before
```

User:

```text
"Nhắc tôi trước 2 tiếng."
```

→ 2 hours.

---

# Phase 29: Quiet Hours

Nếu product hỗ trợ:

```text
22:00–07:00
```

có thể là quiet hours.

Reminder Skill phải phân biệt:

```text
trigger time
```

và:

```text
delivery time
```

Notification policy quyết định delay/allow.

Critical reminder có thể có policy khác.

---

# Phase 30: Conditional Reminder

Advanced reminder:

```text
"Nếu thứ Sáu task vẫn chưa hoàn thành thì nhắc tôi."
```

Trigger không chỉ time.

Model:

```json
{
  "time": "Friday 17:00",
  "condition": {
    "resource": "task",
    "field": "status",
    "operator": "!=",
    "value": "COMPLETED"
  }
}
```

---

# Conditional Trigger Rule

Trước notification:

```text
evaluate condition
```

Nếu false:

```text
SKIP
```

---

# Phase 31: Reminder Relevance Check

Ngay trước trigger:

check:

```text
reminder ACTIVE?
source exists?
task completed?
event cancelled?
deadline changed?
condition still true?
```

---

# GATE

Reminder không được notify nếu đã không còn relevant.

---

# Phase 32: Reminder Trigger

Scheduler phát event:

```text
REMINDER_DUE
```

Reminder Skill:

```text
load reminder
→ validate state
→ evaluate condition
→ build notification request
```

---

# Phase 33: Notification Delegation

Output:

```json
{
  "notification": {
    "title": "Chấm công",
    "body": "Đến giờ chấm công.",
    "priority": "NORMAL"
  }
}
```

Notification service chịu delivery.

---

# Phase 34: Delivery Result

Có thể track:

```text
QUEUED
SENT
DELIVERED
FAILED
UNKNOWN
```

Reminder triggered không đồng nghĩa notification delivered.

---

# Important State Distinction

```text
REMINDER_TRIGGERED
≠
NOTIFICATION_DELIVERED
```

---

# Phase 35: Next Trigger Calculation

Recurring reminder sau trigger:

```text
calculateNextOccurrence()
```

Dùng recurrence engine.

Không dùng LLM.

---

# Phase 36: Missed Trigger

Ví dụ app/server offline.

Policy có thể:

```text
SEND_LATE
SKIP
SEND_IF_WITHIN_GRACE_PERIOD
```

Không hard-code một policy cho mọi reminder.

---

# Missed Reminder Schema

```json
{
  "scheduledAt": "",
  "currentTime": "",
  "latenessMinutes": 0,
  "policy": "SEND_IF_WITHIN_GRACE_PERIOD"
}
```

---

# Phase 37: Grace Period

Ví dụ:

```text
Reminder chấm công trễ 4 giờ
```

có thể không còn hữu ích.

Reminder deadline:

```text
trễ 10 phút
```

có thể vẫn hữu ích.

Policy phải theo reminder type.

---

# Phase 38: Duplicate Notifications

Scheduler retry không được gửi notification 2 lần.

Dùng:

```text
triggerInstanceId
idempotencyKey
```

---

# Example

```text
reminder_123
+
2026-08-14T08:00
```

→ unique trigger instance.

---

# Phase 39: Bulk Reminders

Ví dụ:

```text
"Tạo reminder cho tất cả deadline trong tháng này."
```

Flow:

```text
resolve resources
→ generate draft
→ duplicate check
→ summarize
→ confirmation if needed
→ create
→ verify all
```

---

# Bulk Result

```json
{
  "requested": 12,
  "created": 9,
  "duplicates": 2,
  "failed": 1
}
```

Không báo 12 thành công.

---

# Phase 40: Reminder Priority

Priority có thể:

```text
LOW
NORMAL
HIGH
CRITICAL
```

Ví dụ:

```text
birthday → NORMAL
deadline 15 min away → HIGH
clock-in → NORMAL
critical compliance deadline → HIGH/CRITICAL
```

Không tự set CRITICAL quá mức.

---

# Phase 41: Escalation

Một số reminder có thể escalate:

```text
remind
→ no action
→ remind again
```

chỉ khi user/workflow yêu cầu.

Không mặc định spam.

---

# Phase 42: Recurring Routine

Ví dụ:

```text
"Mỗi tối 20:00 học 20 từ."
```

Reminder:

```text
20:00 daily
```

Nếu Planner tạo routine calendar blocks:

có thể link thay vì duplicate reminder independent.

---

# Phase 43: Smart Reminder Suppression

Có thể suppress khi:

```text
task completed
calendar event cancelled
user snoozed
same reminder already triggered
duplicate reminder exists
```

---

# Phase 44: Reminder Grouping

Nếu cùng thời điểm có 10 reminders low priority:

Notification layer có thể group.

Reminder Skill có thể cung cấp grouping metadata.

Ví dụ:

```json
{
  "groupKey": "morning_tasks"
}
```

---

# Phase 45: User Timezone Change

Khi user đổi timezone:

phải phân biệt:

## Floating local reminder

```text
"Mỗi ngày lúc 8 giờ sáng."
```

→ nên vẫn là 08:00 local.

## Absolute reminder

```text
"Nhắc tôi lúc webinar bắt đầu 15:00 UTC."
```

→ absolute instant.

---

# Time Semantics

```text
FLOATING_LOCAL_TIME
ABSOLUTE_INSTANT
```

Phải lưu loại.

---

# Phase 46: Daylight Saving Time

Nếu timezone có DST:

recurrence engine phải dùng timezone-aware computation.

Không cộng cố định:

```text
24 hours
```

cho mọi "daily 8AM".

---

# Phase 47: Natural Language Understanding

Phải hiểu:

```text
"trước 30 phút"
"sau 2 ngày"
"mỗi sáng"
"mỗi tối"
"các ngày trong tuần"
"đầu tháng"
"cuối tháng"
"mỗi sinh nhật"
"trước deadline"
```

Nhưng convert sang structured rule trước execution.

---

# Phase 48: Ambiguity Handling

Critical ambiguity:

```text
unknown date
unknown target task
unknown target event
unclear recurrence
unclear time
```

phải resolve nếu có thể.

---

# Non-Critical Ambiguity

Ví dụ:

```text
message text
notification icon
```

không cần hỏi nếu system có default.

---

# Phase 49: Assumptions

Assumption phải explicit trong internal result.

```json
{
  "field": "time",
  "assumed": "08:00",
  "confidence": 0.61,
  "source": "user_preference"
}
```

Nếu assumption ảnh hưởng mạnh trigger:

cần tránh auto-execution khi confidence thấp.

---

# Phase 50: Action Model

Mọi write action structured.

```ts
interface ReminderAction {
  id: string;

  type:
    | "reminder.create"
    | "reminder.update"
    | "reminder.cancel"
    | "reminder.pause"
    | "reminder.resume"
    | "reminder.snooze"
    | "reminder.bulkCreate"
    | "reminder.bulkUpdate"
    | "reminder.bulkCancel";

  targetId?: string;

  risk:
    | "LOW"
    | "MEDIUM"
    | "HIGH"
    | "CRITICAL";

  requiresConfirmation: boolean;

  payload: unknown;

  idempotencyKey?: string;

  status:
    | "DRAFT"
    | "EXECUTING"
    | "EXECUTED"
    | "VERIFIED"
    | "FAILED";
}
```

---

# Phase 51: Idempotency

Create/trigger đều phải có idempotency.

Create:

```text
requestId
deduplicationKey
```

Trigger:

```text
reminderId
+
occurrenceTime
```

---

# Phase 52: Verification

## Create

```text
create
→ ID
→ read
→ compare
```

## Update

```text
update
→ read
→ compare patch
```

## Cancel

```text
cancel
→ read
→ status == CANCELLED
```

## Pause

```text
status == PAUSED
```

---

# GATE

Không báo:

```text
"Đã tạo lời nhắc"
```

nếu chưa verify.

---

# Phase 53: Deliver

## Create Mode

```text
# REMINDER

Nội dung:
Thời gian:
Lặp lại:
Liên kết:
Trạng thái:

Đã tạo và xác minh.
```

---

# Recurring Mode

```text
# NHẮC ĐỊNH KỲ

Việc:
Thời gian:
Ngày:
Bắt đầu:
Kết thúc:
```

---

# Deadline Mode

```text
# DEADLINE REMINDER

Task:
Deadline:
Nhắc trước:
Lần nhắc tiếp theo:
```

---

# Reminder List

```text
# REMINDERS

08:00 — Chấm công
20:00 — Học từ vựng
22:00 — Review task ngày mai
```

---

# Quick Response

User:

```text
"Nhắc tôi 8 giờ tối nay nộp bài."
```

Không trả full technical report.

Chỉ:

```text
Đã tạo và xác minh lời nhắc:
20:00 hôm nay — Nộp bài.
```

nếu tool thực sự thực hiện thành công.

---

# Input Schema

```json
{
  "userId": "",

  "intent": "",

  "reminder": {
    "id": null,
    "title": null,
    "message": null,
    "type": null,
    "trigger": null,
    "timezone": null,
    "recurrence": null,
    "taskId": null,
    "calendarEventId": null
  },

  "options": {
    "checkDuplicate": true,
    "linkResources": true
  }
}
```

---

# Output Schema

```json
{
  "skill": "reminder",

  "intent": "",

  "resolvedReminder": {},

  "duplicates": [],

  "nextTriggerAt": null,

  "linkedResources": [],

  "draftActions": [],

  "execution": {
    "requested": 0,
    "succeeded": 0,
    "failed": 0,
    "skipped": 0
  },

  "verification": {
    "verified": false
  },

  "requiresConfirmation": false,

  "warnings": []
}
```

---

# Reminder Result

```ts
interface ReminderResult {
  success: boolean;

  intent: ReminderIntent;

  confidence: number;

  reminder?: Reminder;

  duplicates: DuplicateReminder[];

  actions: ReminderAction[];

  requiresConfirmation: boolean;

  execution?: ReminderExecutionResult;

  verification?: VerificationResult;

  warnings: string[];

  error?: ReminderError;
}
```

---

# Error Types

```text
REMINDER_NOT_FOUND
REMINDER_PURPOSE_UNCLEAR
AMBIGUOUS_REMINDER_TARGET

INVALID_DATE
INVALID_TIME
INVALID_TIMEZONE
INVALID_RECURRENCE
INVALID_OFFSET

TRIGGER_IN_PAST
SOURCE_NOT_FOUND
TASK_NOT_FOUND
EVENT_NOT_FOUND

DUPLICATE_REMINDER
CONDITION_INVALID

REMINDER_SYSTEM_UNAVAILABLE
SCHEDULER_UNAVAILABLE
NOTIFICATION_UNAVAILABLE

CONFIRMATION_REQUIRED
PERMISSION_DENIED

EXECUTION_FAILED
PARTIAL_SUCCESS
VERIFICATION_FAILED

PROVIDER_TIMEOUT
RATE_LIMITED
```

---

# Recovery

## Reminder System Unavailable

Không fake creation.

Return:

```text
REMINDER_SYSTEM_UNAVAILABLE
```

Có thể tạo:

```text
ReminderDraft
```

---

# Scheduler Unavailable

Reminder có thể lưu nhưng:

```text
schedulingStatus = FAILED
```

Không gọi reminder hoàn chỉnh nếu scheduler chưa nhận job.

---

# Notification Service Unavailable

Reminder vẫn có thể tồn tại.

Nhưng phải nói:

```text
Reminder scheduled
Notification delivery currently unavailable
```

nếu đúng trạng thái.

---

# Target Task Missing

Không tạo task-linked reminder giả.

Có thể chuyển sang standalone nếu user intent cho phép.

---

# Event Missing

Không tạo relative event reminder nếu không resolve được event.

---

# Invalid Recurrence

Không tự sửa thành daily.

---

# Trigger In Past

Không tự chuyển sang ngày mai nếu user không yêu cầu.

Return:

```text
TRIGGER_IN_PAST
```

hoặc resolve nếu context rõ.

---

# Duplicate

Không tạo lại.

Return existing reminder.

---

# Provider Timeout

Không retry create blind.

Search theo:

```text
deduplicationKey
```

trước.

---

# Partial Bulk Failure

Báo:

```text
created
duplicates
failed
```

chính xác.

---

# Anti-Patterns

## 1. Reminder = Text + Date

Không bỏ qua:

```text
timezone
recurrence
source
stop condition
```

khi chúng có liên quan.

---

## 2. Duplicate Spam

Không tạo reminder trùng.

---

## 3. Fake Reminder

Không nói đã nhắc nếu chỉ tạo draft.

---

## 4. Reminder After Completion

Không tiếp tục nhắc task đã completed nếu reminder phụ thuộc task đó.

---

## 5. Reminder for Cancelled Event

Không nhắc meeting đã hủy.

---

## 6. Infinite Recurrence by Accident

Không tạo recurrence vô hạn nếu user nói:

```text
"trong tháng này"
```

---

## 7. Wrong Timezone

Không trigger 8AM UTC khi user muốn 8AM local.

---

## 8. LLM Date Arithmetic

Không dùng LLM tính:

```text
deadline - 1 day
now + 2 hours
next occurrence
```

---

## 9. Hard-Code 24 Hours for Daily

DST-aware recurrence cần timezone engine.

---

## 10. Auto Holiday Assumption

Không tự bỏ reminder vào ngày lễ nếu không có holiday policy.

---

## 11. Reminder Flood

Không tạo quá nhiều reminders cho cùng một task nếu user không yêu cầu.

---

## 12. Silent Change

Không tự đổi:

```text
20:00 → 19:00
```

vì nghĩ giờ đó tốt hơn.

Planner có thể recommend.

Reminder phải tôn trọng requested time.

---

## 13. Reminder = Calendar

Không biến mọi reminder thành calendar event.

---

## 14. Calendar = Reminder

Không mặc định event có nghĩa phải notification.

---

## 15. Triggered = Delivered

Không nhầm hai trạng thái.

---

## 16. Blind Retry

Không gửi notification duplicate khi retry.

---

## 17. Ignore Current State

Không trigger từ cached task status nếu source có thể đọc trạng thái mới.

---

# Performance

## Deterministic Time Engine

Dùng code cho:

```text
timezone conversion
next occurrence
relative offset
deadline offset
recurrence
DST
trigger comparison
```

---

# LLM Responsibilities

LLM dùng cho:

```text
intent understanding
purpose extraction
semantic reminder matching
ambiguity handling
natural-language response
```

---

# Context Minimization

Chỉ lấy:

```text
relevant task
relevant event
relevant reminder
timezone
related memory
```

Không load toàn bộ task/calendar.

---

# Scheduler Index

Nên index:

```text
nextTriggerAt
status
userId
```

để scheduler lấy nhanh reminder đến hạn.

---

# Do Not Scan Entire Database

Không:

```text
every minute
→ scan all reminders
```

Nên dùng:

```text
nextTriggerAt index
priority queue
scheduler jobs
```

---

# Observability

Log:

```text
requestId
userId
reminderId
intent
reminderType
triggerType
nextTriggerAt
recurrence
sourceType
duplicateStatus
schedulerStatus
triggerStatus
notificationStatus
verificationStatus
errorCode
```

Không log:

```text
password
access token
API key
sensitive reminder content unnecessarily
```

---

# Testing

Phải test ít nhất:

## One-time reminder

```text
"Nhắc tôi 20:00 hôm nay."
```

---

## Relative reminder

```text
"Nhắc tôi sau 2 tiếng."
```

---

## Daily recurrence

```text
"Mỗi ngày 20:00."
```

---

## Weekdays

```text
"Nhắc chấm công thứ Hai–thứ Sáu."
```

---

## Weekly recurrence

```text
"Mỗi thứ Hai."
```

---

## Monthly reminder

```text
"Ngày 5 mỗi tháng."
```

---

## Birthday yearly

```text
"Nhắc sinh nhật mỗi năm."
```

---

## Deadline offset

```text
1 day before deadline
```

---

## Multi-offset deadline

```text
3 days + 1 day before
```

---

## Calendar event reminder

Meeting moves.

Reminder phải sync.

---

## Cancelled event

Reminder không trigger.

---

## Task completion

Deadline reminder phải stop/skip.

---

## Conditional reminder

Task chưa complete → trigger.

Task complete → skip.

---

## Snooze

Không tạo duplicate.

---

## Pause

Không trigger.

---

## Resume

Next trigger tính đúng.

---

## Duplicate reminder

Không create.

---

## Trigger in past

Không âm thầm đổi thời gian.

---

## Timezone

Trigger đúng local time.

---

## DST

Daily reminder vẫn đúng local hour.

---

## Bulk reminder

Partial result đúng.

---

## Provider timeout

Deduplicate trước retry.

---

## Notification failure

Reminder trigger state không nhầm notification state.

---

## Verification failure

Không báo creation success.

---

## Current Request Overrides Memory

User time explicit override default preference.

---

# Acceptance Criteria

Reminder Skill hoàn chỉnh khi có thể:

1. Hiểu reminder intent từ natural language.
2. Tạo one-time reminder.
3. Tạo recurring reminder.
4. Tạo deadline reminder.
5. Tạo birthday reminder.
6. Tạo attendance reminder.
7. Tạo follow-up reminder.
8. Tạo task reminder.
9. Tạo calendar event reminder.
10. Hỗ trợ relative time.
11. Hỗ trợ absolute time.
12. Hỗ trợ timezone.
13. Hỗ trợ daily recurrence.
14. Hỗ trợ weekly recurrence.
15. Hỗ trợ monthly recurrence.
16. Hỗ trợ yearly recurrence.
17. Hỗ trợ custom recurrence.
18. Hỗ trợ stop condition.
19. Detect duplicate.
20. Không tạo duplicate.
21. Update reminder.
22. Cancel reminder.
23. Pause reminder.
24. Resume reminder.
25. Snooze reminder.
26. Resolve target reminder.
27. Detect ambiguous target.
28. Link Task Manager.
29. Link Calendar Assistant.
30. Link Planner.
31. Link Document Analyst.
32. Link Office Admin.
33. Link Memory.
34. Tự stop/skip khi task complete.
35. Tự sync khi calendar event đổi.
36. Không nhắc event cancelled.
37. Hỗ trợ conditional reminder.
38. Recheck relevance trước trigger.
39. Tách Reminder và Notification.
40. Track trigger status.
41. Track notification status.
42. Không nhầm triggered với delivered.
43. Hỗ trợ missed reminder policy.
44. Hỗ trợ grace period.
45. Hỗ trợ idempotent trigger.
46. Hỗ trợ bulk reminder.
47. Có confirmation policy.
48. Verify write action.
49. Không fake reminder creation.
50. Không fake notification delivery.
51. Không dùng LLM cho time arithmetic.
52. Không spam reminder.
53. Không silently change requested time.
54. Hỗ trợ partial failure.
55. Có observability.

---

# Final Rule

Reminder Skill không chỉ phải làm:

```text
"Nhắc tôi lúc 8 giờ."
```

Nó phải vận hành:

```text
User Request
      ↓
Understand Purpose
      ↓
Resolve Time / Timezone
      ↓
Resolve Trigger
      ↓
Resolve Recurrence
      ↓
Resolve Source / Context
      ↓
Check Existing Reminder
      ↓
Duplicate Detection
      ↓
Build Structured Draft
      ↓
Safety / Confirmation
      ↓
Schedule Reminder
      ↓
Verify
      ↓
Wait for Trigger
      ↓
Re-check Current Context
      ↓
Evaluate Condition
      ↓
Delegate Notification
      ↓
Track Delivery
      ↓
Calculate Next Trigger
      ↓
Stop When No Longer Relevant
```

Và luôn tuân thủ:

```text
REMINDER
≠
CALENDAR EVENT
```

```text
REMINDER
≠
NOTIFICATION
```

```text
TRIGGERED
≠
DELIVERED
```

```text
TASK COMPLETED
→ STOP IRRELEVANT REMINDER
```

```text
EVENT CANCELLED
→ STOP EVENT REMINDER
```

```text
EXACT DUPLICATE
→ DO NOT CREATE AGAIN
```

```text
DRAFT
≠
SCHEDULED
```

```text
EXECUTED
≠
VERIFIED
```

```text
NO VALID TRIGGER
→ NO REMINDER CREATION
```

Mục tiêu cuối cùng:

**Reminder Skill phải giúp TamCam AI không chỉ “báo đúng giờ”, mà trở thành một hệ thống nhắc việc có ngữ cảnh: hiểu người dùng đang cần được nhắc điều gì, liên kết reminder với task/calendar/deadline, tự xử lý recurrence, chống trùng, tự ngừng khi việc đã hoàn thành và đảm bảo thông báo chỉ được kích hoạt khi reminder vẫn còn thực sự cần thiết.**