---
name: verification
description: "Xác minh kết quả thực tế sau khi TamCam AI thực hiện hành động. Skill nhận execution result và expected state, đọc lại resource từ source-of-truth, chuẩn hóa dữ liệu, so sánh expected với actual, kiểm tra resource ID, trạng thái, field mutation, linked resources, duplicate, partial success và side effect; sau đó trả VERIFIED, PARTIAL, MISMATCH, FAILED hoặc UNKNOWN. Verification là lớp cross-cutting dùng cho Calendar, Task, Reminder, Memory, Office Admin, file/data mutation và các external tools. Không được coi API success hoặc HTTP 200 là bằng chứng đủ rằng hành động đã hoàn thành đúng."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: execution-governance
  type: governance-skill
---

# Verification Skill

## Purpose

Verification Skill là **Post-Execution Truth Validation Layer** của TamCam AI.

Nó trả lời một câu hỏi rất quan trọng:

> Agent vừa thực hiện hành động — **hành động đó có thực sự xảy ra đúng như mong đợi hay không?**

Không được vận hành:

```text
Tool returned success
→ nói với user "Đã xong"
```

Phải:

```text
Execute
   ↓
Capture Result
   ↓
Resolve Resource ID
   ↓
Read Source of Truth
   ↓
Normalize Expected
   ↓
Normalize Actual
   ↓
Compare
   ↓
Check Side Effects
   ↓
Check Duplicate / Partial Failure
   ↓
Verification Decision
   ↓
Only then report final status
```

Mục tiêu:

**TamCam AI không chỉ biết gọi tool thành công mà phải biết kết quả cuối cùng trong hệ thống có đúng hay không.**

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
Planner / Skill Router
 ↓
Domain Skill
 ↓
Safety / Confirmation
 ↓
Tool Executor
 ↓
Verification
 ↓
Audit
 ↓
Memory Update
 ↓
Response Composer
```

Verification chạy **sau execution**.

Có thể được gọi lại trong retry/recovery flow.

---

# Core Principle

```text
EXECUTION SUCCESS
≠
VERIFICATION SUCCESS
```

Ví dụ API trả:

```json
{
  "success": true
}
```

không chứng minh:

```text
Task tồn tại
Deadline đúng
Status đúng
Reminder đúng giờ
Calendar event đúng timezone
```

---

# Second Core Principle

```text
HTTP 200
≠
BUSINESS SUCCESS
```

Provider có thể trả HTTP 200 nhưng:

- resource không được tạo
- field bị normalize sai
- recurrence bị mất
- deadline sai timezone
- write bị ghi vào calendar khác
- một phần bulk action thất bại

---

# Third Core Principle

**READ BACK AFTER WRITE.**

Default mutation lifecycle:

```text
WRITE
→ CAPTURE ID
→ READ BACK
→ COMPARE
→ VERIFY
```

---

# Fourth Core Principle

```text
NO READ-BACK
→ NO STRONG SUCCESS CLAIM
```

Nếu provider không cho read-back:

status tối đa có thể là:

```text
EXECUTED_UNVERIFIED
```

không:

```text
VERIFIED
```

---

# Fifth Core Principle

**VERIFY THE USER'S INTENT, NOT ONLY THE API PAYLOAD.**

Ví dụ user yêu cầu:

```text
"Dời meeting sang 20:00."
```

Expected business outcome:

```text
meeting.start = 20:00 local timezone
```

Không chỉ verify:

```text
API request sent with start = some UTC value
```

---

# When to Use This Skill

Verification Skill phải dùng sau các mutation như:

- create task
- update task
- complete task
- delete/cancel task
- create calendar event
- update event
- move event
- delete event
- recurring event mutation
- create reminder
- update reminder
- cancel reminder
- snooze reminder
- write memory
- update memory
- delete memory
- office workflow mutation
- bulk create
- bulk update
- bulk delete
- external API write
- send invitation
- create automation
- modify workflow
- overwrite/edit file
- write structured data
- provider action có side effect

---

# Usually Not Required For

Pure read-only operations:

```text
read
search
summarize
analyze
retrieve
calculate
```

Không cần full post-write verification.

Nhưng read result vẫn có thể có:

```text
data validation
```

ở domain khác.

---

# Verification Capabilities

Skill phải hỗ trợ ít nhất:

```text
VERIFY_CREATE
VERIFY_UPDATE
VERIFY_DELETE
VERIFY_COMPLETE
VERIFY_CANCEL

VERIFY_BULK_ACTION

VERIFY_RESOURCE_ID
VERIFY_FIELDS
VERIFY_STATUS

VERIFY_RELATIONSHIPS
VERIFY_LINKED_RESOURCES

VERIFY_NO_DUPLICATE

VERIFY_SIDE_EFFECT

VERIFY_RECURRENCE

VERIFY_PERMISSION_EFFECT

VERIFY_PARTIAL_SUCCESS

VERIFY_EXTERNAL_ACTION

COMPARE_EXPECTED_ACTUAL

DETECT_MISMATCH
DETECT_UNVERIFIED_STATE
```

---

# Verification Status

Chuẩn hóa:

```text
VERIFIED
PARTIAL
MISMATCH
FAILED
NOT_FOUND
UNVERIFIED
UNKNOWN
```

---

# VERIFIED

Expected và actual match ở các critical fields.

---

# PARTIAL

Một phần action đúng, một phần không.

Ví dụ:

```text
10 tasks requested
8 created correctly
2 failed
```

---

# MISMATCH

Resource tồn tại nhưng khác expected.

Ví dụ:

```text
Expected: deadline 20 Aug
Actual: deadline 21 Aug
```

---

# FAILED

Execution hoặc verification xác định action không thành công.

---

# NOT_FOUND

Expected resource không tồn tại.

---

# UNVERIFIED

Execution có vẻ đã chạy nhưng hệ thống không thể read-back/check.

---

# UNKNOWN

Không đủ evidence để kết luận.

---

# Verification Types

```text
CREATE_VERIFICATION
UPDATE_VERIFICATION
DELETE_VERIFICATION
STATE_TRANSITION_VERIFICATION
BULK_VERIFICATION
SIDE_EFFECT_VERIFICATION
LINK_VERIFICATION
```

---

# Input Model

```ts
interface VerificationInput {
  action: AgentAction;

  executionResult: ExecutionResult;

  expectedState?: ExpectedState;

  previousState?: unknown;

  verificationPolicy?: VerificationPolicy;
}
```

---

# Expected State

```ts
interface ExpectedState {
  resourceType: string;

  resourceId?: string;

  exists?: boolean;

  status?: string;

  fields?: Record<string, unknown>;

  relationships?: ExpectedRelationship[];

  sideEffects?: ExpectedSideEffect[];
}
```

---

# Verification Result

```ts
interface VerificationResult {
  success: boolean;

  status:
    | "VERIFIED"
    | "PARTIAL"
    | "MISMATCH"
    | "FAILED"
    | "NOT_FOUND"
    | "UNVERIFIED"
    | "UNKNOWN";

  actionId: string;

  resourceId?: string;

  expected?: unknown;

  actual?: unknown;

  fieldResults: FieldVerificationResult[];

  relationshipResults: RelationshipVerificationResult[];

  sideEffectResults: SideEffectVerificationResult[];

  mismatches: VerificationMismatch[];

  warnings: string[];

  retryRecommended: boolean;

  error?: VerificationError;
}
```

---

# Phase 1: Receive Execution Result

Execution Result phải chứa càng nhiều càng tốt:

```text
actionId
provider
operation
resourceId
providerResponse
status
timestamp
```

Ví dụ:

```json
{
  "actionId": "action_123",
  "operation": "task.create",
  "status": "EXECUTED",
  "resourceId": "task_456"
}
```

---

# GATE

Nếu execution chưa xảy ra:

```text
status != EXECUTED
```

không chạy normal verification flow.

Return:

```text
FAILED
```

hoặc trạng thái phù hợp.

---

# Phase 2: Resolve Verification Strategy

Tùy operation.

```text
CREATE
→ verify resource exists + fields

UPDATE
→ verify changed fields

DELETE
→ verify absent/deleted state

COMPLETE
→ verify state transition

BULK
→ verify each resource / aggregate

SEND
→ verify provider acknowledgement/delivery state if available
```

---

# Phase 3: Resolve Resource ID

Ưu tiên:

```text
executionResult.resourceId
provider-generated ID
stable business key
action target ID
```

---

# GATE

Create action không có resource ID:

không tự invent.

Có thể search bằng:

```text
idempotencyKey
deduplicationKey
business key
```

nếu an toàn.

---

# Phase 4: Read Source of Truth

Mỗi domain phải có source-of-truth adapter.

Examples:

```text
Task → Task Repository
Calendar → Calendar Provider
Reminder → Reminder Repository/Scheduler
Memory → Memory Store
File → File Provider
Automation → Workflow Repository
```

---

# Source-of-Truth Principle

```text
Provider / Database Current State
>
Execution Response
>
Conversation
>
Memory
>
Inference
```

---

# GATE

Không verify dynamic resource chỉ bằng conversation state.

---

# Verification Adapter

```ts
interface VerificationAdapter<T> {
  getResource(
    id: string
  ): Promise<T | null>;

  findResource?(
    query: VerificationLookup
  ): Promise<T[]>;

  getRelatedResources?(
    id: string
  ): Promise<unknown[]>;
}
```

---

# Phase 5: Verify Resource Existence

## CREATE

Expected:

```text
exists = true
```

## DELETE

Expected có thể:

```text
exists = false
```

hoặc:

```text
status = DELETED / CANCELLED
```

tùy provider.

---

# Important Rule

Delete verification phải hiểu provider semantics.

Không assume:

```text
GET 404
```

là cách duy nhất chứng minh deletion.

---

# Phase 6: Normalize Expected State

Expected values có thể cần normalize.

Ví dụ:

```text
priority = "high"
```

normalize:

```text
HIGH
```

Date:

```text
20/08/2026
```

→ canonical date.

---

# Phase 7: Normalize Actual State

Provider có thể trả:

```text
2026-08-20T00:00:00.000Z
```

while expected:

```text
2026-08-20
```

Comparison phải semantic.

---

# Normalization Types

```text
DATE
DATETIME
TIMEZONE
ENUM
BOOLEAN
NUMBER
STRING
ARRAY
RECURRENCE
RESOURCE_ID
```

---

# Phase 8: Field-Level Comparison

Không chỉ:

```text
resource exists
→ VERIFIED
```

Phải compare critical fields.

Example Task Create:

```text
title
deadline
priority
status
userId
```

---

# Field Result

```ts
interface FieldVerificationResult {
  field: string;

  expected: unknown;

  actual: unknown;

  status:
    | "MATCH"
    | "MISMATCH"
    | "NOT_CHECKED"
    | "MISSING";

  critical: boolean;
}
```

---

# Phase 9: Critical vs Non-Critical Fields

Không phải field nào khác cũng fail toàn verification.

## Critical

Example:

```text
resource owner
start time
deadline
status
target ID
recurrence
```

## Non-critical

Example:

```text
provider-generated timestamp
whitespace normalization
display formatting
```

---

# GATE

Critical mismatch:

```text
→ MISMATCH
```

---

# Phase 10: Verify CREATE

Expected pipeline:

```text
create
→ resource ID
→ GET resource
→ exists?
→ critical fields match?
→ ownership correct?
→ duplicate check?
→ VERIFIED
```

---

# Example

Expected:

```json
{
  "title": "Nộp báo cáo",
  "deadline": "2026-08-20",
  "priority": "HIGH"
}
```

Actual:

```json
{
  "title": "Nộp báo cáo",
  "deadline": "2026-08-20",
  "priority": "HIGH"
}
```

→ VERIFIED.

---

# Phase 11: Verify UPDATE

Update phải compare requested patch.

User:

```text
"Đổi deadline sang 20/08."
```

Only required comparison:

```text
deadline
```

Không fail vì:

```text
updatedAt changed
```

---

# Update Verification

```text
Previous State
+
Requested Patch
→ Expected State
```

Then compare with actual.

---

# Phase 12: Preserve Unchanged Fields

Important update verification:

User chỉ thay deadline.

Actual provider vô tình làm mất description.

Even if deadline correct:

```text
unexpected mutation
```

must be detected if policy checks protected fields.

---

# Protected Fields

Could include:

```text
owner
title
description
dependencies
recurrence
attendees
```

depending action.

---

# Phase 13: Verify DELETE

Possible strategies:

```text
GET resource → null
```

or:

```text
status == DELETED
```

or:

```text
status == CANCELLED
```

depending provider/domain.

---

# Delete Verification Must Check Target ID

Không:

```text
some task disappeared
→ verified
```

Phải exact target.

---

# Phase 14: Verify State Transition

For:

```text
COMPLETE_TASK
PAUSE_REMINDER
RESUME_REMINDER
CANCEL_EVENT
ARCHIVE_RESOURCE
```

Example:

```text
expected status = COMPLETED
actual status = COMPLETED
```

---

# Phase 15: Verify Calendar Event

Critical fields:

```text
eventId
calendarId
title
start
end
timezone
recurrence
status
attendees if relevant
```

---

# Calendar Example

User:

```text
"Dời meeting sang 20:00."
```

Expected:

```text
start local = 20:00
```

Actual provider:

```text
13:00 UTC
```

If timezone is Asia/Ho_Chi_Minh:

```text
20:00 local
```

→ MATCH.

---

# Important Rule

Compare absolute instant AND intended local semantics where relevant.

---

# Phase 16: Verify Calendar Recurrence

Recurring event verification must check:

```text
frequency
interval
daysOfWeek
until
count
scope
```

User requested:

```text
every Monday
```

Actual:

```text
every weekday
```

→ MISMATCH.

---

# Phase 17: Verify Recurrence Scope

If user changed only:

```text
THIS_OCCURRENCE
```

verify series was not unintentionally modified.

---

# Phase 18: Verify Task

Critical depending action:

```text
taskId
userId
title
status
deadline
priority
progress
dependencies
```

---

# Phase 19: Verify Task Completion

Expected:

```text
status = COMPLETED
```

Optional:

```text
completedAt != null
```

But do not require provider-generated exact completedAt unless policy says so.

---

# Phase 20: Verify Reminder

Check:

```text
reminderId
status
trigger
timezone
recurrence
nextTriggerAt
linked resource
scheduler state
```

---

# Important Reminder Verification

Reminder DB saved:

```text
ACTIVE
```

but scheduler job missing.

Should not necessarily be:

```text
VERIFIED
```

Possible:

```text
PARTIAL
```

or:

```text
MISMATCH
```

depending architecture.

---

# Phase 21: Verify Memory

For create/update:

```text
memoryId
type
key
normalized value
scope
status
```

For forget:

ensure target memory no longer ACTIVE/retrievable.

---

# Memory Example

User:

```text
"Hãy nhớ tôi thích học buổi sáng."
```

Expected:

```text
preferredStudyPeriod = morning
```

If existing conflicting:

```text
evening = ACTIVE
```

after update, verification should detect unresolved conflict.

---

# Phase 22: Verify Linked Resources

Example:

Task created and Calendar event linked.

Expected:

```text
task.calendarEventId == eventId
event.sourceTaskId == taskId
```

if architecture requires bidirectional linkage.

---

# Link Verification Result

```ts
interface RelationshipVerificationResult {
  relationship: string;

  expected: unknown;

  actual: unknown;

  status:
    | "MATCH"
    | "MISMATCH"
    | "MISSING";
}
```

---

# Phase 23: Verify Side Effects

Some actions include external effects:

```text
invitation sent
notification scheduled
email queued
workflow registered
```

Need separate side-effect state.

---

# Important Rule

```text
RESOURCE WRITE VERIFIED
≠
SIDE EFFECT VERIFIED
```

Example:

Calendar event created, attendee invitation failed.

Result:

```text
PARTIAL
```

---

# Side Effect Status

```text
NOT_REQUESTED
PENDING
VERIFIED
FAILED
UNKNOWN
```

---

# Phase 24: Verify Duplicate Absence

After CREATE:

check logical duplicate when practical.

Especially after timeout/retry.

Expected:

```text
1 logical resource
```

Actual:

```text
2 identical resources
```

→ verification failure / duplicate anomaly.

---

# Duplicate Verification Key

Use:

```text
deduplicationKey
businessKey
stable fields
```

depending domain.

---

# Phase 25: Verify Idempotency

Same action retried:

Expected:

```text
one logical outcome
```

Not:

```text
one outcome per retry
```

---

# Phase 26: Verify Bulk Actions

Never represent bulk action as one boolean only.

Example:

```text
requested = 20
```

Verify:

```text
resource_1 → VERIFIED
resource_2 → VERIFIED
...
resource_19 → FAILED
resource_20 → DUPLICATE/SKIPPED
```

---

# Bulk Result

```ts
interface BulkVerificationResult {
  requested: number;

  verified: number;

  mismatched: number;

  failed: number;

  skipped: number;

  unknown: number;

  resources: ResourceVerificationResult[];
}
```

---

# Bulk Overall Status

Example:

```text
20 requested
18 verified
2 failed
```

→ PARTIAL

Not VERIFIED.

---

# Phase 27: Verify Expected Count

Bulk CREATE:

```text
Expected new resources: 15
```

But domain pre-check said:

```text
3 duplicates skipped
```

Then expected created count may be:

```text
12
```

Verification must use **approved execution plan**, not raw user count.

---

# Phase 28: Verify Transactional Group

Some action groups require all-or-nothing.

If transaction policy:

```text
ALL_OR_NOTHING
```

and one write fails:

verification must check rollback happened.

---

# Phase 29: Verify Unexpected Changes

Optional but important for high-risk actions.

Compare:

```text
before
after
```

and identify:

```text
expectedDiff
unexpectedDiff
```

---

# Diff Example

Expected:

```json
{
  "deadline": {
    "from": "2026-08-18",
    "to": "2026-08-20"
  }
}
```

Actual additionally:

```json
{
  "title": {
    "from": "Report",
    "to": null
  }
}
```

→ MISMATCH.

---

# Phase 30: Verification Policy

Not all actions need same depth.

```ts
interface VerificationPolicy {
  level:
    | "BASIC"
    | "STANDARD"
    | "STRICT";

  checkProtectedFields: boolean;

  checkDuplicates: boolean;

  checkSideEffects: boolean;

  checkRelationships: boolean;
}
```

---

# BASIC

Suitable low-risk simple writes.

Check:

```text
exists
target field
```

---

# STANDARD

Default.

Check:

```text
critical fields
ownership
status
duplicate
```

---

# STRICT

For:

```text
destructive
bulk
shared
external
critical workflows
```

Check:

```text
full approved diff
relationships
side effects
unexpected mutations
```

---

# Phase 31: Risk-Based Verification

Safety can provide:

```text
risk = HIGH
```

Then Verification may automatically use:

```text
STRICT
```

---

# Phase 32: Verification Retry

Read-back may fail temporarily.

Example:

```text
write succeeded
provider eventually consistent
first GET returns old value
```

Verification may retry.

---

# Retry Must Be Bounded

```text
max attempts
backoff
timeout
```

Never infinite loops.

---

# Important Rule

Retry **read verification** is safer than retrying mutation.

---

# Phase 33: Eventual Consistency

Providers may require short stabilization.

Possible states:

```text
PENDING_VERIFICATION
```

internally.

But final user-facing response must not call it VERIFIED yet.

---

# Phase 34: Retry Mutation Only When Safe

If action appears missing:

do not immediately re-create.

First check:

```text
resource ID
idempotency key
deduplication key
provider transaction
```

Only retry mutation if executor/safety policy determines safe.

---

# Verification Does Not Own Retry Mutation

Verification may recommend:

```text
retryRecommended = true
```

But execution retry goes through:

```text
Safety
→ Domain Executor
```

again.

---

# Phase 35: Verification of Delete Timeout

Delete request times out.

Before retry:

```text
read target
```

If already deleted:

```text
VERIFIED
```

No retry.

---

# Phase 36: Verification of Create Timeout

Create times out.

Search by:

```text
idempotencyKey
deduplicationKey
unique business key
```

If resource exists correctly:

```text
VERIFIED
```

Do not create another.

---

# Phase 37: Verification Confidence

Can classify:

```text
HIGH
MEDIUM
LOW
```

based on:

```text
direct read-back
source authority
field coverage
side-effect visibility
provider certainty
```

---

# High Confidence

```text
direct source-of-truth read
all critical fields match
```

---

# Medium Confidence

```text
primary resource verified
external delivery pending
```

---

# Low Confidence

```text
only provider acknowledgement
no read-back capability
```

---

# Phase 38: Expected State Generation

Expected state should come from:

```text
approved AgentAction
+
pre-execution state
+
domain normalization
```

Not from LLM reinterpreting the user again after execution.

---

# Important Principle

```text
APPROVED ACTION
= VERIFICATION CONTRACT
```

---

# Phase 39: Verification Contract

Before execution, domain/safety layer may generate:

```json
{
  "verificationContract": {
    "resourceType": "TASK",
    "operation": "UPDATE",
    "expectedFields": {
      "deadline": "2026-08-20"
    },
    "protectedFields": [
      "title",
      "userId"
    ]
  }
}
```

This is strongly recommended.

---

# Phase 40: Verification Contract Interface

```ts
interface VerificationContract {
  actionId: string;

  resourceType: string;

  operation: string;

  expectedExistence?: boolean;

  expectedFields?: Record<string, unknown>;

  protectedFields?: string[];

  expectedRelationships?: ExpectedRelationship[];

  expectedSideEffects?: ExpectedSideEffect[];

  duplicatePolicy?: DuplicateVerificationPolicy;

  verificationLevel:
    | "BASIC"
    | "STANDARD"
    | "STRICT";
}
```

---

# Phase 41: Verification Handoff

Domain Skill:

```text
build action
↓
build verification contract
↓
Safety
↓
Executor
↓
Verification(action + contract)
```

---

# Phase 42: Verification Result to Response Composer

Response Composer must map:

## VERIFIED

```text
Đã cập nhật deadline sang 20/08 và xác minh thành công.
```

## PARTIAL

```text
Đã tạo 8/10 task. 2 task còn lại thất bại nên chưa được xem là hoàn tất.
```

## MISMATCH

```text
Hệ thống đã nhận thao tác nhưng trạng thái thực tế không khớp với yêu cầu.
```

## UNVERIFIED

```text
Thao tác đã được gửi nhưng hiện chưa thể xác minh trạng thái cuối.
```

---

# Phase 43: No False Success Language

If status != VERIFIED:

avoid:

```text
Đã xong hoàn toàn.
Đã tạo thành công.
Đã cập nhật chính xác.
```

unless statement is scoped to verified portion.

---

# Phase 44: Verification + Audit

Audit should receive:

```text
expected
actual
decision
timestamp
```

especially high-risk actions.

---

# Phase 45: Verification + Memory

Do not update long-term memory based only on execution request.

Example:

User:

```text
"Từ giờ tôi làm 9h."
```

Memory update attempted.

Only after memory verification:

```text
MemoryManager may consider state committed.
```

---

# Phase 46: Verification + Context Builder

After verified mutation:

invalidate/rebuild relevant context.

Example:

```text
Task updated
→ Task context cache invalidated
```

---

# Phase 47: Verification + Entity Binding

If newly created resource gets provider ID:

Verification should return stable ID.

Example:

```text
temp action resource
→ task_456
```

Entity binding can update active workflow.

---

# Phase 48: Verification + Planner

Planner should only mark executed action as committed after:

```text
VERIFIED
```

A draft plan step should not become completed because tool was called.

---

# Phase 49: Verification + Safety

Safety may require stricter verification for:

```text
HIGH
CRITICAL
```

actions.

If strict verification impossible:

Safety policy may choose not to allow certain high-risk automation.

---

# Phase 50: Provider-Specific Normalization

Provider adapters may differ.

Calendar provider:

```text
time representation
recurrence representation
cancelled state
```

Task DB:

```text
timestamps
enum values
```

Verification core should not hard-code one provider format.

---

# Architecture

Recommended:

```text
VerificationSkill
      ↓
VerificationStrategyResolver
      ↓
Provider/Domain Adapter
      ↓
Actual State Reader
      ↓
Normalizer
      ↓
State Comparator
      ↓
Relationship Verifier
      ↓
Duplicate Verifier
      ↓
Side Effect Verifier
      ↓
Decision Engine
```

---

# Verification Strategies

```ts
interface VerificationStrategy {
  verify(
    input: VerificationInput
  ): Promise<VerificationResult>;
}
```

Possible implementations:

```text
TaskVerificationStrategy
CalendarVerificationStrategy
ReminderVerificationStrategy
MemoryVerificationStrategy
BulkVerificationStrategy
ExternalActionVerificationStrategy
```

---

# State Comparator

Should perform deterministic comparison whenever possible.

```text
strings
numbers
dates
enums
IDs
arrays
booleans
```

---

# Do Not Use LLM for Basic State Comparison

Bad:

```text
LLM:
"These dates look similar."
```

Good:

```text
normalizedExpected === normalizedActual
```

---

# LLM Responsibilities

LLM may assist with:

```text
semantic text equivalence
interpreting provider descriptions
explaining mismatches
summarizing partial failures
```

but not basic equality checks.

---

# Example Semantic Verification

Expected task title:

```text
Hoàn thành báo cáo Machine Learning
```

Actual:

```text
Báo cáo Machine Learning
```

Whether this is acceptable depends on contract.

Do not automatically treat semantic similarity as exact match for critical user-entered text.

---

# Strict User Text Preservation

If user explicitly provided exact:

```text
title
email
identifier
code
```

Verification may require exact normalized match.

---

# Phase 51: Numeric Verification

Use tolerance only when justified.

Example computed floating metric:

```text
expected 0.333333
actual 0.3333
```

could use tolerance.

But:

```text
task estimate 60 minutes
actual 61
```

should not automatically use arbitrary tolerance.

---

# Phase 52: Array Verification

Need semantics.

Attendees:

```text
order may not matter
```

Checklist:

```text
order may matter
```

Verification contract/domain defines.

---

# Phase 53: Date Verification

Must distinguish:

```text
DATE
DATETIME
FLOATING_LOCAL_TIME
ABSOLUTE_INSTANT
```

A calendar 08:00 local must not be verified only by comparing date string.

---

# Phase 54: Status Verification

Map provider states carefully.

Example:

```text
deleted
cancelled
archived
```

are not equivalent by default.

---

# Phase 55: Soft Delete Verification

Expected:

```text
status = DELETED
deletedAt != null
```

not:

```text
resource missing
```

if provider uses soft delete.

---

# Phase 56: Permission/Ownership Verification

For created resources, verify:

```text
userId / ownerId
workspaceId
calendarId
```

A resource created for wrong user/workspace is critical failure.

---

# Phase 57: Destination Verification

Example:

```text
Create event in Work Calendar
```

Event exists but in Personal Calendar.

→ MISMATCH.

---

# Phase 58: Side Effect Destination

Send/invite operations must verify:

```text
correct recipient
correct resource
```

if provider exposes enough information.

---

# Phase 59: Partial Side Effect

Event created correctly.

3 attendees requested:

```text
2 invited
1 failed
```

Overall:

```text
PARTIAL
```

---

# Phase 60: Deliver

Verification is usually an internal skill.

Default internal output:

```json
{
  "skill": "verification",

  "actionId": "action_123",

  "status": "VERIFIED",

  "resourceId": "task_456",

  "checks": {
    "existence": "MATCH",
    "fields": "MATCH",
    "relationships": "MATCH",
    "duplicates": "NONE",
    "sideEffects": "NOT_REQUESTED"
  },

  "mismatches": [],

  "retryRecommended": false
}
```

---

# Input Schema

```json
{
  "action": {
    "id": "",
    "type": "",
    "targetId": null,
    "payload": {}
  },

  "executionResult": {
    "status": "",
    "resourceId": null,
    "providerResponse": null
  },

  "verificationContract": {
    "resourceType": "",
    "operation": "",
    "expectedExistence": null,
    "expectedFields": {},
    "protectedFields": [],
    "verificationLevel": "STANDARD"
  }
}
```

---

# Output Schema

```json
{
  "skill": "verification",

  "actionId": "",

  "status": "",

  "resourceId": null,

  "verificationLevel": "",

  "fieldResults": [],

  "relationshipResults": [],

  "sideEffectResults": [],

  "duplicateCheck": {},

  "mismatches": [],

  "retryRecommended": false,

  "confidence": 0,

  "warnings": []
}
```

---

# Verification Mismatch

```ts
interface VerificationMismatch {
  type:
    | "RESOURCE_NOT_FOUND"
    | "FIELD_MISMATCH"
    | "UNEXPECTED_FIELD_CHANGE"
    | "RELATIONSHIP_MISMATCH"
    | "DUPLICATE_CREATED"
    | "SIDE_EFFECT_FAILED"
    | "WRONG_OWNER"
    | "WRONG_DESTINATION"
    | "STATUS_MISMATCH";

  field?: string;

  expected?: unknown;

  actual?: unknown;

  critical: boolean;

  message: string;
}
```

---

# Error Types

```text
VERIFICATION_INPUT_INVALID

VERIFICATION_CONTRACT_MISSING

RESOURCE_ID_MISSING

RESOURCE_NOT_FOUND

ACTUAL_STATE_UNAVAILABLE

SOURCE_OF_TRUTH_UNAVAILABLE

FIELD_MISMATCH
CRITICAL_FIELD_MISMATCH

UNEXPECTED_FIELD_CHANGE

STATUS_MISMATCH

RELATIONSHIP_MISMATCH

WRONG_OWNER
WRONG_WORKSPACE
WRONG_DESTINATION

DUPLICATE_RESOURCE_CREATED

SIDE_EFFECT_NOT_VERIFIED
SIDE_EFFECT_FAILED

BULK_PARTIAL_SUCCESS

PROVIDER_EVENTUAL_CONSISTENCY

VERIFICATION_TIMEOUT

VERIFICATION_FAILED
UNVERIFIED_RESULT
```

---

# Recovery

## Resource ID Missing

Try safe resolution:

```text
idempotency key
deduplication key
exact business key
```

Do not fuzzy search and declare verified.

---

# Resource Not Found After Create

Possible:

```text
write failed
eventual consistency
wrong destination
```

Retry bounded read-back.

If still missing:

```text
FAILED / NOT_FOUND
```

---

# Old State Returned

If provider eventually consistent:

retry read-only verification within bounded policy.

---

# Critical Field Mismatch

Return:

```text
MISMATCH
```

Do not silently patch automatically unless orchestrator generates a new approved action.

---

# Unexpected Field Changed

High-risk:

return mismatch and include diff.

---

# Duplicate Created

Return:

```text
MISMATCH
```

or appropriate failure.

Do not delete duplicate automatically unless safety authorizes cleanup.

---

# Side Effect Failed

Primary resource success + side effect failure:

```text
PARTIAL
```

---

# Provider Unavailable

Return:

```text
UNVERIFIED
```

Not VERIFIED.

---

# Verification Timeout

Do not retry mutation.

Return unverified/pending according to architecture.

---

# Bulk Partial

Report exact counts.

---

# Retry Recommendation

Possible:

```json
{
  "retryRecommended": true,
  "retryType": "READ_VERIFICATION"
}
```

Avoid:

```text
retry mutation blindly
```

---

# Anti-Patterns

## 1. API Success = Verified

Không.

---

## 2. HTTP 200 = Business Success

Không.

---

## 3. No Read-Back

Không gọi VERIFIED nếu có thể read-back mà không làm.

---

## 4. Resource Exists = Verified

Không đủ.

---

## 5. Verify Wrong Resource

Phải dùng exact ID.

---

## 6. Verify Against Conversation

Không dùng chat làm source-of-truth cho dynamic state.

---

## 7. Ignore Timezone

Không.

---

## 8. Ignore Recurrence

Không.

---

## 9. Ignore Destination

Không.

---

## 10. Ignore Ownership

Không.

---

## 11. Ignore Unexpected Changes

Không với strict/high-risk verification.

---

## 12. Blind Mutation Retry

Không.

---

## 13. Verify Create by Creating Again

Không.

---

## 14. Partial = Full Success

Không.

---

## 15. One Boolean for Bulk

Không.

---

## 16. Retry Forever

Không.

---

## 17. Semantic Similarity for IDs

Không.

---

## 18. LLM Equality Comparison for Structured Fields

Không.

---

## 19. Ignore Duplicate Created by Timeout

Không.

---

## 20. User-Facing Success Before Verification

Không.

---

## 21. Verification Modifies State

Verification mặc định phải READ-ONLY.

---

## 22. Automatically Fix Mismatch

Không bypass Safety.

---

## 23. Verification = Authorization

Không.

Authorization xảy ra trước execution.

---

## 24. Verification = Audit

Không.

Verification determines truth.
Audit records history.

---

# Deterministic Responsibilities

Code nên xử lý:

```text
resource lookup
ID equality
field comparison
enum normalization
date normalization
timezone conversion
numeric comparison
array comparison
duplicate counting
diff generation
bulk counts
status mapping
```

---

# LLM Responsibilities

LLM chỉ nên hỗ trợ:

```text
semantic text interpretation
mismatch explanation
provider message interpretation
human-readable verification summary
```

Không quyết định:

```text
ID match
permission
date equality
number equality
```

---

# Performance

## Verify Only Relevant Fields

Update:

```text
deadline only
```

Không cần compare 100 fields nếu policy STANDARD.

---

# Strict Mode When Needed

High risk:

```text
protected field comparison
relationship checks
side effects
```

---

# Parallel Verification

Independent:

```text
field checks
relationship checks
duplicate checks
side effects
```

có thể chạy song song sau actual resource retrieval.

---

# Batch Read for Bulk

Không:

```text
100 resources
→ 100 slow serial reads
```

nếu provider hỗ trợ batch lookup.

---

# Avoid Repeated Provider Reads

One fresh read can feed multiple checks.

---

# Cache Policy

Verification dynamic state should avoid stale cache.

Prefer:

```text
fresh provider read
```

Cache only when provider guarantees version correctness.

---

# Observability

Log:

```text
requestId
actionId
userId

actionType
resourceType
resourceId

verificationLevel

expectedFieldCount
checkedFieldCount

matchedFields
mismatchedFields

relationshipCheckCount
sideEffectCheckCount

duplicateCount

verificationStatus
verificationConfidence

attemptCount
latency

errorCode
```

Không log unnecessary sensitive payloads.

---

# Audit Record

Recommended:

```json
{
  "actionId": "action_123",
  "resourceId": "task_456",
  "verificationStatus": "VERIFIED",
  "verifiedAt": "",
  "mismatches": []
}
```

---

# Testing

Phải test ít nhất:

## Task Create

Resource exists + fields match.

→ VERIFIED.

---

## Task Create Missing

→ NOT_FOUND / FAILED.

---

## Task Wrong Deadline

→ MISMATCH.

---

## Task Wrong Owner

→ MISMATCH critical.

---

## Task Update

Only intended patch changed.

---

## Task Unexpected Field Loss

→ MISMATCH.

---

## Task Complete

status == COMPLETED.

---

## Calendar Create

Correct:

```text
calendarId
start
end
timezone
```

---

## Calendar Wrong Timezone

Detect mismatch.

---

## Calendar Move

Correct new start.

---

## Calendar Recurrence

Correct rule.

---

## Single Occurrence Mutation

Series untouched.

---

## Calendar Delete

Target no longer active.

---

## Reminder Create

Repository + scheduler both valid.

---

## Reminder Scheduler Missing

→ PARTIAL/MISMATCH.

---

## Reminder Update

nextTrigger correct.

---

## Reminder Cancel

No future active trigger.

---

## Memory Create

Correct normalized value.

---

## Memory Update

Old conflict not active.

---

## Memory Delete

Target no longer retrievable as active.

---

## Create Timeout But Resource Exists

Find by idempotency key.

→ VERIFIED without duplicate retry.

---

## Delete Timeout But Already Deleted

→ VERIFIED.

---

## Duplicate Create After Retry

Detect duplicate.

---

## Bulk 10/10

→ VERIFIED.

---

## Bulk 8/10

→ PARTIAL.

---

## Provider Unavailable During Verification

→ UNVERIFIED.

---

## Eventual Consistency

Bounded read retry succeeds.

---

## Verification Timeout

No mutation retry.

---

## Linked Task + Event

Relationship verified.

---

## Side Effect Failure

Primary resource verified but external effect fails.

→ PARTIAL.

---

## Wrong Workspace

→ MISMATCH.

---

## Wrong Calendar

→ MISMATCH.

---

## Protected Field Changed

Strict verification detects.

---

## Soft Delete

Correctly verify status instead of expecting 404.

---

## Read-Only Verification Behavior

No mutation performed.

---

# Acceptance Criteria

Verification Skill hoàn chỉnh khi có thể:

1. Nhận execution result.
2. Nhận verification contract.
3. Resolve verification strategy.
4. Resolve resource ID.
5. Read source-of-truth.
6. Verify resource existence.
7. Normalize expected state.
8. Normalize actual state.
9. Compare fields deterministically.
10. Support critical fields.
11. Support protected fields.
12. Verify CREATE.
13. Verify UPDATE.
14. Verify DELETE.
15. Verify COMPLETE.
16. Verify CANCEL.
17. Verify PAUSE/RESUME.
18. Verify Calendar events.
19. Verify timezone.
20. Verify recurrence.
21. Verify recurrence scope.
22. Verify Tasks.
23. Verify Reminders.
24. Verify scheduler state.
25. Verify Memory.
26. Verify linked resources.
27. Verify relationships.
28. Verify external side effects.
29. Detect side-effect partial failure.
30. Detect duplicate resources.
31. Verify idempotent outcome.
32. Verify bulk actions.
33. Report exact bulk counts.
34. Support transaction verification.
35. Detect unexpected mutations.
36. Support BASIC verification.
37. Support STANDARD verification.
38. Support STRICT verification.
39. Adapt verification level to risk.
40. Handle eventual consistency.
41. Use bounded read retries.
42. Never blind retry mutations.
43. Handle create timeout.
44. Handle delete timeout.
45. Return verification confidence.
46. Generate verification contract support.
47. Return stable resource IDs.
48. Integrate Task Manager.
49. Integrate Calendar Assistant.
50. Integrate Reminder.
51. Integrate Memory.
52. Integrate Office Admin.
53. Integrate Safety/Confirmation.
54. Integrate Planner.
55. Integrate Context Builder.
56. Integrate Audit.
57. Prevent false success claims.
58. Distinguish PARTIAL from VERIFIED.
59. Distinguish EXECUTED from VERIFIED.
60. Provide observability.
61. Remain read-only by default.

---

# Final Rule

Verification Skill không chỉ phải làm:

```text
Tool success?
→ yes
```

Nó phải vận hành:

```text
Approved Action
      ↓
Verification Contract
      ↓
Execution Result
      ↓
Resource ID
      ↓
Source-of-Truth Read
      ↓
Expected State Normalization
      ↓
Actual State Normalization
      ↓
Existence Check
      ↓
Critical Field Check
      ↓
Protected Field Check
      ↓
Relationship Check
      ↓
Duplicate Check
      ↓
Side Effect Check
      ↓
Bulk / Partial Check
      ↓
Mismatch Detection
      ↓
VERIFIED / PARTIAL / MISMATCH / FAILED / UNVERIFIED
      ↓
Audit
      ↓
Response Composer
```

Luôn tuân thủ:

```text
EXECUTED
≠
VERIFIED
```

```text
HTTP 200
≠
BUSINESS SUCCESS
```

```text
WRITE
→ READ BACK
→ COMPARE
→ VERIFY
```

```text
RESOURCE EXISTS
≠
RESOURCE CORRECT
```

```text
EXPECTED STATE
≠
ACTUAL STATE
→ MISMATCH
```

```text
PRIMARY ACTION SUCCESS
+
SIDE EFFECT FAILURE
→ PARTIAL
```

```text
8 / 10 VERIFIED
≠
FULL SUCCESS
```

```text
TIMEOUT
→ CHECK STATE FIRST
→ DO NOT BLIND RETRY
```

```text
SAME REQUEST RETRY
→ ONE LOGICAL OUTCOME
```

```text
NO SOURCE-OF-TRUTH READ
→ NO VERIFIED CLAIM
```

```text
VERIFICATION
≠
AUTHORIZATION
```

```text
VERIFICATION
≠
MUTATION
```

```text
MISMATCH
→ DO NOT SILENTLY FIX
```

```text
CRITICAL MISMATCH
→ DO NOT CLAIM SUCCESS
```

Mục tiêu cuối cùng:

**Verification Skill phải biến TamCam AI từ một Agent “đã gọi tool” thành một Agent “biết chắc việc đã được thực hiện đúng”. Mọi mutation quan trọng phải có expected state, resource ID, read-back từ source-of-truth và phép so sánh deterministic; chỉ khi trạng thái thực tế khớp với kết quả mong muốn, Agent mới được phép xem hành động là VERIFIED và thông báo thành công cho người dùng.**