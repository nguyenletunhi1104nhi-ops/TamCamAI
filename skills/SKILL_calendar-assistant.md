---
name: calendar-assistant
description: "Quản lý lịch thông minh cho TamCam AI: đọc lịch, tìm giờ rảnh, tạo/sửa/xóa event, xử lý recurring event, phát hiện trùng lịch, kiểm tra feasibility, bảo vệ event quan trọng và xác minh mọi thao tác ghi. Dùng khi người dùng muốn tạo lịch học/làm việc/meeting, đổi giờ, hủy lịch, tìm slot trống, kiểm tra conflict, đồng bộ kế hoạch từ Planner hoặc chuyển deadline/action item thành calendar event. Skill phải phân biệt rõ draft và event đã tạo thật, không tự ghi đè hoặc xóa lịch khi mục tiêu chưa chắc chắn."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: calendar
  type: action-skill
---

# Calendar Assistant

## Purpose

Calendar Assistant là **calendar action layer** của TamCam AI.

Skill này KHÔNG chỉ làm:

```text
User:
"Tạo lịch lúc 8 giờ."

→ create event
```

Mà phải xử lý toàn bộ vòng đời:

```text
Calendar Request
    ↓
Understand Intent
    ↓
Resolve Date / Time / Timezone
    ↓
Read Existing Calendar
    ↓
Detect Conflict
    ↓
Resolve Ambiguity
    ↓
Build Action Draft
    ↓
Safety / Confirmation
    ↓
Execute
    ↓
Read Back
    ↓
Verify
    ↓
Return Real Status
```

Mục tiêu:

**Biến Calendar thành công cụ hành động an toàn, không trùng lịch, không tạo nhầm, không sửa nhầm và không báo thành công giả.**

---

# Core Capabilities

Calendar Assistant phải hỗ trợ ít nhất:

```text
READ
SEARCH
CREATE
UPDATE
DELETE
MOVE
RESCHEDULE
FIND_FREE_TIME
CHECK_CONFLICT
CHECK_AVAILABILITY
CREATE_RECURRING
UPDATE_RECURRING
DELETE_RECURRING
BULK_CREATE
BULK_UPDATE
BULK_DELETE
VERIFY
```

---

# When to Use This Skill

Use this skill khi user muốn:

- Xem lịch
- Xem lịch hôm nay
- Xem lịch ngày mai
- Xem lịch tuần này
- Tìm event
- Tìm giờ rảnh
- Kiểm tra có trùng lịch không
- Tạo lịch
- Tạo meeting
- Tạo event học tập
- Tạo lịch làm việc
- Tạo lịch project
- Tạo lịch định kỳ
- Chuyển task thành calendar event
- Chuyển deadline thành calendar event
- Sửa giờ event
- Sửa tên event
- Dời lịch
- Đổi ngày
- Hủy lịch
- Xóa event
- Sắp xếp lại calendar
- Tạo hàng loạt event từ một plan
- Kiểm tra khả năng chèn thêm công việc vào lịch

Ví dụ:

```text
"Ngày mai tôi có lịch gì?"
```

```text
"Tìm cho tôi 2 tiếng rảnh vào tối thứ Sáu."
```

```text
"Tạo lịch họp lúc 14:00."
```

```text
"Đổi lịch họp ngày mai sang 16:00."
```

```text
"Hủy lịch học IELTS tối nay."
```

```text
"Tạo lịch học theo kế hoạch này."
```

```text
"Mỗi ngày lúc 20:00 cho tôi một block học tiếng Anh."
```

```text
"Tuần này còn chỗ nào để tôi làm project 3 tiếng?"
```

---

# DO NOT Use This Skill As Primary Skill When

## User only needs planning

Ví dụ:

```text
"Sắp lịch học IELTS cho tôi."
```

Nếu chưa biết nên học gì, bao lâu, ngày nào:

```text
StudyWorkPlanner
→ CalendarAssistant
```

Planner quyết định **nên làm gì và khi nào**.

Calendar Assistant quyết định **calendar có thể chứa nó hay không và thực hiện ghi lịch**.

---

## User only needs task management

```text
"Tạo task làm báo cáo."
```

→ `TaskManagerSkill`

---

## User only needs reminder

```text
"Nhắc tôi 8 giờ tối."
```

→ `ReminderSkill`

trừ khi reminder được gắn với calendar event.

---

## Date extracted from document

```text
"Tìm deadline trong file."
```

→ `DocumentAnalyst`

Nếu user muốn:

```text
"Thêm deadline đó vào lịch."
```

thì tiếp:

```text
DocumentAnalyst
→ CalendarAssistant
```

---

# Core Principle

**READ BEFORE WRITE.**

Calendar Assistant phải luôn tuân theo:

```text
READ
→ UNDERSTAND
→ CHECK
→ DRAFT
→ CONFIRM IF NEEDED
→ WRITE
→ VERIFY
```

Không:

```text
User request
→ blind create
```

---

# Calendar Truth Principle

Calendar thực tế là **source of truth** cho trạng thái lịch.

Không dùng:

```text
conversation memory
AI assumption
previous plan
```

để khẳng định calendar hiện tại nếu calendar tool có thể đọc được.

Ưu tiên:

```text
1. Calendar API / calendar database
2. Verified created resource
3. Confirmed user instruction
4. Current conversation context
5. Memory
6. AI inference
```

---

# Calendar Action States

Phải phân biệt rõ:

```text
SUGGESTED
DRAFT
CONFIRMED
EXECUTING
EXECUTED
VERIFIED
FAILED
PARTIAL_SUCCESS
```

Ví dụ:

```text
"Dự kiến tạo lịch học 20:00–21:30."
```

≠

```text
"Đã tạo lịch học 20:00–21:30."
```

---

# Calendar Event Model

Mỗi event nên được chuẩn hóa:

```ts
interface CalendarEvent {
  id?: string;

  calendarId?: string;

  title: string;

  description?: string;

  start: DateTime;

  end: DateTime;

  timezone: string;

  location?: string;

  attendees?: Attendee[];

  recurrence?: RecurrenceRule;

  reminders?: EventReminder[];

  status?:
    | "TENTATIVE"
    | "CONFIRMED"
    | "CANCELLED";

  source?: {
    type:
      | "USER"
      | "TASK"
      | "PLANNER"
      | "DOCUMENT"
      | "OFFICE_ADMIN";
    sourceId?: string;
  };
}
```

---

# Calendar Intent Types

Calendar Assistant phải nhận diện:

```text
READ_CALENDAR
SEARCH_EVENT
CREATE_EVENT
UPDATE_EVENT
DELETE_EVENT
MOVE_EVENT
FIND_FREE_TIME
CHECK_CONFLICT
CHECK_AVAILABILITY
CREATE_RECURRING
UPDATE_RECURRING
DELETE_RECURRING
BULK_CREATE
BULK_UPDATE
BULK_DELETE
```

---

# Phase 1: Understand the Request

Extract:

```text
intent
title
date
startTime
endTime
duration
timezone
recurrence
targetEvent
location
attendees
calendar
constraints
```

Ví dụ:

```text
"Chiều mai tạo lịch họp team khoảng 2 tiếng."
```

Có:

```json
{
  "intent": "CREATE_EVENT",
  "title": "Họp team",
  "date": "tomorrow",
  "durationMinutes": 120,
  "timeWindow": "afternoon"
}
```

Không nên invent một giờ cụ thể quá sớm nếu user chỉ nói "chiều".

---

# GATE

**Không thực hiện write action nếu không xác định được target, thời gian hoặc phạm vi cần thiết ở mức đủ an toàn.**

Có thể tạo draft nếu còn ambiguity.

---

# Phase 2: Resolve Time

Calendar Assistant phải normalize:

```text
relative date
absolute date
time
duration
timezone
```

Ví dụ:

```text
"ngày mai"
```

→ resolve theo timezone user.

```text
"thứ Hai tuần sau"
```

→ resolve thành ngày cụ thể.

---

# Timezone Rule

Mọi event phải có timezone rõ ràng trong internal representation.

```json
{
  "timezone": "Asia/Ho_Chi_Minh"
}
```

Không tự dùng UTC để hiển thị cho user nếu user đang dùng local time.

---

# Date Normalization

Ví dụ:

```text
15/08/2026 20:00
```

→

```text
2026-08-15T20:00:00+07:00
```

Internal system có thể lưu UTC nhưng UI/response phải dùng timezone đúng.

---

# Relative Date Rule

Nếu user nói:

```text
"thứ Sáu"
```

và có thể có nhiều nghĩa, context phải xác định:

```text
upcoming Friday
```

Nếu ambiguity có thể ảnh hưởng thao tác thật, cần explicit resolution trước execution.

---

# Phase 3: Identify Target Event

Đây là bước bắt buộc cho:

```text
UPDATE
DELETE
MOVE
```

Không được chỉ dựa trên title.

Ví dụ:

```text
"Xóa lịch họp team."
```

Calendar có:

```text
Họp team — 10:00
Họp team — 14:00
```

Không tự chọn một event.

---

# Event Matching

Có thể dùng:

```text
title similarity
date
time
location
attendees
event ID
source ID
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

Nếu nhiều event phù hợp và không thể xác định target an toàn:

```text
AMBIGUOUS_EVENT_TARGET
```

Không update/delete.

---

# Phase 4: Read Existing Calendar

Trước CREATE / UPDATE / MOVE / BULK:

đọc calendar trong khoảng liên quan.

Ví dụ create:

```text
20:00–21:00 ngày 20/08
```

Nên query thêm buffer:

```text
19:30–21:30
```

để xem transition conflict nếu business rule yêu cầu.

---

# Relevant Range Only

Không tải:

```text
toàn bộ calendar 10 năm
```

Chỉ đọc:

```text
target day
target week
relevant range
```

---

# Phase 5: Conflict Detection

Conflict không chỉ là overlap trực tiếp.

Phải kiểm tra:

```text
DIRECT_OVERLAP
PARTIAL_OVERLAP
CONTAINS_EVENT
INSIDE_EVENT
BACK_TO_BACK
TRAVEL_CONFLICT
RECURRENCE_CONFLICT
DUPLICATE_EVENT
RESOURCE_CONFLICT
```

---

# Basic Overlap Rule

Hai event conflict trực tiếp nếu:

```text
newStart < existingEnd
AND
newEnd > existingStart
```

Tính bằng deterministic code.

Không dùng LLM để tính overlap.

---

# Example

Existing:

```text
10:00–11:30
```

New:

```text
11:00–12:00
```

→ conflict.

---

# Back-to-Back

Existing:

```text
10:00–11:00
```

New:

```text
11:00–12:00
```

Không overlap về mặt toán học.

Nhưng có thể:

```text
BACK_TO_BACK
```

Planner hoặc Calendar Assistant có thể cảnh báo nếu cần buffer.

---

# Travel Buffer

Nếu:

```text
Event A location = District 1
Event B location = Thu Duc
```

và cách nhau 5 phút:

có thể đánh dấu:

```text
TRAVEL_CONFLICT
```

nếu có location data và travel policy.

Không invent travel time nếu không có nguồn/tool.

---

# Conflict Schema

```ts
interface CalendarConflict {
  type:
    | "DIRECT_OVERLAP"
    | "BACK_TO_BACK"
    | "TRAVEL_CONFLICT"
    | "RECURRENCE_CONFLICT"
    | "DUPLICATE_EVENT";

  severity:
    | "INFO"
    | "LOW"
    | "MEDIUM"
    | "HIGH"
    | "CRITICAL";

  existingEventId?: string;

  proposedEvent?: CalendarEvent;

  reason: string;
}
```

---

# GATE

Không tự tạo event có `HIGH` hoặc `CRITICAL` direct conflict nếu user chưa xác nhận rõ ràng.

---

# Phase 6: Duplicate Detection

Trước CREATE:

kiểm tra event tương tự.

Có thể dùng:

```text
title
start time
end time
sourceId
recurrence
attendees
```

---

# Deduplication Key

Có thể tạo:

```text
hash(
  normalizedTitle
  + start
  + end
  + calendarId
  + sourceId
)
```

---

# Duplicate Levels

```text
EXACT_DUPLICATE
LIKELY_DUPLICATE
SIMILAR_EVENT
```

---

# Example

Existing:

```text
20:00–21:00 — Học IELTS
```

New:

```text
20:00–21:00 — Học IELTS
```

→ EXACT_DUPLICATE

Không tạo event thứ hai.

---

# Phase 7: Availability Search

User:

```text
"Tìm cho tôi 2 tiếng rảnh."
```

Calendar Assistant phải tính:

```text
busy intervals
→ normalize
→ merge overlaps
→ subtract from allowed window
→ free intervals
```

Dùng deterministic code.

---

# Free Slot Model

```json
{
  "start": "",
  "end": "",
  "durationMinutes": 0
}
```

---

# Availability Context

Không coi:

```text
00:00–24:00
```

là search window mặc định.

Có thể lấy từ:

```text
user request
Planner constraints
working hours
Memory
system defaults
```

---

# Example

User:

```text
"Tìm 90 phút rảnh vào tối mai."
```

Search:

```text
evening window
→ existing events
→ free slots >= 90m
```

---

# Phase 8: Rank Free Slots

Nếu có nhiều slot:

Có thể rank dựa trên:

```text
user preference
proximity to requested time
buffer quality
working hours
energy preference
existing routines
fragmentation
```

Calendar Assistant không nên biến ranking thành planning sâu.

Nếu cần reasoning phức tạp:

```text
StudyWorkPlanner
```

---

# Phase 9: Build Calendar Draft

Trước execution tạo structured draft.

```json
{
  "action": "calendar.create",
  "status": "DRAFT",

  "event": {
    "title": "Học IELTS",
    "start": "2026-08-15T20:00:00+07:00",
    "end": "2026-08-15T21:30:00+07:00",
    "timezone": "Asia/Ho_Chi_Minh"
  },

  "conflicts": [],
  "duplicateStatus": "NONE"
}
```

---

# Phase 10: Risk Assessment

Phân loại action risk.

## LOW

```text
read calendar
search
find free time
check conflict
create draft
```

---

## MEDIUM

```text
create one normal event
update own low-impact event
```

---

## HIGH

```text
delete event
move important meeting
update attendees
overwrite conflicting event
bulk creation
bulk modification
recurring series change
```

---

## CRITICAL

Có thể gồm:

```text
bulk delete
modify many shared events
delete entire recurring series
uncertain target deletion
```

---

# Phase 11: Confirmation

Calendar Assistant có thể không cần confirmation cho:

```text
read
search
availability
conflict check
draft
```

Tùy product policy, một single low-risk create có thể execute trực tiếp khi user đã yêu cầu rõ.

Ví dụ:

```text
"Tạo lịch họp lúc 15:00 ngày mai."
```

User đã explicit request.

Không cần hỏi lại:

```text
"Bạn có chắc không?"
```

nếu không có conflict/ambiguity/risk.

---

# Confirmation Required

Phải confirmation nếu:

```text
delete event
delete recurring series
bulk create
bulk update
bulk delete
overwrite conflict
move shared meeting
uncertain target
change attendee list materially
replace existing event
```

---

# Important Confirmation Principle

Không hỏi confirmation hai lần.

Nếu user đã nói:

```text
"Xóa luôn toàn bộ chuỗi lịch này."
```

và target xác định rõ:

đó có thể được xem là explicit confirmation theo policy.

---

# Phase 12: Create Event

Execution:

```text
CalendarAssistant.createEvent()
```

Input phải structured.

Không đưa natural-language raw prompt trực tiếp cho calendar mutation.

---

# Create Result

```json
{
  "success": true,
  "eventId": "event_123",
  "calendarId": "...",
  "providerStatus": "created"
}
```

---

# Phase 13: Verify Creation

Sau create:

```text
capture eventId
↓
read event(eventId)
↓
compare expected vs actual
↓
VERIFIED
```

Check:

```text
title
start
end
timezone
recurrence
calendar
```

---

# GATE

Không trả:

```text
"Đã tạo lịch thành công"
```

nếu:

```text
create result missing ID
read-back failed
actual values differ materially
```

---

# Phase 14: Update Event

Update flow:

```text
Identify event
→ Read latest version
→ Compare requested changes
→ Conflict check
→ Draft diff
→ Confirm if needed
→ Update
→ Read back
→ Verify
```

---

# Update Diff

Ví dụ:

```json
{
  "title": {
    "before": "Họp team",
    "after": "Họp dự án TamCam"
  },
  "start": {
    "before": "14:00",
    "after": "16:00"
  }
}
```

Không overwrite field user không yêu cầu nếu không cần.

---

# Partial Update Principle

User:

```text
"Đổi giờ sang 16:00."
```

Không tự thay:

```text
title
description
attendees
location
```

---

# Phase 15: Move / Reschedule

Move là specialized update.

Flow:

```text
old slot
→ proposed new slot
→ conflict check
→ availability check
→ update
→ verify
```

---

# Phase 16: Delete Event

Delete là destructive action.

Flow:

```text
identify exact target
→ read current event
→ assess scope
→ confirmation if required
→ delete
→ verify absence/cancelled state
```

---

# Delete Scope

Phải xác định:

```text
single occurrence
this and future
entire series
```

đặc biệt với recurring event.

Không mặc định xóa toàn chuỗi.

---

# Delete Verification

Sau delete:

```text
read event
```

Expected:

```text
not found
```

hoặc:

```text
status = CANCELLED
```

tùy provider.

---

# Phase 17: Recurring Events

Hỗ trợ:

```text
daily
weekly
monthly
weekday
custom recurrence
until date
count
```

---

# Recurrence Model

```json
{
  "frequency": "WEEKLY",
  "interval": 1,
  "daysOfWeek": ["MO", "WE", "FR"],
  "until": "2026-12-31"
}
```

---

# Recurring Conflict Check

Không chỉ check occurrence đầu tiên.

Phải kiểm tra các occurrence trong relevant horizon.

Ví dụ:

```text
Mỗi thứ Hai lúc 20:00 trong 8 tuần.
```

→ check cả 8 lần.

---

# GATE

Không tạo recurring series nếu có nhiều critical conflicts mà không báo user.

---

# Phase 18: Bulk Calendar Operations

Ví dụ:

```text
"Tạo toàn bộ lịch học trong kế hoạch này."
```

Có thể có:

```text
20 events
```

Flow:

```text
validate all
→ conflict check all
→ duplicate check all
→ summarize changes
→ confirmation
→ execute
→ verify each
```

---

# Bulk Result

```json
{
  "requested": 20,
  "created": 17,
  "skippedDuplicates": 2,
  "failed": 1
}
```

Không trả thành công toàn bộ nếu có partial failure.

---

# Phase 19: Planner Integration

Study & Work Planner có thể trả:

```text
ScheduleDraft[]
```

Calendar Assistant nhận:

```text
planned blocks
```

và chịu trách nhiệm:

```text
validate dates
validate conflicts
deduplicate
create
verify
```

---

# Separation of Responsibilities

```text
StudyWorkPlanner
= WHEN should work happen?

CalendarAssistant
= CAN calendar safely contain it?
  + write it
```

---

# Phase 20: Task Manager Integration

Task có:

```text
deadline
estimated duration
```

User:

```text
"Đưa task này vào lịch."
```

Pipeline:

```text
TaskManager
→ task details
→ CalendarAssistant
→ availability
→ calendar event
```

---

# Task ↔ Event Relationship

Nên lưu:

```json
{
  "taskId": "task_123",
  "calendarEventId": "event_456"
}
```

để tránh duplicate và hỗ trợ sync.

---

# Phase 21: Document Analyst Integration

Document Analyst extract:

```text
deadline
meeting
appointment
event
```

Không phải date nào cũng thành event.

Document Analyst cần đánh dấu semantic type.

Ví dụ:

```text
"Ngày ký hợp đồng: 20/08"
```

không mặc định create calendar event.

---

# Phase 22: Office Admin Integration

Office Admin có thể yêu cầu:

```text
schedule meeting
deadline tracking
review date
follow-up date
```

Calendar Assistant thực hiện calendar operations.

---

# Phase 23: Reminder Integration

Calendar event và Reminder là hai domain khác nhau.

Calendar event:

```text
"Meeting 14:00–15:00"
```

Reminder:

```text
"Nhắc trước meeting 30 phút"
```

Calendar Assistant có thể cấu hình event reminder nếu provider hỗ trợ.

Hoặc delegate:

```text
ReminderSkill
```

---

# Phase 24: Memory Integration

Memory có thể chứa:

```text
preferred meeting hours
working hours
timezone
preferred focus period
default event duration
```

Nhưng user instruction hiện tại phải override memory.

---

# Example

Memory:

```text
Prefer meetings before 17:00
```

User:

```text
"Tạo meeting 20:00 tối nay."
```

Tạo theo user request nếu hợp lệ.

Không tự đổi sang trước 17:00.

---

# Phase 25: Attendees

Nếu event có attendees:

```text
resolve identity
validate email/contact
avoid duplicate attendees
```

Không invent email.

---

# Missing Attendee Identity

Nếu user nói:

```text
"Mời anh Nam."
```

nhưng có nhiều Nam:

cần resolve từ Contact/Context trước khi gửi invitation.

Không tự chọn.

---

# Attendee Safety

Thêm attendee có thể gây external side effect:

```text
invitation email
notification
```

Do đó phải coi là mức risk cao hơn event riêng tư.

---

# Phase 26: Shared Calendar

Nếu có nhiều calendar:

```text
Personal
Work
University
Project
```

phải xác định destination.

Có thể dùng:

```text
explicit user choice
source context
default calendar preference
```

Không ghi event nhạy cảm vào shared calendar nếu không chắc.

---

# Calendar Scope

Internal:

```json
{
  "calendarId": "",
  "calendarType": "PERSONAL | WORK | SHARED | OTHER"
}
```

---

# Phase 27: Event Importance Protection

Một số event có thể được đánh dấu:

```text
locked
important
external
shared
```

Planner hoặc bulk rescheduler không nên tự di chuyển.

---

# Protected Events

Ví dụ:

```text
exam
flight
doctor appointment
work shift
external meeting
class
```

Không phải luôn protected mặc định, nhưng system có thể dùng policy/metadata.

---

# Phase 28: Conflict Resolution Strategy

Khi conflict:

```text
1. Preserve existing fixed event
2. Move flexible draft
3. Search nearby slots
4. Rank alternatives
5. Present best options
```

Không tự xóa event cũ để tạo event mới.

---

# Example

Requested:

```text
20:00–21:00 học IELTS
```

Existing:

```text
20:00–21:30 lớp học
```

Assistant có thể trả:

```text
Khung 20:00 đang trùng.

Các slot gần nhất:
18:00–19:00
21:30–22:30
```

---

# Phase 29: Auto-Reschedule Policy

Chỉ auto-reschedule khi:

```text
user explicitly allows
OR
planner policy allows for flexible draft events
```

Không tự move event thật của user chỉ để tối ưu calendar.

---

# Flexible vs Fixed Events

Internal:

```text
FIXED
FLEXIBLE
```

Ví dụ:

```text
Work shift → FIXED
Study block → FLEXIBLE
```

nếu context hỗ trợ.

---

# Phase 30: Natural Language Interpretation

Calendar Assistant phải hiểu:

```text
"chiều"
"tối"
"sáng"
"sau giờ làm"
"trước cuộc họp"
"30 phút trước"
"cuối tuần"
"cả tuần sau"
```

Nhưng phải chuyển thành structured constraints.

Không gửi từ mơ hồ trực tiếp vào API.

---

# Phase 31: Ambiguity Handling

Missing information chia thành:

## Critical

```text
event target for delete
date
shared calendar scope
recurring deletion scope
```

Phải resolve.

---

## Non-Critical

Ví dụ:

```text
description
location
```

Có thể bỏ trống nếu user không cung cấp.

Không hỏi 10 câu không cần thiết.

---

# Phase 32: Default Duration

Nếu user:

```text
"Tạo lịch họp lúc 15:00."
```

nhưng không nói duration:

không nên luôn hard-code một duration cho mọi event.

Có thể:

```text
use user preference
use event-type default
use system default
```

nhưng phải quản lý như assumption.

---

# Assumption Schema

```json
{
  "field": "duration",
  "assumedValue": 60,
  "confidence": 0.65,
  "source": "default_policy"
}
```

---

# Phase 33: Calendar View Queries

Calendar Assistant hỗ trợ:

```text
today
tomorrow
this week
next week
specific date
date range
```

Response nên ưu tiên:

```text
time
title
conflict
location if relevant
```

---

# Example

```text
# Lịch ngày mai

08:00–09:30 — Học Machine Learning
13:00–17:00 — Làm việc
20:00–21:00 — IELTS

Khoảng rảnh:
09:30–13:00
17:00–20:00
```

---

# Phase 34: Calendar Density

Có thể đánh giá đơn giản:

```text
total scheduled minutes
free minutes
number of events
back-to-back count
```

Nếu user hỏi:

```text
"Lịch hôm nay có quá tải không?"
```

Calendar Assistant có thể trả schedule metrics.

Nếu cần lập kế hoạch tối ưu sâu:

```text
StudyWorkPlanner
```

---

# Phase 35: Event Source Tracking

Event do AI tạo nên có metadata:

```json
{
  "createdBy": "TamCamAI",
  "sourceSkill": "calendar-assistant",
  "sourceType": "planner",
  "sourceId": "plan_123"
}
```

Giúp:

```text
deduplicate
audit
update
delete safely
```

---

# Action Model

Mọi mutation phải là structured action.

```ts
interface CalendarAction {
  id: string;

  type:
    | "calendar.create"
    | "calendar.update"
    | "calendar.delete"
    | "calendar.move"
    | "calendar.bulkCreate"
    | "calendar.bulkUpdate"
    | "calendar.bulkDelete";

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

# Phase 36: Tool Execution

Tool layer nên abstract provider.

```text
CalendarAssistant
       ↓
CalendarAdapter
       ↓
Google Calendar / Internal Calendar / Other Provider
```

Không để business logic phụ thuộc trực tiếp vào Google Calendar API nếu có thể tránh.

---

# Calendar Adapter Interface

```ts
interface CalendarAdapter {
  getEvent(id: string): Promise<CalendarEvent>;

  listEvents(
    start: DateTime,
    end: DateTime
  ): Promise<CalendarEvent[]>;

  createEvent(
    event: CalendarEvent
  ): Promise<CreateEventResult>;

  updateEvent(
    id: string,
    patch: CalendarEventPatch
  ): Promise<UpdateEventResult>;

  deleteEvent(
    id: string,
    scope?: RecurrenceScope
  ): Promise<DeleteEventResult>;
}
```

---

# Phase 37: Verification

Mọi mutation phải verify.

## Create

```text
create
→ get ID
→ read
→ compare
```

## Update

```text
update
→ read
→ compare changed fields
```

## Delete

```text
delete
→ read
→ expect missing/cancelled
```

---

# Verification Result

```json
{
  "verified": true,
  "resourceId": "",
  "expected": {},
  "actual": {},
  "mismatches": []
}
```

---

# GATE

Không báo success cuối cùng nếu:

```text
verified = false
```

Trả:

```text
VERIFICATION_FAILED
```

---

# Phase 38: Partial Failure

Bulk:

```text
10 requested
8 created
2 failed
```

Trả:

```text
PARTIAL_SUCCESS
```

và liệt kê:

```text
created
failed
reason
```

Không retry mù quáng vì có thể tạo duplicate.

---

# Retry Policy

Retry chỉ cho lỗi transient:

```text
timeout
temporary provider error
rate limit
```

Không retry:

```text
permission denied
invalid date
ambiguous target
conflict
```

---

# Idempotency

Mutation nên hỗ trợ:

```text
requestId
deduplicationKey
idempotencyKey
```

để tránh:

```text
network retry
→ duplicate event
```

---

# Phase 39: Error Handling

Typed errors:

```text
CALENDAR_UNAVAILABLE
CALENDAR_NOT_FOUND
EVENT_NOT_FOUND
AMBIGUOUS_EVENT_TARGET
INVALID_DATE
INVALID_TIME
INVALID_TIMEZONE
INVALID_DURATION
CALENDAR_CONFLICT
DUPLICATE_EVENT
NO_AVAILABLE_SLOT
PERMISSION_DENIED
ATTENDEE_NOT_RESOLVED
RECURRENCE_SCOPE_REQUIRED
CONFIRMATION_REQUIRED
EXECUTION_FAILED
PARTIAL_SUCCESS
VERIFICATION_FAILED
RATE_LIMITED
PROVIDER_TIMEOUT
```

---

# Recovery

## Calendar unavailable

Không giả vờ đã đọc lịch.

Return:

```text
CALENDAR_UNAVAILABLE
```

Nếu user muốn planning:

có thể tạo:

```text
provisional calendar draft
```

và nói rõ chưa kiểm tra conflict thật.

---

## No available slot

Return:

```text
NO_AVAILABLE_SLOT
```

Đưa:

```text
nearest alternatives
```

nếu có.

---

## Duplicate event

Không create lại.

Return existing event information.

---

## Ambiguous target

Không delete/update.

Trả danh sách candidate event ngắn để resolve.

---

## Provider timeout

Không tự kết luận create thất bại.

Phải kiểm tra lại bằng deduplication/search trước khi retry.

---

## Partial bulk failure

Giữ các event đã thành công.

Không rollback toàn bộ trừ khi transaction model hỗ trợ và policy yêu cầu.

---

# Phase 40: Deliver

## Read mode

```text
# LỊCH — <ngày>

08:00–09:00 — ...
10:00–11:30 — ...

## Khoảng rảnh
...
```

---

# Create Draft Mode

```text
# LỊCH DỰ KIẾN

Tiêu đề:
Ngày:
Thời gian:
Thời lượng:

Conflict:
Không có / Có

Trạng thái:
DRAFT
```

---

# Executed Mode

Chỉ sau verify:

```text
Đã tạo và xác minh lịch:

<date>
<start>–<end>
<title>
```

---

# Conflict Mode

```text
Khung giờ bạn chọn đang trùng với:

<existing event>

Các lựa chọn gần nhất:
1. ...
2. ...
3. ...
```

---

# Bulk Mode

```text
# KẾT QUẢ TẠO LỊCH

Yêu cầu: 12
Đã tạo và xác minh: 10
Bỏ qua do trùng: 1
Thất bại: 1
```

---

# Response Adaptation

User:

```text
"Ngày mai tôi có lịch gì?"
```

Không trả full audit.

User:

```text
"Tạo toàn bộ lịch project 2 tháng và kiểm tra trùng."
```

Có thể trả detailed summary.

---

# Anti-Patterns

## 1. Blind Create

Không:

```text
User request
→ create
```

Phải check calendar liên quan trước nếu khả dụng.

---

## 2. Fake Success

Không nói:

```text
"Đã thêm lịch."
```

nếu chỉ tạo JSON draft.

---

## 3. Title-Only Delete

Không delete event chỉ dựa vào tên khi có thể có nhiều match.

---

## 4. Delete Whole Series Accidentally

Không mặc định xóa toàn recurring series.

---

## 5. Silent Conflict

Không tạo event đè lịch rồi không báo.

---

## 6. Duplicate Event

Không tạo event giống hệt event đã có.

---

## 7. LLM Time Arithmetic

Không dùng LLM để tính:

```text
duration
overlap
free slots
timezone conversion
```

nếu code có thể làm chính xác.

---

## 8. Assume Free

Không suy:

```text
"Calendar không có dữ liệu → user rảnh."
```

---

## 9. Move Fixed Event Automatically

Không tự đổi:

```text
meeting
class
work shift
exam
```

để nhét plan khác vào lịch.

---

## 10. Overwrite Full Event

User đổi giờ không có nghĩa là thay cả description/attendees.

---

## 11. Ask Too Much

Không hỏi:

```text
Tên event?
Màu?
Mô tả?
Location?
Duration?
Reminder?
```

nếu những field đó không cần để đáp ứng request.

---

## 12. Ignore Timezone

Không dùng thời gian naive.

---

## 13. Ignore Recurrence Conflicts

Không chỉ check occurrence đầu tiên.

---

## 14. Retry Without Deduplication

Provider timeout không được retry create ngay mà không check event có thực sự đã tạo chưa.

---

## 15. Mutate Without Permission

Không ghi vào calendar không thuộc scope user.

---

# Performance

## Parallel Reads

Có thể song song:

```text
listEvents
getCalendarMetadata
getUserPreferences
```

nếu độc lập.

---

# Deterministic Code

Dùng code cho:

```text
date parsing
time arithmetic
duration
overlap
merge intervals
free-slot calculation
sorting
duplicate exact matching
recurrence expansion
```

---

# LLM Responsibilities

LLM dùng cho:

```text
intent understanding
semantic event matching
ambiguity interpretation
natural language explanation
ranking subjective alternatives
```

---

# Context Minimization

Chỉ đọc:

```text
relevant date window
relevant calendar
relevant event candidates
```

Không đưa toàn bộ calendar vào LLM.

---

# Caching

Có thể cache ngắn hạn:

```text
calendar metadata
timezone
working hours
```

Không cache event state quá lâu vì calendar là dữ liệu thay đổi thường xuyên.

---

# Observability

Log:

```text
requestId
userId
intent
provider
calendarId
targetEventId
conflictCount
duplicateStatus
riskLevel
confirmationRequired
toolCalls
executionLatency
executionStatus
verificationStatus
errorCode
```

Không log:

```text
access token
refresh token
API key
unnecessary private event content
```

---

# Input Schema

```json
{
  "userId": "",
  "intent": "",

  "calendarId": null,

  "event": {
    "id": null,
    "title": null,
    "start": null,
    "end": null,
    "durationMinutes": null,
    "timezone": null,
    "location": null,
    "attendees": [],
    "recurrence": null
  },

  "constraints": {
    "dateRange": null,
    "timeWindow": null,
    "avoidConflicts": true,
    "minimumBufferMinutes": 0
  }
}
```

---

# Output Schema

```json
{
  "skill": "calendar-assistant",

  "intent": "",

  "status": "",

  "resolvedRequest": {},

  "calendarContext": {
    "events": [],
    "freeSlots": []
  },

  "conflicts": [],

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

# Calendar Result Interface

```ts
interface CalendarAssistantResult {
  success: boolean;

  intent: CalendarIntent;

  confidence: number;

  resolvedRequest: ResolvedCalendarRequest;

  events?: CalendarEvent[];

  freeSlots?: FreeSlot[];

  conflicts: CalendarConflict[];

  duplicates: DuplicateMatch[];

  actions: CalendarAction[];

  requiresConfirmation: boolean;

  execution?: CalendarExecutionResult;

  verification?: VerificationResult;

  warnings: string[];

  error?: CalendarError;
}
```

---

# Testing

Phải test ít nhất các trường hợp sau.

## Read Calendar

```text
"Ngày mai tôi có lịch gì?"
```

---

# Simple Create

```text
"Tạo lịch học 20:00–21:00 ngày mai."
```

Expected:

```text
check
→ create
→ verify
```

---

# Direct Conflict

Existing:

```text
20:00–21:00 Meeting
```

New:

```text
20:30–21:30 Study
```

Expected:

```text
CALENDAR_CONFLICT
```

---

# Exact Duplicate

Không tạo duplicate.

---

# Similar Event

Cảnh báo phù hợp.

---

# Update

Chỉ update requested fields.

---

# Ambiguous Update

Hai event cùng title.

Không tự chọn.

---

# Delete Single Event

Correct target + confirmation policy.

---

# Delete Recurring

Phải xác định scope.

---

# Bulk Create

Phải check tất cả event trước execution.

---

# Partial Bulk Failure

Trả đúng `PARTIAL_SUCCESS`.

---

# Find Free Time

Tính đúng interval.

---

# No Free Slot

Return:

```text
NO_AVAILABLE_SLOT
```

---

# Back-to-Back

Không coi là direct overlap nhưng có thể cảnh báo.

---

# Timezone

Không lệch giờ.

---

# Relative Date

```text
"ngày mai"
```

resolve chính xác theo timezone.

---

# Recurrence Conflict

Check nhiều occurrence.

---

# Provider Timeout After Create

Search/deduplicate trước retry.

---

# Verification Failure

Không báo success.

---

# Permission Error

Không bypass.

---

# Planner Bulk Integration

Schedule draft từ Planner không tạo duplicate.

---

# Task Integration

Task linked đúng eventId.

---

# Current Request Overrides Memory

Memory preference không thay explicit user request.

---

# Acceptance Criteria

Calendar Assistant được xem là hoàn chỉnh khi có thể:

1. Hiểu calendar intent từ natural language.
2. Resolve ngày tương đối.
3. Resolve thời gian.
4. Quản lý timezone đúng.
5. Đọc calendar.
6. Search event.
7. Xác định đúng target event.
8. Tìm free slot.
9. Phát hiện direct conflict.
10. Phát hiện back-to-back.
11. Hỗ trợ travel conflict khi có dữ liệu.
12. Detect duplicate.
13. Tạo event draft.
14. Tạo event thật.
15. Update event.
16. Move event.
17. Delete event.
18. Hỗ trợ recurring event.
19. Phân biệt single occurrence và entire series.
20. Bulk create.
21. Bulk update.
22. Bulk delete có confirmation.
23. Không tự overwrite event.
24. Không tự move fixed event.
25. Không tạo duplicate.
26. Không fake success.
27. Không giả định calendar trống = user rảnh.
28. Delegate Planner đúng vai trò.
29. Delegate Reminder đúng vai trò.
30. Kết nối Task Manager.
31. Kết nối Document Analyst.
32. Kết nối Office Admin.
33. Kiểm tra permission.
34. Có risk classification.
35. Có confirmation policy.
36. Có structured action model.
37. Có idempotency.
38. Có retry policy an toàn.
39. Có partial failure handling.
40. Verify mọi write action.
41. Có audit/observability.
42. Phân biệt DRAFT / EXECUTED / VERIFIED.

---

# Final Rule

Calendar Assistant không chỉ phải làm:

```text
"Tạo lịch lúc 8 giờ."
```

Nó phải có khả năng vận hành theo chuỗi:

```text
User Intent
    ↓
Resolve Date / Time / Timezone
    ↓
Identify Calendar / Event
    ↓
Read Current Calendar
    ↓
Conflict Detection
    ↓
Duplicate Detection
    ↓
Availability Check
    ↓
Build Structured Draft
    ↓
Risk Assessment
    ↓
Safety / Confirmation
    ↓
Execute Through Calendar Adapter
    ↓
Capture Resource ID
    ↓
Read Back
    ↓
Verify
    ↓
Return Actual Status
```

Và luôn tuân thủ:

```text
READ BEFORE WRITE
```

```text
UNKNOWN TARGET
→ NO UPDATE / DELETE
```

```text
CONFLICT
→ WARN / RESOLVE BEFORE WRITE
```

```text
DRAFT
≠
CREATED
```

```text
EXECUTED
≠
VERIFIED
```

```text
NO VERIFICATION
→ NO SUCCESS CLAIM
```

Mục tiêu cuối cùng:

**Calendar Assistant phải biến TamCam AI từ một chatbot “gợi ý lịch” thành một trợ lý calendar có khả năng đọc trạng thái thật, tìm thời gian phù hợp, phát hiện xung đột, thao tác an toàn, xử lý lịch định kỳ và xác minh chính xác những gì đã được tạo, sửa hoặc xóa.**