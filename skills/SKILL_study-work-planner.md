---
name: study-work-planner
description: "Lập, tối ưu và tái lập kế hoạch theo mục tiêu, deadline, mức ưu tiên, thời lượng ước tính, lịch bận và giờ rảnh của người dùng. Dùng cho học tập, công việc, dự án, deadline cá nhân, lịch ôn thi, lịch làm việc, kế hoạch hoàn thành task, routine và các mục tiêu nhiều bước. Skill có khả năng phân rã mục tiêu, tìm thời gian phù hợp, phát hiện quá tải/trùng lịch, tạo calendar/task draft và phối hợp với Calendar Assistant, Task Manager, Reminder, Memory và các skill liên quan."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: planning
  type: reasoning-skill
---

# Study & Work Planner

## Purpose

Study & Work Planner là skill lập kế hoạch tổng quát của TamCam AI.

Mặc dù tên có `Study`, skill này **KHÔNG chỉ dành cho học tập**.

Skill phải có khả năng xử lý:

- Học tập
- Ôn thi
- Công việc
- Deadline
- Dự án
- Assignment
- Công việc văn phòng
- Việc cá nhân
- Routine
- Lịch luyện tập
- Kế hoạch nhiều ngày / nhiều tuần
- Mục tiêu dài hạn
- Các nhiệm vụ cần chia thành nhiều bước

Ví dụ:

> "Tôi thi IELTS sau 3 tuần, sắp lịch ôn cho tôi."

> "Tôi có 5 task phải hoàn thành trước thứ Sáu, chia lịch làm giúp tôi."

> "Tuần này tôi vừa đi làm vừa làm bài tập nhóm, sắp lại lịch giúp tôi."

> "Tôi muốn hoàn thành project AI trước cuối tháng."

> "Tìm giúp tôi 2 tiếng tối nay để làm báo cáo."

> "Tôi đang quá nhiều deadline, ưu tiên lại cho tôi."

Skill phải chuyển từ:

```text
Goal
```

thành:

```text
Goal
→ Work breakdown
→ Priority
→ Time requirement
→ Available time
→ Schedule
→ Conflict validation
→ Action draft
→ Execution
→ Progress tracking
→ Replanning
```

---

# When to Use This Skill

Use this skill khi người dùng muốn:

- Lập lịch học
- Lập lịch làm việc
- Sắp xếp deadline
- Lên kế hoạch cho một mục tiêu
- Chia thời gian cho nhiều nhiệm vụ
- Tìm giờ phù hợp để hoàn thành công việc
- Phân chia công việc theo từng ngày
- Chia một mục tiêu lớn thành nhiều bước nhỏ
- Tối ưu lịch hiện tại
- Điều chỉnh lịch khi có việc mới
- Tìm thời gian rảnh
- Xử lý nhiều deadline cùng lúc
- Ưu tiên công việc
- Tạo kế hoạch theo tuần/tháng
- Xây dựng routine
- Lập kế hoạch ôn thi
- Lập kế hoạch project
- Tái lập kế hoạch khi tiến độ thay đổi

Các câu như:

```text
"Sắp lịch cho tôi."

"Tuần này tôi nên làm gì trước?"

"Tôi còn 4 ngày để hoàn thành project."

"Tôi muốn học IELTS nhưng vẫn phải đi làm."

"Tìm thời gian làm báo cáo."

"Chia project này thành từng ngày."

"Tôi đang có quá nhiều task."

"Xếp lại lịch giúp tôi."

"Mỗi ngày dành 1 tiếng học tiếng Anh."

"Ngày mai tôi có 3 việc quan trọng cần hoàn thành."
```

đều có thể kích hoạt skill này.

---

# DO NOT Use This Skill When

Không sử dụng Study & Work Planner làm skill chính nếu user chỉ muốn:

- Tạo một task đơn giản → dùng `TaskManagerSkill`
- Tạo một calendar event đã có giờ cụ thể → dùng `CalendarAssistantSkill`
- Tạo một reminder đơn giản → dùng `ReminderSkill`
- Hỏi nội dung trong tài liệu → dùng `RAGQASkill`
- Phân tích file → dùng `DocumentAnalystSkill`
- Phân tích Excel/CSV → dùng `DataAnalystSkill`

Ví dụ:

```text
"Nhắc tôi uống thuốc lúc 8 giờ."
```

Không cần Planner.

Nhưng:

```text
"Tôi có 5 loại thuốc với các khung giờ khác nhau, giúp tôi sắp lịch để không quên."
```

có thể cần Planner + Reminder.

Study & Work Planner phải biết **delegate**, không cố làm mọi thứ một mình.

---

# Core Principle

**ĐỪNG NHỒI TASK VÀO LỊCH — HÃY XÂY MỘT KẾ HOẠCH THỰC TẾ CÓ THỂ HOÀN THÀNH.**

Một lịch kín không đồng nghĩa với một kế hoạch tốt.

Planner phải ưu tiên:

```text
Khả thi
> đúng deadline
> đúng mức ưu tiên
> tránh conflict
> phù hợp sức người
> tối ưu hiệu suất
> đẹp về mặt trình bày
```

Không được tạo ra một lịch "hoàn hảo trên giấy" nhưng người dùng không thể thực hiện.

---

# Planning Domains

Skill phải hỗ trợ ít nhất 5 nhóm kế hoạch.

| Domain | Ví dụ |
|---|---|
| Study | IELTS, thi cuối kỳ, học code, assignment |
| Work | báo cáo, KPI, meeting preparation, công việc hằng ngày |
| Project | đồ án, project AI, software project, nghiên cứu |
| Personal | việc cá nhân, paperwork, mua sắm, chuẩn bị chuyến đi |
| Routine | từ vựng hằng ngày, exercise, review công việc |

Planner không được hard-code logic chỉ dành cho học tập.

---

# Planning Modes

Planner phải xác định planning mode trước khi tạo lịch.

## 1. Deadline Planning

Dùng khi có deadline rõ ràng.

```text
"Tôi phải nộp report ngày 20."
```

Planner tính ngược từ deadline.

---

## 2. Goal Planning

Dùng khi user có mục tiêu nhưng chưa có danh sách task.

```text
"Tôi muốn IELTS 6.5."
```

Planner phải phân rã mục tiêu trước.

---

## 3. Task Scheduling

User đã có danh sách task.

```text
"Tôi có 7 task này, sắp lịch giúp tôi."
```

Planner chỉ cần ưu tiên + phân bổ thời gian.

---

## 4. Free-Time Planning

User muốn tận dụng giờ rảnh.

```text
"Tối nay tôi rảnh lúc nào?"
```

Planner phối hợp Calendar Assistant để xác định slot.

---

## 5. Routine Planning

User muốn hoạt động lặp lại.

```text
"Mỗi ngày học 20 từ."
```

Planner xây routine phù hợp.

---

## 6. Recovery Planning

Dùng khi kế hoạch cũ bị trễ.

```text
"Tôi chưa làm được gì hôm qua, sắp lại lịch."
```

Không tạo lại toàn bộ nếu không cần.

Planner phải tái phân bổ phần chưa hoàn thành.

---

## 7. Multi-Goal Planning

User có nhiều mục tiêu cùng lúc.

Ví dụ:

```text
Đi làm
+ IELTS
+ assignment
+ project
```

Planner phải cân bằng tài nguyên thời gian giữa các mục tiêu.

---

# Planning Context Quick Reference

Trước khi lập kế hoạch, cố gắng lấy các dữ liệu sau.

| Context | Ý nghĩa |
|---|---|
| goal | Người dùng muốn đạt điều gì |
| deadline | Khi nào phải hoàn thành |
| tasks | Các việc đã biết |
| duration | Thời gian ước tính |
| priority | Độ quan trọng |
| calendar | Lịch bận hiện tại |
| availability | Khoảng thời gian có thể sử dụng |
| preferences | Thói quen hoặc sở thích |
| routines | Các hoạt động cố định |
| dependencies | Việc nào cần làm trước |
| energyPreference | Thời gian user tập trung tốt |
| progress | Phần đã hoàn thành |
| constraints | Hạn chế bắt buộc |
| flexibility | Task có thể di chuyển hay không |

Không phải yêu cầu nào cũng cần đủ tất cả dữ liệu.

---

# Context Priority

Khi có nhiều nguồn thông tin, ưu tiên:

```text
1. Yêu cầu hiện tại của user
2. Calendar/task thực tế
3. Constraint được user xác nhận
4. Memory ổn định
5. Lịch sử hội thoại gần đây
6. AI inference
```

Không được để memory cũ ghi đè lên yêu cầu mới.

---

# Phase 1: Understand the Goal

Xác định:

```text
primaryGoal
planningDomain
planningMode
deadline
expectedOutcome
hardConstraints
softPreferences
```

Ví dụ:

User:

```text
"Tôi cần hoàn thành project trước Chủ nhật nhưng thứ Hai đến thứ Sáu tôi đi làm."
```

Planner hiểu:

```json
{
  "domain": "project",
  "goal": "Hoàn thành project",
  "deadline": "Sunday",
  "hardConstraints": [
    "Monday-Friday working hours unavailable"
  ]
}
```

### Hard Constraint

Không được vi phạm.

Ví dụ:

- giờ làm
- giờ học cố định
- meeting
- deadline
- lịch đã lock

### Soft Preference

Có thể điều chỉnh.

Ví dụ:

- thích học buổi tối
- thích task khó vào buổi sáng
- muốn nghỉ Chủ nhật
- thích session 45 phút

**GATE: Không lập lịch nếu chưa xác định được goal hoặc đối tượng cần lập kế hoạch.**

Nếu thiếu thông tin nhỏ có thể suy luận an toàn → tiếp tục.

Nếu thiếu thông tin làm thay đổi toàn bộ kế hoạch → yêu cầu làm rõ hoặc tạo `draft assumption`.

---

# Phase 2: Gather Context

Planner phải lấy context liên quan, không lấy toàn bộ database.

Ưu tiên:

1. Calendar hiện tại
2. Task đang active
3. Deadline
4. Memory liên quan
5. Routine
6. Progress
7. Document context nếu goal đến từ tài liệu

Ví dụ:

```text
User:
"Xếp lịch làm report cho tôi tuần này."
```

Planner có thể cần:

```text
CalendarAssistant.getEvents(thisWeek)
TaskManager.getActiveTasks()
Memory.getRelevantPreferences()
```

Không lấy:

```text
toàn bộ lịch 3 năm
toàn bộ memory
toàn bộ document
```

**GATE: Không được giả định user rảnh nếu Calendar/context chưa cho thấy điều đó.**

Nếu không truy cập được Calendar:

```text
availabilityStatus = unknown
```

và phải nói rõ kế hoạch đang dựa trên giả định.

---

# Phase 3: Normalize Tasks

Nếu goal lớn hoặc mơ hồ, chia goal thành task/subtask.

Ví dụ:

```text
Hoàn thành báo cáo
```

có thể thành:

```text
1. Thu thập dữ liệu
2. Làm sạch dữ liệu
3. Phân tích
4. Viết report
5. Review
6. Submit
```

Mỗi task nên có:

```json
{
  "id": "",
  "title": "",
  "goalId": "",
  "priority": "",
  "estimatedDurationMinutes": 0,
  "deadline": "",
  "dependencies": [],
  "splittable": true,
  "preferredTime": "",
  "status": ""
}
```

Không chia task quá nhỏ nếu không cần thiết.

Không tạo:

```text
Mở laptop
Mở Word
Nhấn New
Viết tiêu đề
```

trừ khi user thực sự cần hướng dẫn cực chi tiết.

**GATE: Task phải đủ cụ thể để có thể ước tính thời gian và đưa vào lịch.**

---

# Phase 4: Estimate Effort

Planner ước tính:

```text
estimatedDuration
cognitiveLoad
difficulty
splittability
dependency
```

Mức cognitive load:

```text
LOW
MEDIUM
HIGH
```

Ví dụ:

```text
Viết báo cáo → HIGH
Check email → LOW
Ôn từ vựng → MEDIUM
Debug code → HIGH
```

Không trình bày estimate của AI như một sự thật tuyệt đối.

Nếu user đã cung cấp duration → ưu tiên duration của user.

---

# Phase 5: Prioritize

Ưu tiên dựa trên nhiều yếu tố.

Không chỉ dựa vào deadline.

Có thể đánh giá:

```text
PriorityScore =
Urgency
× Importance
× DependencyImpact
× DeadlineRisk
```

Nhưng không nhất thiết phải hiển thị công thức cho user.

Planner nên phân loại:

```text
P0 — Critical
P1 — High
P2 — Medium
P3 — Low
```

Hoặc:

```text
Must Do
Should Do
Could Do
```

Các task chặn task khác phải được ưu tiên phù hợp.

Ví dụ:

```text
Thu thập dữ liệu
   ↓
Phân tích
   ↓
Viết report
```

không được lên lịch "Viết report" trước dữ liệu.

**GATE: Dependency graph không được có thứ tự thực thi sai.**

---

# Phase 6: Calculate Availability

Tạo danh sách free slots từ:

```text
workingHours
calendarEvents
fixedRoutines
sleep
userAvailability
existingTasks
```

Ví dụ:

```json
[
  {
    "start": "2026-08-14T20:00",
    "end": "2026-08-14T22:00",
    "durationMinutes": 120
  }
]
```

Không coi toàn bộ khoảng trống Calendar là thời gian làm việc.

Ví dụ:

```text
00:00–06:00
```

không tự động được xem là free slot hợp lệ.

Planner phải cân nhắc:

- giờ ngủ
- giờ nghỉ
- giờ ăn
- commuting
- buffer
- transition time

khi context cho phép.

---

# Phase 7: Build Candidate Plan

Phân bổ task vào free slot.

Nguyên tắc:

### Hard deadlines first

Task có deadline sớm phải được bảo vệ thời gian.

### High-focus work vào focus slot

Không nên đặt 4 task cognitive load HIGH liên tục nếu có lựa chọn khác.

### Add buffers

Deadline quan trọng nên có buffer.

Ví dụ:

```text
Deadline thật: 23:59 Chủ nhật
Target completion: chiều Chủ nhật hoặc thứ Bảy
```

### Avoid fragmentation

Không chia task 2 giờ thành:

```text
10 phút
15 phút
20 phút
15 phút
...
```

nếu không cần.

### Respect minimum useful session

Mặc định hợp lý theo loại task, không hard-code một con số cho mọi user.

Ví dụ:

```text
Deep work → block dài
Vocabulary → block ngắn
Review → block trung bình
```

### Keep realistic workload

Không lấp đầy 100% thời gian trống.

Nên giữ buffer cho:

- công việc phát sinh
- di chuyển
- nghỉ
- task kéo dài hơn dự kiến

---

# Phase 8: Feasibility Check

Trước khi đưa kế hoạch cho user, đánh giá khả thi.

Kiểm tra:

```text
Total required hours
vs
Total available hours
```

Kiểm tra thêm:

- deadline conflict
- calendar conflict
- overlapping tasks
- dependency violation
- workload overload
- insufficient recovery
- impossible recurrence
- task duration > available block

Có thể tạo:

```text
feasibilityScore: 0–100
```

Tham khảo:

| Score | Ý nghĩa |
|---|---|
| 90–100 | Rất khả thi |
| 75–89 | Khả thi |
| 60–74 | Căng nhưng thực hiện được |
| 40–59 | Rủi ro cao |
| 0–39 | Không khả thi |

Feasibility Score chỉ là tín hiệu hỗ trợ, không phải chân lý.

### Khi không đủ thời gian

KHÔNG nhồi task vào lịch.

Phải trả:

```text
Required: 18 giờ
Available: 11 giờ
Deficit: 7 giờ
```

Sau đó đề xuất:

1. giảm scope
2. đổi deadline
3. giảm task thấp ưu tiên
4. tăng available time
5. delegate
6. chia thành phase

**GATE: Không được gọi kế hoạch là khả thi nếu required time vượt rõ ràng available time.**

---

# Phase 9: Conflict Detection

Trước khi tạo Calendar draft, kiểm tra:

```text
time overlap
existing event
duplicate task
duplicate reminder
travel buffer
recurrence conflict
```

Conflict result:

```json
{
  "hasConflict": true,
  "conflicts": [
    {
      "type": "calendar_overlap",
      "eventId": "...",
      "start": "...",
      "end": "..."
    }
  ]
}
```

Planner phải điều chỉnh candidate plan trước.

Không được tạo event trùng rồi mới báo user.

---

# Phase 10: Generate Plan

Output plan chuẩn:

```json
{
  "goal": "",
  "domain": "study | work | project | personal | routine",
  "planningMode": "",
  "deadline": "",
  "feasibilityScore": 0,
  "totalRequiredMinutes": 0,
  "totalAvailableMinutes": 0,

  "tasks": [],

  "schedule": [
    {
      "date": "",
      "startTime": "",
      "endTime": "",
      "taskId": "",
      "title": "",
      "priority": "",
      "status": "draft"
    }
  ],

  "conflicts": [],
  "warnings": [],
  "recommendations": []
}
```

Plan mặc định phải ở trạng thái:

```text
DRAFT
```

cho đến khi Calendar/Task action được thực thi thật.

---

# Phase 11: Present Before Execution

Phải phân biệt rõ:

### Suggested

AI chỉ đề xuất.

```text
Gợi ý
```

### Draft

AI đã tạo cấu trúc action nhưng chưa ghi hệ thống.

```text
Bản nháp
```

### Confirmed

User đã đồng ý.

```text
Đã xác nhận
```

### Executed

Tool đã thực hiện thành công.

```text
Đã tạo
```

### Verified

Tool đã đọc lại và xác minh.

```text
Đã tạo và xác minh
```

Không được dùng lẫn các trạng thái này.

---

# Phase 12: Execute Through Other Skills

Study & Work Planner là **reasoning/planning skill**.

Nó KHÔNG trực tiếp ghi dữ liệu vào database nếu đã có skill chuyên trách.

Ví dụ:

```text
Planner
    ↓
TaskManagerSkill
    ↓
Task Database
```

hoặc:

```text
Planner
    ↓
CalendarAssistantSkill
    ↓
Google Calendar
```

Planner có thể tạo:

```text
CalendarDraft
TaskDraft
ReminderDraft
```

sau đó delegate.

---

# Multi-Skill Orchestration

Một request có thể sử dụng nhiều skill.

Ví dụ:

```text
"Tuần sau tôi thi IELTS.
Tôi đi làm cả tuần.
Xếp lịch ôn và mỗi ngày nhắc tôi học từ vựng."
```

Execution plan:

```text
1. MemorySkill
   → get relevant preferences

2. CalendarAssistantSkill
   → get busy events

3. TaskManagerSkill
   → get active deadlines

4. StudyWorkPlannerSkill
   → build study plan

5. CalendarAssistantSkill
   → validate conflicts

6. ReminderSkill
   → build recurring vocabulary reminder

7. SafetyConfirmationLayer
   → validate bulk write

8. User confirmation

9. CalendarAssistantSkill
   → create events

10. ReminderSkill
    → create reminders

11. ResultVerifier
    → verify actions
```

Planner phải hỗ trợ dependency giữa các skill.

---

# Skill Delegation Rules

## Calendar Assistant

Delegate khi cần:

- đọc lịch
- tìm free time
- check conflict
- tạo event
- update event
- delete event

---

## Task Manager

Delegate khi cần:

- tạo task
- checklist
- priority
- status
- deadline tracking

---

## Reminder Skill

Delegate khi user muốn:

```text
"nhắc tôi"
"mỗi ngày"
"trước deadline"
"hằng tuần"
```

---

## Memory Skill

Retrieve memory khi có liên quan:

```text
preferred study time
working hours
routine
session preference
stable constraints
```

Không lấy memory không liên quan.

---

## Document Analyst

Ví dụ:

```text
"Lập kế hoạch làm các việc trong file này."
```

Pipeline:

```text
DocumentAnalyst
→ extract action items
→ Planner
→ TaskManager
→ Calendar
```

---

## RAG QA

Nếu planner cần hiểu sâu tài liệu:

```text
RAGQA
→ retrieve evidence
→ Planner
```

---

## Data Analyst

Ví dụ:

```text
"Dựa trên KPI này lên kế hoạch cải thiện tháng sau."
```

Pipeline:

```text
DataAnalyst
→ insights
→ Planner
→ TaskManager
```

---

# Action Model

Planner không được tạo mutation trực tiếp bằng natural-language output.

Mọi hành động phải thành structured action.

```json
{
  "id": "action_001",
  "type": "calendar.create",
  "sourceSkill": "study-work-planner",
  "risk": "medium",
  "requiresConfirmation": true,

  "payload": {
    "title": "",
    "start": "",
    "end": ""
  },

  "deduplicationKey": "",
  "status": "draft"
}
```

Các action type có thể gồm:

```text
task.create
task.update

calendar.create
calendar.update

reminder.create
reminder.update

plan.recalculate
```

---

# Confirmation Rules

Planner có thể tự:

- đọc dữ liệu
- phân tích
- tính thời gian
- tạo recommendation
- tạo plan draft
- tạo calendar draft
- tạo task draft

Confirmation nên được yêu cầu khi:

- tạo hàng loạt event
- sửa nhiều event
- di chuyển lịch hiện tại
- thay đổi event quan trọng
- ghi đè plan
- thay đổi deadline
- update dữ liệu external system

Delete phải đi qua SafetyConfirmationLayer.

---

# Verification

Sau mọi write action:

```text
Execute
→ capture ID
→ read back
→ compare
→ verify
→ respond
```

Ví dụ:

```text
CalendarAssistant.createEvent()
        ↓
eventId = abc123
        ↓
CalendarAssistant.getEvent(abc123)
        ↓
Expected == Actual
        ↓
VERIFIED
```

Planner chỉ được báo:

```text
"Đã tạo lịch"
```

sau khi execution thực sự thành công.

Nếu verification thất bại:

```text
VERIFICATION_FAILED
```

Không nói với user rằng thao tác đã hoàn tất.

---

# Replanning

Kế hoạch không phải dữ liệu bất biến.

Planner phải hỗ trợ:

```text
planned
→ started
→ partially_completed
→ completed
→ delayed
→ skipped
→ rescheduled
```

Ví dụ:

User:

```text
"Hôm qua tôi không học được."
```

Planner không cần xây toàn bộ plan từ đầu.

Pipeline:

```text
Load current plan
→ identify unfinished blocks
→ calculate remaining work
→ load new availability
→ reschedule affected work
```

---

# Adaptive Planning

Nếu có progress data, Planner nên học từ thực tế.

Ví dụ:

```text
Estimated coding session = 60 phút
Actual average = 100 phút
```

Trong những kế hoạch tương lai có thể điều chỉnh estimate.

Nhưng không tự ghi thành memory dài hạn nếu bằng chứng chưa đủ.

---

# Progress Tracking

Planner có thể tính:

```text
completionRate
onTimeRate
remainingWork
deadlineRisk
scheduleDeviation
```

Ví dụ:

```text
Plan progress: 62%
Time elapsed: 75%
Deadline risk: HIGH
```

Sau đó đề xuất replan.

---

# Priority Recalculation

Khi có task mới:

```text
Old plan
+
New urgent task
```

Planner không đơn giản append task mới vào cuối.

Phải:

```text
Recalculate priority
→ inspect dependencies
→ inspect available time
→ identify displaced tasks
→ produce revised plan
```

---

# Deadline Risk Detection

Planner phải phát hiện deadline có nguy cơ trễ.

Ví dụ:

```text
remainingWork = 10h
availableTimeBeforeDeadline = 5h
```

Output:

```text
deadlineRisk = CRITICAL
```

và đề xuất giải pháp ngay.

---

# Schedule Quality Checks

Trước khi Deliver, chạy các check sau.

| Check | Yêu cầu |
|---|---|
| Conflict | Không overlap ngoài ý muốn |
| Deadline | Task hoàn tất trước deadline |
| Dependency | Đúng thứ tự |
| Capacity | Không vượt quá available time |
| Focus | Không tạo quá nhiều context switching |
| Buffer | Có khoảng dự phòng khi cần |
| Recovery | Có thời gian nghỉ phù hợp |
| Duplication | Không tạo task/event trùng |
| Realism | Khối lượng có thể thực hiện |

**GATE: Không deliver plan cuối nếu còn critical conflict chưa được xử lý hoặc cảnh báo rõ.**

---

# Deliver

Format response mặc định:

```text
# KẾ HOẠCH — <Goal>

## Tổng quan

Mục tiêu:
Deadline:
Khối lượng:
Thời gian khả dụng:
Feasibility:
Rủi ro:

## Ưu tiên

P0:
P1:
P2:

## Kế hoạch

### Thứ Hai
08:00–09:30 — ...
20:00–21:00 — ...

### Thứ Ba
...

## Conflict / Risk

- ...

## Buffer

- ...

## Action

[Create Tasks]
[Create Calendar Draft]
[Create Reminders]
[Adjust Plan]
```

Không cần luôn hiển thị toàn bộ phần nếu request đơn giản.

---

# Response Adaptation

Nếu user hỏi đơn giản:

```text
"Tối nay tôi nên làm gì?"
```

Không trả một report 3 trang.

Trả ngắn gọn:

```text
20:00–21:30 — hoàn thành report
21:30–21:45 — nghỉ
21:45–22:30 — review assignment
```

Nếu user yêu cầu:

```text
"Lập kế hoạch đồ án trong 6 tuần."
```

thì có thể trả:

```text
Goal
→ Milestones
→ Weekly Plan
→ Tasks
→ Risks
→ Calendar Draft
```

Mức chi tiết phải thích nghi theo request.

---

# Planning Intelligence Rules

Planner phải hiểu semantic intent thay vì keyword.

Ví dụ:

```text
"Tôi sắp chết vì deadline."
```

Không hiểu theo nghĩa literal.

Có thể hiểu:

```text
user has deadline overload
→ workload prioritization
```

---

Ví dụ:

```text
"Tuần này cứu tôi với, nhiều việc quá."
```

Có thể cần:

```text
TaskManager
+ Calendar
+ Planner
```

---

Ví dụ:

```text
"Tìm chỗ nhét 2 tiếng code vào tuần này."
```

Intent:

```text
find_available_slot
```

không phải đơn giản:

```text
create_event
```

---

# Ambiguity Handling

Không hỏi lại mọi chi tiết.

Phân loại missing information:

## Critical

Thiếu sẽ làm kế hoạch sai nghiêm trọng.

Ví dụ:

```text
deadline nào?
```

khi deadline là yếu tố quyết định.

Có thể cần hỏi.

---

## Non-critical

Có thể dùng reasonable assumption.

Ví dụ:

```text
User không nói muốn nghỉ 10 hay 15 phút.
```

Planner có thể chọn default hợp lý.

Phải tránh hội thoại kiểu:

```text
Bạn muốn học lúc nào?
Bạn muốn học bao lâu?
Bạn muốn nghỉ bao lâu?
Bạn thích ngày nào?
Bạn thích giờ nào?
```

nếu Calendar/Memory/context đã trả lời được.

---

# Assumption Policy

Khi phải suy luận:

```json
{
  "assumption": "User can study after 20:00",
  "confidence": 0.65,
  "source": "recent schedule"
}
```

Nếu assumption ảnh hưởng mạnh đến kế hoạch, nêu rõ.

Không biến assumption thành fact.

---

# Memory Integration

Có thể sử dụng memory như:

```text
preferredWorkingTime
preferredStudyTime
normalWorkingHours
usualSleepTime
sessionLengthPreference
preferredBreakDuration
recurringCommitments
```

Chỉ lấy memory liên quan.

Ví dụ:

User:

```text
"Lập lịch tuần này."
```

Memory:

```text
User thường làm việc 08:00–17:00.
```

Có thể giúp planner.

Nhưng nếu user nói:

```text
"Tuần này tôi nghỉ làm."
```

request hiện tại phải override memory.

---

# Memory Write Policy

Planner không tự lưu mọi hành vi.

Có thể đề xuất lưu khi pattern ổn định:

```text
"Từ giờ tôi luôn học từ 20:00."
```

Không nên lưu:

```text
"Hôm nay tôi học lúc 20:00."
```

Memory persistence phải delegate cho `MemorySkill`.

---

# Error Handling

Typed errors:

```text
GOAL_NOT_CLEAR
NO_AVAILABLE_TIME
INSUFFICIENT_CAPACITY
CALENDAR_UNAVAILABLE
CALENDAR_CONFLICT
INVALID_DEADLINE
DEADLINE_ALREADY_PASSED
TASK_DEPENDENCY_ERROR
DUPLICATE_PLAN
DUPLICATE_EVENT
LOW_CONFIDENCE
CONFIRMATION_REQUIRED
EXECUTION_FAILED
VERIFICATION_FAILED
MEMORY_UNAVAILABLE
```

Error không được crash conversation.

---

# Recovery

## Calendar unavailable

Không giả vờ biết lịch user.

Chuyển sang:

```text
manual availability mode
```

hoặc tạo provisional plan.

---

## Không đủ thời gian

Không nhồi task.

Trả:

```text
Available time: X
Required time: Y
Deficit: Z
```

và đưa phương án điều chỉnh.

---

## Không biết duration

Ước tính với confidence thấp và đánh dấu:

```text
estimated
```

---

## Có conflict

Tìm candidate slot khác.

Nếu không có:

```text
report conflict
→ show alternatives
```

---

## Một tool thất bại

Không chạy lại toàn bộ plan nếu không cần.

Ví dụ:

```text
9/10 calendar events created
1 failed
```

Phải báo trạng thái partial execution.

Không được nói:

```text
"Tạo lịch thất bại hoàn toàn"
```

nếu 9 event đã được tạo.

---

# Performance

Để Planner nhanh và tiết kiệm token:

## Parallel reads

Các read độc lập có thể chạy song song:

```text
Calendar.getEvents
TaskManager.getTasks
Memory.getPreferences
```

---

## Avoid unnecessary LLM calls

Các việc sau nên dùng deterministic code:

```text
time arithmetic
duration calculation
overlap detection
sorting
deadline comparison
free-slot calculation
capacity calculation
```

LLM tập trung vào:

```text
goal interpretation
task decomposition
priority reasoning
plan explanation
```

---

## Context minimization

Chỉ lấy:

```text
relevant calendar range
relevant tasks
relevant memory
relevant documents
```

Không dump toàn bộ context vào prompt.

---

## Cache stable context

Ví dụ:

```text
working hours
timezone
stable preferences
```

có thể cache hợp lý.

---

# Anti-Patterns

## 1. Keyword Planner

KHÔNG:

```ts
if (message.includes("học")) {
   createStudyPlan()
}
```

Planner phải hiểu semantic intent.

---

## 2. Calendar Filler

Không cố lấp mọi free slot.

Free time không đồng nghĩa với work time.

---

## 3. Fake Execution

Không nói:

```text
"Đã thêm vào Google Calendar."
```

nếu chỉ tạo draft.

---

## 4. Ignore Existing Calendar

Không lập lịch mới mà bỏ qua lịch hiện tại nếu calendar data có sẵn.

---

## 5. Ignore Deadline

Không chia task đều nếu deadline khác nhau.

---

## 6. Ignore Dependencies

Không schedule:

```text
Viết kết luận
```

trước:

```text
Phân tích kết quả
```

nếu dependency yêu cầu ngược lại.

---

## 7. Overplanning

Không biến task nhỏ thành 20 subtasks.

---

## 8. Unrealistic Schedule

Không tạo:

```text
08:00–12:00 Deep Work
12:00–16:00 Deep Work
16:00–22:00 Deep Work
```

chỉ vì Calendar trống.

---

## 9. Silent Assumptions

Không suy luận mạnh nhưng trình bày như dữ liệu thật.

---

## 10. Rebuild Everything

Khi user thay đổi một task, không nhất thiết regenerate toàn bộ kế hoạch.

Chỉ recalculate phần bị ảnh hưởng.

---

# Example 1 — Study

User:

```text
"Tôi thi IELTS sau 2 tuần.
Tôi đi làm từ thứ Hai đến thứ Sáu.
Hãy lên lịch học."
```

Planner:

```text
Goal:
IELTS preparation

Deadline:
14 days

Skills:
Listening
Reading
Writing
Speaking

Pipeline:

Calendar
→ available slots
→ workload
→ balanced IELTS plan
→ conflict check
→ draft
```

---

# Example 2 — Work

User:

```text
"Tôi có báo cáo KPI thứ Sáu,
meeting thứ Tư và phải hoàn thành dashboard trước meeting."
```

Planner hiểu dependency:

```text
Dashboard
    ↓
Meeting
    ↓
KPI Report
```

Không chia 3 task độc lập.

---

# Example 3 — Project

User:

```text
"Tôi muốn hoàn thành TamCam AI trong tháng này."
```

Planner không tạo ngay calendar.

Trước tiên:

```text
Goal
→ milestones
→ features
→ priorities
→ estimated work
→ deadlines
→ schedule
```

---

# Example 4 — Multiple Domains

User:

```text
"Tuần này tôi phải đi làm,
học IELTS,
làm assignment
và hoàn thành project."
```

Planner:

```text
Work = hard constraint
IELTS = recurring goal
Assignment = deadline task
Project = milestone-based task
```

Sau đó tính capacity chung.

---

# Example 5 — Dynamic Replanning

User:

```text
"Hôm nay tôi tăng ca nên chưa làm assignment."
```

Planner:

```text
CurrentPlan
→ affected tasks
→ remaining availability
→ new deadline risk
→ reschedule
```

Không phá các block không liên quan.

---

# Output Schema

```json
{
  "skill": "study-work-planner",

  "intent": {
    "domain": "",
    "planningMode": "",
    "goal": "",
    "confidence": 0
  },

  "context": {
    "deadline": "",
    "availableMinutes": 0,
    "requiredMinutes": 0,
    "constraints": [],
    "preferences": []
  },

  "assessment": {
    "feasibilityScore": 0,
    "deadlineRisk": "LOW",
    "conflicts": [],
    "warnings": []
  },

  "plan": {
    "tasks": [],
    "schedule": [],
    "milestones": []
  },

  "actions": [],

  "requiresConfirmation": false,

  "verificationRequired": false
}
```

---

# Skill Result

Planner phải trả structured result thay vì text tự do cho Orchestrator.

```ts
interface PlannerResult {
  success: boolean;

  confidence: number;

  goal: Goal;

  tasks: PlannedTask[];

  schedule: ScheduleBlock[];

  feasibility: {
    score: number;
    requiredMinutes: number;
    availableMinutes: number;
    deadlineRisk: RiskLevel;
  };

  conflicts: Conflict[];

  warnings: string[];

  actions: AgentAction[];

  requiresConfirmation: boolean;

  error?: PlannerError;
}
```

ResponseComposer chịu trách nhiệm biến structured result thành câu trả lời tự nhiên.

---

# Observability

Log tối thiểu:

```text
requestId
userId
planningMode
selectedSkills
taskCount
requiredMinutes
availableMinutes
feasibilityScore
conflictCount
planningLatency
toolCalls
executionStatus
verificationStatus
```

Không log:

```text
password
access token
API key
raw auth token
```

---

# Testing

Phải có test cho ít nhất các trường hợp sau.

## Goal understanding

```text
"Lập lịch học IELTS."
```

---

## Work planning

```text
"Tôi có 4 deadline tuần này."
```

---

## Multi-domain

```text
"Đi làm + học + project."
```

---

## Existing calendar conflict

Plan không được overlap.

---

## No free time

Expected:

```text
NO_AVAILABLE_TIME
```

---

## Insufficient capacity

```text
required = 20h
available = 8h
```

Expected:

```text
INSUFFICIENT_CAPACITY
```

---

## Dependency

Task B phụ thuộc Task A.

Không schedule B trước A.

---

## Recurring routine

```text
"Mỗi ngày học từ vựng."
```

---

## Replanning

Một session bị missed.

Chỉ reschedule phần bị ảnh hưởng.

---

## Memory preference

User thích học buổi tối.

Planner ưu tiên buổi tối nếu khả thi.

---

## Current request overrides memory

Memory:

```text
Work 08:00–17:00
```

Current request:

```text
"Tuần này tôi nghỉ làm."
```

Planner không block 08:00–17:00.

---

## Bulk creation

Phải trigger confirmation policy.

---

## Verification failure

Không báo action thành công.

---

## Tool timeout

Planner phải recovery hoặc trả partial result.

---

## Duplicate event

Không tạo lại.

---

## Ambiguous goal

Không hallucinate mục tiêu.

---

# Acceptance Criteria

Skill được xem là hoàn chỉnh khi có thể:

1. Hiểu mục tiêu từ natural language.
2. Phân biệt học tập, công việc, project, personal và routine.
3. Nhận biết deadline.
4. Nhận biết hard constraint và soft preference.
5. Lấy context liên quan.
6. Phân rã goal thành task khi cần.
7. Ước tính workload.
8. Xử lý dependency.
9. Tính available time.
10. Phát hiện calendar conflict.
11. Phát hiện workload overload.
12. Tính feasibility.
13. Tạo plan thực tế.
14. Tạo task/calendar/reminder draft.
15. Delegate đúng skill.
16. Không tự mutation bằng natural language.
17. Yêu cầu confirmation khi cần.
18. Verify write action.
19. Hỗ trợ progress tracking.
20. Replan khi lịch thay đổi.
21. Không fake action.
22. Không phụ thuộc keyword matching.
23. Không giả định user rảnh khi không có bằng chứng.
24. Không nhồi toàn bộ thời gian rảnh bằng task.
25. Phân biệt rõ Suggestion / Draft / Confirmed / Executed / Verified.

---

# Final Rule

Study & Work Planner không chỉ trả lời:

```text
"Bạn nên làm việc này lúc 8 giờ."
```

Nó phải có khả năng suy luận:

```text
User Goal
    ↓
Understand Context
    ↓
Retrieve Calendar + Tasks + Memory
    ↓
Decompose Goal
    ↓
Estimate Workload
    ↓
Calculate Availability
    ↓
Prioritize
    ↓
Resolve Dependencies
    ↓
Generate Candidate Schedule
    ↓
Check Feasibility
    ↓
Detect Conflicts
    ↓
Create Draft Actions
    ↓
Safety / Confirmation
    ↓
Delegate Execution
    ↓
Verify Result
    ↓
Track Progress
    ↓
Replan When Necessary
```

Mục tiêu cuối cùng:

**Không chỉ giúp người dùng "lập lịch", mà giúp họ quyết định việc gì cần làm, khi nào nên làm, có làm kịp hay không, và tự thích nghi khi kế hoạch thực tế thay đổi.**