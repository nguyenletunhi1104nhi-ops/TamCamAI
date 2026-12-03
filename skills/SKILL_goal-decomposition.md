---
name: goal-decomposition
description: "Phân rã mục tiêu lớn hoặc mơ hồ của người dùng thành cấu trúc thực thi được gồm outcome, scope, milestones, deliverables, workstreams, tasks, dependencies, priorities, effort, deadlines, risks và acceptance criteria. Skill phải phân biệt goal với task, xác định định nghĩa hoàn thành, phát hiện goal quá rộng hoặc không khả thi, giữ nguyên constraint của user, hỗ trợ project/học tập/công việc/cá nhân và tạo decomposition graph để Study & Work Planner, Task Manager, Workflow Automation và Calendar Assistant sử dụng tiếp. Goal Decomposition không trực tiếp tạo task, calendar hoặc mutation dữ liệu; nó chỉ tạo execution-ready decomposition."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: planning-reasoning
  type: reasoning-skill
---

# Goal Decomposition Skill

## Purpose

Goal Decomposition là **Goal → Execution Structure Engine** của TamCam AI.

Nó xử lý các yêu cầu như:

```text
"Tôi muốn hoàn thành Tấm Cám AI trước cuối tháng."
```

```text
"Tôi muốn đạt IELTS 6.5."
```

```text
"Tôi muốn chuẩn bị xong báo cáo quý."
```

```text
"Tôi muốn triển khai hệ thống RAG cho app."
```

Thay vì tạo ngay hàng loạt task ngẫu nhiên, skill phải vận hành:

```text
User Goal
    ↓
Understand Desired Outcome
    ↓
Define Done
    ↓
Resolve Scope
    ↓
Extract Constraints
    ↓
Identify Deliverables
    ↓
Identify Milestones
    ↓
Identify Workstreams
    ↓
Break Into Tasks
    ↓
Resolve Dependencies
    ↓
Estimate Effort
    ↓
Assess Feasibility
    ↓
Identify Risks
    ↓
Define Acceptance Criteria
    ↓
Build Decomposition Graph
    ↓
Delegate to Planner / Task Manager
```

Mục tiêu:

**Biến một mục tiêu lớn thành tập công việc rõ ràng, có thứ tự và có thể thực hiện được.**

---

# Position in Agent Architecture

Recommended:

```text
User
 ↓
Intent Understanding
 ↓
Context Builder
 ↓
Entity Resolution
 ↓
Goal Decomposition
 ↓
Study & Work Planner
 ↓
Task Manager
 ↓
Calendar Assistant
 ↓
Reminder
 ↓
Safety / Confirmation
 ↓
Execution
 ↓
Verification
```

Goal Decomposition thường chạy trước Planner khi request có:

```text
large goal
project
multi-step outcome
unclear path
multiple deliverables
```

---

# Core Principle

```text
GOAL
≠
TASK
```

Ví dụ:

```text
"Hoàn thành Tấm Cám AI."
```

là goal.

Không nên tạo task:

```text
Task: Hoàn thành Tấm Cám AI
```

rồi coi như decomposition đã xong.

Phải phân rã:

```text
Goal
 ↓
Milestones
 ↓
Deliverables
 ↓
Tasks
```

---

# Second Core Principle

**DECOMPOSE BY OUTCOME — NOT BY RANDOM ACTIVITY.**

Bad:

```text
Nghiên cứu
Làm code
Test
Sửa lỗi
```

Good:

```text
Milestone: Google Calendar integration operational

Deliverables:
- OAuth connection
- Event create/update/delete
- Conflict validation
- Verification read-back

Tasks:
- Define CalendarAdapter
- Implement OAuth flow
- Implement createEvent()
- Implement updateEvent()
- Add deduplication
- Add verification tests
```

---

# Third Core Principle

```text
EVERY GOAL NEEDS A DEFINITION OF DONE
```

Nếu không biết:

```text
khi nào được xem là hoàn thành?
```

thì Planner không thể đánh giá progress chính xác.

---

# Fourth Core Principle

```text
DEPENDENCY ORDER
>
ARBITRARY TASK ORDER
```

Không xếp:

```text
Deploy
→ Build
→ Test
```

Phải:

```text
Build
→ Test
→ Deploy
```

---

# Fifth Core Principle

**KHÔNG TẠO CHI TIẾT GIẢ KHI GOAL KHÔNG CUNG CẤP ĐỦ THÔNG TIN.**

Có thể tạo decomposition ở mức:

```text
PROVISIONAL
```

và đánh dấu assumption.

Không invent:

```text
deadline
budget
team size
technology
requirements
```

nếu user chưa cung cấp.

---

# When to Use This Skill

Use Goal Decomposition khi user muốn:

- chia nhỏ mục tiêu
- chia project thành công việc
- tạo roadmap
- tạo milestones
- tạo deliverables
- xác định các bước cần làm
- lập kế hoạch cho mục tiêu lớn
- phân rã yêu cầu phức tạp
- chia assignment thành phần nhỏ
- chuẩn bị project
- xây MVP
- học một kỹ năng dài hạn
- chuẩn bị kỳ thi
- triển khai tính năng lớn
- lập kế hoạch công việc nhiều tuần/tháng

Ví dụ:

```text
"Tôi muốn hoàn thành website portfolio."
```

```text
"Chia project Machine Learning này thành task."
```

```text
"Tôi muốn đưa Tấm Cám AI lên production."
```

```text
"Tôi muốn ôn IELTS cấp tốc."
```

---

# DO NOT Use This Skill As Primary Skill When

## Simple Task

```text
"Nhớ mua sách."
```

→ Task Manager / Reminder.

---

## Simple Calendar Action

```text
"Xếp lịch học 20h."
```

→ Calendar Assistant.

---

## User đã cung cấp task decomposition hoàn chỉnh

Có thể chuyển trực tiếp:

```text
Task Manager
```

hoặc:

```text
Study & Work Planner
```

---

# Core Capabilities

Goal Decomposition phải hỗ trợ:

```text
GOAL_UNDERSTANDING

DEFINE_OUTCOME
DEFINE_SCOPE
DEFINE_DONE

MILESTONE_DECOMPOSITION
DELIVERABLE_DECOMPOSITION
WORKSTREAM_DECOMPOSITION
TASK_DECOMPOSITION

SUBTASK_DECOMPOSITION

DEPENDENCY_ANALYSIS
CRITICAL_PATH_HINT

PRIORITY_HINT
EFFORT_ESTIMATION
COMPLEXITY_ASSESSMENT

RISK_IDENTIFICATION
ASSUMPTION_TRACKING

ACCEPTANCE_CRITERIA

FEASIBILITY_HANDOFF

PROGRESS_STRUCTURE

REPLAN_DECOMPOSITION
```

---

# Goal Types

```text
PROJECT
LEARNING
WORK
PERSONAL
BUSINESS
DELIVERY
IMPROVEMENT
MIGRATION
IMPLEMENTATION
PREPARATION
RESEARCH
OTHER
```

---

# Goal Lifecycle

Goal itself may have:

```text
DEFINED
DECOMPOSED
PLANNED
IN_PROGRESS
AT_RISK
COMPLETED
CANCELLED
```

Goal Decomposition chủ yếu xử lý:

```text
DEFINED
→ DECOMPOSED
```

---

# Goal Data Model

```ts
interface Goal {
  id?: string;

  userId?: string;

  title: string;

  description?: string;

  type: GoalType;

  desiredOutcome: string;

  definitionOfDone: AcceptanceCriterion[];

  scope: GoalScope;

  constraints: GoalConstraint[];

  deadline?: DateTime;

  priority?: Priority;

  status?: GoalStatus;

  source?: GoalSource;
}
```

---

# Decomposition Model

```ts
interface GoalDecomposition {
  goal: Goal;

  milestones: Milestone[];

  workstreams: Workstream[];

  deliverables: Deliverable[];

  tasks: DecomposedTask[];

  dependencies: Dependency[];

  risks: GoalRisk[];

  assumptions: GoalAssumption[];

  feasibility?: FeasibilitySummary;

  status:
    | "DRAFT"
    | "VALIDATED"
    | "READY_FOR_PLANNING";
}
```

---

# Phase 1: Understand the Goal

Extract:

```text
desired outcome
deadline
scope
quality level
constraints
resources
known requirements
```

Example:

```text
"Tôi muốn hoàn thành Tấm Cám AI bản thi trước cuối tháng."
```

Resolve:

```json
{
  "goal": "Hoàn thành phiên bản Tấm Cám AI dùng cho cuộc thi",
  "deadline": "end_of_month",
  "goalType": "PROJECT"
}
```

---

# GATE

Nếu message chỉ là context:

```text
"Tôi đang làm Tấm Cám AI."
```

không tự biến thành decomposition request.

---

# Phase 2: Separate Goal From Activity

User có thể nói:

```text
"Tôi muốn code RAG."
```

Có thể goal thực:

```text
Tích hợp hỏi đáp tài liệu vào TamCam AI
```

Activity:

```text
code RAG
```

Goal Decomposition phải ưu tiên:

```text
desired outcome
```

---

# Phase 3: Define Desired Outcome

Goal nên trả lời:

```text
Sau khi hoàn thành, điều gì sẽ tồn tại hoặc thay đổi?
```

Example:

Bad:

```text
"Học React."
```

Better normalized outcome:

```text
"Có khả năng xây một ứng dụng React cơ bản đáp ứng yêu cầu project."
```

Nhưng không tự nâng chuẩn nếu user không yêu cầu.

---

# Phase 4: Define Scope

Phải biết:

```text
IN SCOPE
OUT OF SCOPE
UNKNOWN
```

Example:

Goal:

```text
"Build TamCam AI MVP."
```

Possible scope:

```text
IN:
- Chat
- Task
- Calendar
- Document Upload

UNKNOWN:
- Email
- Mobile
- Payments
```

Không tự thêm Email/mobile nếu user chưa yêu cầu.

---

# Goal Scope Model

```ts
interface GoalScope {
  included: string[];

  excluded: string[];

  unknown: string[];
}
```

---

# Phase 5: Extract Constraints

Constraints có thể:

```text
deadline
budget
time availability
technology
team size
required tools
quality standard
policy
dependencies
```

---

# Hard vs Soft Constraints

Example:

```text
"Phải xong trước 30/08."
```

→ HARD.

```text
"Nếu được thì dùng React."
```

→ SOFT.

---

# Phase 6: Define Definition of Done

Definition of Done phải observable.

Bad:

```text
App tốt.
```

Good:

```text
User có thể đăng nhập.
User có thể tạo task.
User có thể xem calendar.
AI có thể đọc tài liệu.
Critical flows vượt acceptance tests.
```

---

# Acceptance Criterion Model

```ts
interface AcceptanceCriterion {
  id: string;

  description: string;

  type:
    | "FUNCTIONAL"
    | "QUALITY"
    | "DELIVERY"
    | "VALIDATION";

  measurable: boolean;

  source:
    | "USER"
    | "REQUIREMENT"
    | "INFERRED";
}
```

---

# GATE

Không biến inferred quality criterion thành explicit user requirement mà không đánh dấu.

---

# Phase 7: Identify Major Deliverables

Deliverable là output cụ thể.

Examples:

```text
Working feature
Report
Presentation
Dataset
Test suite
Deployment
Documentation
```

---

# Deliverable Model

```ts
interface Deliverable {
  id: string;

  name: string;

  description?: string;

  acceptanceCriteria: AcceptanceCriterion[];

  milestoneId?: string;

  dependencies?: string[];
}
```

---

# Phase 8: Identify Milestones

Milestone là checkpoint lớn.

Ví dụ project AI:

```text
M1 — Architecture finalized
M2 — Core features operational
M3 — Integration completed
M4 — Testing completed
M5 — Demo ready
```

Milestone không nhất thiết là task.

---

# Milestone Model

```ts
interface Milestone {
  id: string;

  name: string;

  description?: string;

  targetDate?: DateTime;

  deliverableIds: string[];

  dependsOn?: string[];

  acceptanceCriteria: AcceptanceCriterion[];
}
```

---

# Phase 9: Identify Workstreams

Project lớn có thể chia theo workstream.

Examples:

```text
Frontend
Backend
AI
Data
Testing
Deployment
Documentation
```

Hoặc:

```text
Reading
Writing
Listening
Speaking
Vocabulary
```

cho IELTS.

---

# Workstream Model

```ts
interface Workstream {
  id: string;

  name: string;

  objective: string;

  milestoneIds?: string[];

  taskIds?: string[];
}
```

---

# Phase 10: Decompose Deliverables Into Tasks

Mỗi deliverable phải có các action cụ thể.

Task tốt trả lời:

```text
WHAT
OUTPUT
DONE WHEN
```

---

# Example

Deliverable:

```text
Google Calendar Integration
```

Tasks:

```text
Define CalendarAdapter interface
Implement OAuth
Implement listEvents
Implement createEvent
Implement updateEvent
Implement deleteEvent
Implement conflict check
Add deduplication
Add verification
Write integration tests
```

---

# Phase 11: Atomicity Check

Task không được quá lớn.

Bad:

```text
"Hoàn thiện backend."
```

Could need further decomposition.

---

# Too Small

Không chia:

```text
Open VS Code
Create file
Type import
Save file
```

unless user explicitly needs beginner-level procedural steps.

---

# Core Principle

```text
TASK SIZE
→ large enough to matter
→ small enough to finish and verify
```

---

# Phase 12: Recursive Decomposition

A task may still be complex.

```text
Goal
 ↓
Milestone
 ↓
Deliverable
 ↓
Task
 ↓
Subtask
```

But decomposition depth must be bounded.

---

# GATE

Do not recursively decompose forever.

Stop when task has:

```text
clear action
clear output
reasonable effort
clear done criteria
```

---

# Phase 13: Task Model

```ts
interface DecomposedTask {
  id: string;

  title: string;

  description?: string;

  workstreamId?: string;

  milestoneId?: string;

  deliverableId?: string;

  priorityHint?: Priority;

  estimatedMinutes?: number;

  complexity?: TaskComplexity;

  dependencies?: string[];

  acceptanceCriteria: AcceptanceCriterion[];

  source:
    | "USER"
    | "REQUIREMENT"
    | "INFERRED";
}
```

---

# Phase 14: Detect Dependencies

Dependency types:

```text
FINISH_TO_START
START_TO_START
REQUIRES_OUTPUT
APPROVAL_BEFORE
DATA_REQUIRED
EXTERNAL_DEPENDENCY
```

---

# Example

```text
Design DB schema
   ↓
Implement repository
   ↓
Implement API
```

---

# Phase 15: Build Dependency Graph

Recommended DAG:

```text
A ─→ B ─→ D
 \      /
  → C ─
```

Not just ordered list.

---

# GATE

Detect:

```text
A depends B
B depends A
```

→

```text
DEPENDENCY_CYCLE
```

---

# Phase 16: Identify Parallelizable Work

Tasks without dependency may run parallel.

Example:

```text
Frontend layout
Backend API
Test dataset preparation
```

can sometimes proceed concurrently.

Output should mark:

```text
CAN_RUN_PARALLEL
```

---

# Phase 17: Critical Path Hint

Goal Decomposition may identify likely critical path based on dependencies.

Do not calculate exact CPM unless durations exist.

If estimates available:

```text
dependency graph
+
effort
→ critical path candidate
```

---

# Phase 18: Estimate Effort

Estimate may use:

```text
historical context
task complexity
known user/team capacity
task type
```

But must label:

```text
ESTIMATE
```

not fact.

---

# Effort Confidence

```text
HIGH
MEDIUM
LOW
UNKNOWN
```

---

# Example

```json
{
  "estimatedMinutes": 180,
  "confidence": "LOW"
}
```

if AI has little evidence.

---

# Phase 19: Complexity Classification

```text
TRIVIAL
SMALL
MEDIUM
LARGE
VERY_LARGE
```

Very large task should be decomposed further if meaningful.

---

# Phase 20: Priority Hints

Priority can consider:

```text
goal impact
dependency importance
deadline pressure
risk
critical path
```

Priority here is **hint**, not final scheduler priority.

Task Manager / Planner may recalculate.

---

# Phase 21: Deadline Propagation

If goal has deadline:

```text
Goal Deadline
```

does not mean every task gets same deadline.

Planner later should schedule.

Goal Decomposition may create milestone target windows but should not invent precise dates without reason.

---

# Phase 22: Backward Planning Hints

For deadline goals:

```text
deadline
← final validation
← integration
← implementation
← preparation
```

Useful for milestone order.

Exact scheduling belongs to Study & Work Planner.

---

# Phase 23: Risk Identification

Identify project risks:

```text
DEPENDENCY_RISK
SCOPE_RISK
TIME_RISK
TECHNICAL_RISK
RESOURCE_RISK
INFORMATION_RISK
EXTERNAL_RISK
QUALITY_RISK
```

---

# Risk Model

```ts
interface GoalRisk {
  id: string;

  type: GoalRiskType;

  description: string;

  likelihood:
    | "LOW"
    | "MEDIUM"
    | "HIGH"
    | "UNKNOWN";

  impact:
    | "LOW"
    | "MEDIUM"
    | "HIGH";

  relatedTaskIds?: string[];

  mitigation?: string;
}
```

---

# Phase 24: Detect Unknowns

Unknowns are not the same as risks.

Example:

```text
Google Calendar API credentials available?
Team has one or two developers?
Deployment deadline exact date?
```

Track:

```text
OPEN_QUESTION
```

---

# Phase 25: Assumption Tracking

If decomposition needs an assumption:

```text
Assumption:
"Web version only."
```

Must record:

```text
INFERRED
```

not present as user fact.

---

# Assumption Model

```ts
interface GoalAssumption {
  id: string;

  description: string;

  confidence: number;

  impact:
    | "LOW"
    | "MEDIUM"
    | "HIGH";

  requiresValidation: boolean;
}
```

---

# GATE

High-impact assumption must not silently drive irreversible execution.

---

# Phase 26: Minimum Viable Decomposition

If goal is vague:

create only stable high-level structure.

Example:

```text
"I want to build an AI app."
```

Do not invent:

```text
React
Firebase
Groq
Google Calendar
```

unless context already establishes them.

Could produce:

```text
1. Define problem
2. Define target users
3. Define MVP
4. Select architecture
5. Build prototype
6. Validate
```

---

# Phase 27: Context-Aware Decomposition

If Context Builder already knows stable project context:

Goal Decomposition may reuse:

```text
current tech stack
existing components
completed milestones
current tasks
```

---

# Important Rule

```text
CURRENT PROJECT STATE
→ DO NOT RECREATE COMPLETED WORK
```

---

# Phase 28: Existing Task Reconciliation

Before suggesting tasks:

compare with current Task Manager context if available.

Classify:

```text
NEW_TASK
EXISTING_TASK
COMPLETED
PARTIALLY_COVERED
DUPLICATE
```

---

# Example

If:

```text
Calendar UI already completed
```

do not propose:

```text
Build calendar UI
```

as new task.

---

# Phase 29: Incremental Decomposition

Goal decomposition can be updated as project evolves.

```text
v1
→ progress
→ new information
→ v2
```

Do not restart entire project structure every time.

---

# Phase 30: Goal Replanning

When:

```text
deadline changes
scope changes
resource changes
task fails
new requirement arrives
```

Goal Decomposition may re-evaluate:

```text
milestones
deliverables
dependencies
risks
```

---

# Phase 31: Change Impact

Example:

New requirement:

```text
"Add mobile app."
```

Need identify:

```text
new deliverables
affected milestones
new dependencies
schedule impact
```

not simply append random tasks.

---

# Phase 32: Scope Creep Detection

Compare current request against approved scope.

Example:

Original:

```text
Web MVP
```

New request:

```text
Add native Android + iOS
```

Flag:

```text
SCOPE_EXPANSION
```

---

# Phase 33: Feasibility Handoff

Goal Decomposition can compute:

```text
total estimated effort
number of tasks
dependency depth
```

But full capacity/schedule feasibility belongs to:

```text
Study & Work Planner
```

---

# Feasibility Summary

```json
{
  "estimatedEffortHours": 42,
  "confidence": "LOW",
  "requiresPlanner": true
}
```

---

# Phase 34: Planner Handoff

Send:

```text
goal
deadline
milestones
tasks
dependencies
effort estimates
constraints
priorities
risks
```

Planner then maps to time.

---

# Phase 35: Task Manager Handoff

Task Manager can convert selected:

```text
DecomposedTask
```

into real Task records.

But:

```text
DECOMPOSED TASK
≠
CREATED TASK
```

---

# Phase 36: Calendar Handoff

Only after Planner provides schedule:

```text
Decomposed Task
→ Planned Time Block
→ Calendar Assistant
```

Do not directly make every decomposed task a calendar event.

---

# Phase 37: Reminder Handoff

Only relevant milestones/deadlines need reminder.

Do not create reminder for every subtask automatically.

---

# Phase 38: Workflow Automation Handoff

Repeated process identified in decomposition may become workflow candidate.

Example:

```text
Weekly regression test
```

→ possible Workflow Automation.

But no automatic workflow creation without user intent/policy.

---

# Phase 39: Document Analyst Integration

Goal may originate from document requirements.

Pipeline:

```text
Document Analyst
→ requirements
→ Goal Decomposition
```

Requirements must retain source provenance.

---

# Phase 40: RAG Integration

If decomposition needs details from uploaded sources:

```text
Goal Decomposition
→ RAG QA
→ evidence
→ refine decomposition
```

Do not invent document requirements.

---

# Phase 41: Data Analyst Integration

For data project:

Goal Decomposition defines stages:

```text
Data Understanding
Data Cleaning
Analysis
Evaluation
Report
```

Actual computation belongs to Data Analyst.

---

# Phase 42: Memory Integration

Memory may provide:

```text
stable skill level
preferred work style
long-term goal
```

But:

```text
current request
>
memory
```

---

# Phase 43: Definition of Done at Task Level

Every task should ideally have:

```text
done when...
```

Example:

```text
Task:
Implement createEvent()

Done when:
- valid event creates successfully
- returned event ID stored
- duplicate request does not create second event
- read-back verification passes
```

---

# Phase 44: Avoid Output-Based vs Activity-Based Confusion

Bad:

```text
Spend 2 hours studying.
```

This is time allocation, not necessarily completion criterion.

Better task:

```text
Complete Reading practice set 1 and review errors.
```

Planner may later allocate 2 hours.

---

# Phase 45: Learning Goal Decomposition

Example:

```text
IELTS 6.5
```

Could decompose:

```text
Baseline assessment
Vocabulary foundation
Listening improvement
Reading strategy
Writing Task 1
Writing Task 2
Speaking fluency
Mock tests
Error review
```

But skill must use known user level/context if available.

---

# Phase 46: Project Goal Decomposition

Generic pattern:

```text
Requirements
Architecture
Implementation
Integration
Testing
Deployment
Documentation
Demo/Delivery
```

Do not force all projects to fit exact template.

---

# Phase 47: Research Goal Decomposition

Possible:

```text
Research question
Literature/source review
Method
Data
Experiment
Analysis
Conclusion
Presentation
```

---

# Phase 48: Office Goal Decomposition

Example:

```text
Prepare monthly KPI review
```

Could decompose:

```text
Collect source data
Validate data
Calculate KPI
Investigate variance
Prepare report
Review
Submit
```

---

# Phase 49: Dependency Validation

Every dependency must have reason.

Bad:

```text
Task B depends on Task A
```

without logic.

Good:

```text
Implement API
requires DB schema output
```

---

# Phase 50: Detect Orphan Tasks

A task not linked to:

```text
deliverable
milestone
goal outcome
```

may be unnecessary.

Flag:

```text
ORPHAN_TASK
```

---

# Phase 51: Detect Missing Work

For each acceptance criterion:

ask:

```text
Which task/deliverable satisfies this?
```

If none:

```text
UNCOVERED_REQUIREMENT
```

---

# Coverage Matrix

```text
Requirement → Deliverable → Task
```

This is important for completeness.

---

# Phase 52: Traceability

Can maintain:

```ts
interface GoalTraceabilityLink {
  goalCriterionId: string;

  deliverableIds: string[];

  taskIds: string[];
}
```

---

# Phase 53: Completion Calculation

Goal progress should not simply be:

```text
completed task count / all tasks
```

if tasks have different significance.

Goal Decomposition may provide:

```text
milestone-based
deliverable-based
weighted
```

structure.

Actual progress tracking belongs to Planner/Task Manager.

---

# Phase 54: MVP vs Full Scope

For product/project goals:

can separate:

```text
MUST_HAVE
SHOULD_HAVE
COULD_HAVE
```

when user intent supports prioritization.

Do not arbitrarily downgrade explicit requirements.

---

# Phase 55: Dependency on External Resource

Examples:

```text
API access
teacher feedback
client approval
dataset
third-party provider
```

Mark:

```text
EXTERNAL_DEPENDENCY
```

---

# Phase 56: Approval Gates

Some milestones need approval.

Example:

```text
Design approved
→ implementation starts
```

Represent:

```text
APPROVAL_BEFORE
```

---

# Phase 57: Deliver Decomposition

Default output:

```text
# GOAL

...

## Definition of Done

...

## Milestones

...

## Workstreams

...

## Tasks

...

## Dependencies

...

## Risks

...

## Assumptions

...
```

---

# Quick Mode

User:

```text
"Chia project website thành các phần giúp tôi."
```

Can return concise:

```text
1. Requirements
2. UI structure
3. Frontend
4. Backend/data
5. Testing
6. Deployment
```

with tasks beneath each.

No need show internal schemas.

---

# Internal Output Schema

```json
{
  "skill": "goal-decomposition",

  "status": "READY_FOR_PLANNING",

  "goal": {},

  "milestones": [],

  "workstreams": [],

  "deliverables": [],

  "tasks": [],

  "dependencies": [],

  "risks": [],

  "assumptions": [],

  "coverage": {},

  "feasibility": {},

  "delegations": []
}
```

---

# Input Schema

```json
{
  "userId": "",

  "goal": {
    "title": "",
    "description": "",
    "deadline": null,
    "constraints": []
  },

  "context": {
    "existingTasks": [],
    "completedWork": [],
    "projectContext": {},
    "documents": []
  },

  "options": {
    "targetGranularity": "STANDARD",
    "estimateEffort": true,
    "includeRisks": true
  }
}
```

---

# Result Interface

```ts
interface GoalDecompositionResult {
  success: boolean;

  status:
    | "DRAFT"
    | "VALIDATED"
    | "READY_FOR_PLANNING"
    | "INSUFFICIENT";

  decomposition?: GoalDecomposition;

  uncoveredRequirements: string[];

  duplicateTasks: string[];

  warnings: string[];

  delegations: SkillDelegation[];

  error?: GoalDecompositionError;
}
```

---

# Granularity Modes

```text
HIGH_LEVEL
STANDARD
DETAILED
```

## HIGH_LEVEL

```text
Milestones + major deliverables
```

## STANDARD

```text
Milestones + deliverables + executable tasks
```

## DETAILED

```text
Tasks + subtasks + acceptance criteria
```

Do not make DETAILED microscopic.

---

# Error Types

```text
GOAL_UNCLEAR

GOAL_TOO_BROAD

GOAL_OUTCOME_UNDEFINED

DEFINITION_OF_DONE_MISSING

SCOPE_UNCLEAR

CONSTRAINT_CONFLICT

DEPENDENCY_CYCLE

UNSUPPORTED_DEPENDENCY

UNRESOLVED_REQUIREMENT

UNCOVERED_REQUIREMENT

DUPLICATE_TASK

ORPHAN_TASK

INSUFFICIENT_CONTEXT

INSUFFICIENT_CAPACITY_INFORMATION

DECOMPOSITION_FAILED
```

---

# Recovery

## Goal Unclear

Produce high-level provisional decomposition only if safe.

Otherwise return:

```text
GOAL_UNCLEAR
```

---

# Goal Too Broad

Example:

```text
"Tôi muốn thành công."
```

Do not generate 100 fake tasks.

Need narrower outcome or return high-level goal areas.

---

# Missing Deadline

Do not invent deadline.

Decompose without schedule.

---

# Missing Budget

Do not assume unlimited or zero budget.

---

# Missing Team Size

Do not invent assignments.

Use:

```text
owner = UNASSIGNED
```

---

# Dependency Cycle

Return cycle.

Do not silently reorder.

---

# Duplicate Task

Merge or flag.

Do not create two semantically identical tasks.

---

# Existing Completed Work

Exclude from new execution tasks unless rework required.

---

# Uncovered Requirement

Add missing deliverable/task or flag.

Do not claim decomposition complete.

---

# Anti-Patterns

## 1. Goal = One Task

Không.

---

## 2. Random Checklist

Không.

---

## 3. Activity Without Outcome

Không.

---

## 4. No Definition of Done

Không.

---

## 5. No Dependencies

Không với multi-step goal.

---

## 6. Invent Deadline

Không.

---

## 7. Invent Team Members

Không.

---

## 8. Invent Requirements

Không.

---

## 9. Decompose Already Completed Work

Không.

---

## 10. Create Duplicate Tasks

Không.

---

## 11. Every Task Has Same Deadline

Không.

---

## 12. Every Task Becomes Calendar Event

Không.

---

## 13. Every Task Gets Reminder

Không.

---

## 14. Too High-Level

```text
Plan
Build
Test
Deploy
```

may be insufficient.

---

## 15. Too Microscopic

```text
open editor
press enter
save file
```

Không mặc định.

---

## 16. Ignore Acceptance Criteria

Không.

---

## 17. Ignore Scope Creep

Không.

---

## 18. Ignore External Dependencies

Không.

---

## 19. Ignore Task Dependencies

Không.

---

## 20. Force Sequential Execution

Không khi parallel possible.

---

## 21. Effort Estimate = Fact

Không.

---

## 22. Planner Logic Inside Decomposition

Không tự schedule exact time blocks.

---

## 23. Mutation Inside Decomposition

Không tự create Task records.

---

# Deterministic Responsibilities

Code nên xử lý:

```text
dependency graph
cycle detection
coverage checks
duplicate IDs
task hierarchy
traceability links
task counts
effort totals
```

---

# LLM Responsibilities

LLM phù hợp cho:

```text
goal understanding
outcome normalization
milestone identification
deliverable discovery
task decomposition
semantic duplicate detection
risk identification
acceptance criteria drafting
assumption recognition
```

---

# Performance

## Reuse Existing Context

Do not regenerate whole decomposition from scratch if:

```text
project state already known
```

---

# Incremental Update

Use:

```text
previous decomposition
+
changes
```

for replanning.

---

# Parallel Reasoning

Independent workstreams may be decomposed separately then merged.

---

# Stop Decomposition Early

Do not over-decompose simple goals.

---

# Observability

Log:

```text
requestId
userId

goalType
goalId

milestoneCount
deliverableCount
taskCount

dependencyCount
riskCount
assumptionCount

duplicateCount
uncoveredRequirementCount

granularity

decompositionStatus
latency
errorCode
```

Do not log unnecessary private goal content.

---

# Testing

Phải test ít nhất:

## Simple Goal

```text
"Hoàn thành portfolio website."
```

Produces sensible milestones/tasks.

---

## Large Project

```text
"Hoàn thành TamCam AI."
```

Multiple workstreams.

---

## Deadline Goal

Deadline preserved but exact task dates not invented.

---

## No Deadline

No fake deadline.

---

## Existing Tasks

Do not duplicate.

---

## Completed Work

Do not recreate.

---

## Hard Constraint

Preserved.

---

## Soft Constraint

Not treated as mandatory.

---

## Goal vs Task

Correct distinction.

---

## Definition of Done

Measurable criteria.

---

## Deliverables

Every milestone has outputs.

---

## Dependencies

Correct ordering.

---

## Parallel Tasks

Marked appropriately.

---

## Dependency Cycle

Detected.

---

## Scope Expansion

Detected.

---

## Unknown Requirement

Marked unknown.

---

## High-Impact Assumption

Flagged.

---

## Duplicate Semantic Task

Merged/flagged.

---

## Orphan Task

Detected.

---

## Requirement Coverage

Every acceptance criterion mapped.

---

## Insufficient Context

No fabricated requirements.

---

## Learning Goal

Correct learning decomposition.

---

## Office Goal

Correct business workflow decomposition.

---

## Research Goal

Correct research phases.

---

## Integration Goal

Architecture → implementation → verification.

---

## Planner Handoff

Output schedule-ready.

---

## Task Manager Handoff

Tasks structured.

---

## RAG Source Requirement

No source facts invented.

---

# Acceptance Criteria

Goal Decomposition Skill hoàn chỉnh khi có thể:

1. Nhận diện goal.
2. Phân biệt goal và task.
3. Xác định desired outcome.
4. Xác định definition of done.
5. Xác định scope.
6. Phân biệt in-scope/out-of-scope/unknown.
7. Extract constraints.
8. Phân biệt hard/soft constraints.
9. Identify milestones.
10. Identify deliverables.
11. Identify workstreams.
12. Decompose deliverables thành tasks.
13. Decompose tasks thành subtasks khi cần.
14. Stop decomposition đúng granularity.
15. Tạo acceptance criteria.
16. Tạo dependency graph.
17. Detect dependency cycles.
18. Detect parallelizable tasks.
19. Provide critical path hints.
20. Estimate effort.
21. Label estimate confidence.
22. Assess complexity.
23. Provide priority hints.
24. Không invent task deadlines.
25. Support backward-planning structure.
26. Identify risks.
27. Identify unknowns.
28. Track assumptions.
29. Flag high-impact assumptions.
30. Support provisional decomposition.
31. Reuse project context.
32. Reconcile existing tasks.
33. Detect completed work.
34. Prevent duplicate tasks.
35. Support incremental decomposition.
36. Support replanning.
37. Detect scope creep.
38. Produce feasibility handoff.
39. Integrate Study & Work Planner.
40. Integrate Task Manager.
41. Integrate Calendar Assistant.
42. Integrate Reminder.
43. Integrate Workflow Automation.
44. Integrate Document Analyst.
45. Integrate RAG QA.
46. Integrate Data Analyst.
47. Integrate Memory.
48. Preserve source provenance.
49. Support task-level DoD.
50. Distinguish activity from outcome.
51. Support learning goals.
52. Support project goals.
53. Support research goals.
54. Support office goals.
55. Detect orphan tasks.
56. Detect uncovered requirements.
57. Support traceability matrix.
58. Support progress structure.
59. Never mutate data directly.
60. Produce machine-readable output.
61. Support observability.

---

# Final Rule

Goal Decomposition không chỉ phải làm:

```text
Goal
→ Task List
```

Nó phải vận hành:

```text
User Goal
      ↓
Understand Desired Outcome
      ↓
Define Definition of Done
      ↓
Resolve Scope
      ↓
Extract Constraints
      ↓
Identify Deliverables
      ↓
Identify Milestones
      ↓
Identify Workstreams
      ↓
Decompose Into Tasks
      ↓
Refine Large Tasks
      ↓
Add Acceptance Criteria
      ↓
Resolve Dependencies
      ↓
Detect Parallel Work
      ↓
Estimate Effort
      ↓
Identify Risks
      ↓
Track Assumptions
      ↓
Check Existing Work
      ↓
Prevent Duplicates
      ↓
Check Requirement Coverage
      ↓
Build Decomposition Graph
      ↓
Planner / Task Manager
```

Luôn tuân thủ:

```text
GOAL
≠
TASK
```

```text
ACTIVITY
≠
OUTCOME
```

```text
MILESTONE
≠
TASK
```

```text
DELIVERABLE
≠
ACTIVITY
```

```text
NO DEFINITION OF DONE
→ GOAL NOT FULLY SPECIFIED
```

```text
DEPENDENCY
→ RESPECT EXECUTION ORDER
```

```text
INDEPENDENT TASKS
→ MAY RUN IN PARALLEL
```

```text
ESTIMATE
≠
FACT
```

```text
ASSUMPTION
≠
USER REQUIREMENT
```

```text
CURRENT USER REQUEST
>
OLD PLAN
```

```text
EXISTING COMPLETED WORK
→ DO NOT CREATE AGAIN
```

```text
DUPLICATE TASK
→ MERGE / REUSE
```

```text
UNCOVERED REQUIREMENT
→ DECOMPOSITION NOT COMPLETE
```

```text
DECOMPOSED TASK
≠
CREATED TASK
```

```text
GOAL DECOMPOSITION
≠
SCHEDULING
```

```text
NO EVIDENCE
→ DO NOT INVENT REQUIREMENTS
```

Mục tiêu cuối cùng:

**Goal Decomposition Skill phải giúp TamCam AI biến những câu như “tôi muốn hoàn thành project này” thành một cấu trúc thực thi rõ ràng: biết kết quả cuối cần đạt là gì, milestone nào phải hoàn thành, deliverable nào cần tạo, task nào phụ thuộc task nào, phần nào có thể chạy song song, rủi ro nằm ở đâu và tiêu chí nào chứng minh mục tiêu đã hoàn thành. Sau đó Planner mới quyết định khi nào làm, Task Manager mới tạo task thật và Calendar mới xếp thời gian thực thi.**