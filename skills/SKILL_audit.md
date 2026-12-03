---
name: audit
description: "Ghi nhận và truy vết toàn bộ quyết định, hành động và kết quả quan trọng của TamCam AI theo dạng audit trail có cấu trúc. Skill ghi lại ai yêu cầu hành động, intent nào được hiểu, skill nào được gọi, resource nào bị đọc/thay đổi, Safety/Permission quyết định gì, action nào được execute, Verification kết luận ra sao và lỗi/partial success nào xảy ra. Audit phải hỗ trợ correlation ID, action/workflow trace, before-after metadata có kiểm soát, append-only history, tamper-evidence, redaction dữ liệu nhạy cảm, retention policy, tìm kiếm lịch sử và incident investigation. Audit không được lưu bí mật hoặc toàn bộ nội dung riêng tư nếu không cần thiết và không thay thế Verification, observability hay business database."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: governance-observability
  type: governance-skill
---

# Audit Skill

## Purpose

Audit Skill là **Accountability, Traceability & Action History Layer** của TamCam AI.

Nó trả lời các câu hỏi:

```text
Ai đã yêu cầu hành động?
AI hiểu yêu cầu thành intent gì?
Skill nào được gọi?
Action nào được đề xuất?
Safety cho phép hay từ chối?
User có xác nhận không?
Tool nào đã được execute?
Resource nào bị thay đổi?
Kết quả thực tế là gì?
Verification có thành công không?
Có partial failure không?
Workflow nào gây ra action?
```

Audit không chỉ:

```text
console.log("task created")
```

Mà phải vận hành:

```text
User Request
      ↓
Request Trace
      ↓
Intent Decision
      ↓
Context / Entity Resolution
      ↓
Planner / Skill Decision
      ↓
Safety Decision
      ↓
Confirmation
      ↓
Execution
      ↓
Verification
      ↓
Final Result
      ↓
Audit Trail
```

Mục tiêu:

**Mọi hành động quan trọng của TamCam AI đều phải có thể truy ngược: từ kết quả cuối cùng về đúng request, đúng user, đúng skill, đúng action và đúng resource.**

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

Audit thực tế là **cross-cutting layer**.

Nó có thể nhận event xuyên suốt pipeline:

```text
REQUEST_RECEIVED
INTENT_RESOLVED
ACTION_PROPOSED
SAFETY_DECISION
ACTION_EXECUTED
VERIFICATION_COMPLETED
WORKFLOW_COMPLETED
```

---

# Core Principle

```text
IMPORTANT ACTION
→ AUDITABLE
```

Nếu Agent:

```text
create
update
delete
send
schedule
cancel
bulk modify
```

thì phải có audit record đủ để xác định hành động đã xảy ra như thế nào.

---

# Second Core Principle

```text
AUDIT
≠
DEBUG LOG
```

Debug log có thể:

```text
verbose
temporary
implementation-specific
```

Audit phải:

```text
structured
stable
queryable
security-aware
action-oriented
```

---

# Third Core Principle

```text
AUDIT
≠
VERIFICATION
```

Verification trả lời:

```text
Action có thực hiện đúng không?
```

Audit trả lời:

```text
Chuyện gì đã xảy ra?
Ai/skill nào thực hiện?
Khi nào?
Trên resource nào?
Kết quả là gì?
```

---

# Fourth Core Principle

```text
AUDIT TRAIL
SHOULD BE APPEND-ORIENTED
```

Không âm thầm sửa lịch sử cũ để làm nó trông như chưa từng có lỗi.

Nếu cần correction:

```text
old audit event
+
new correction event
```

---

# Fifth Core Principle

**AUDIT PHẢI GHI ĐỦ — NHƯNG KHÔNG GHI THỪA DỮ LIỆU NHẠY CẢM.**

Không:

```text
store every prompt
store passwords
store access tokens
store full private documents
```

chỉ vì "audit".

---

# Sixth Core Principle

```text
AUDIT HISTORY
≠
SOURCE OF TRUTH FOR CURRENT RESOURCE STATE
```

Audit cho biết:

```text
what happened historically
```

Current Task DB/Calendar/etc. vẫn là:

```text
current source of truth
```

---

# When to Use This Skill

Audit nên ghi event cho:

- user request quan trọng
- intent/action routing
- confirmation
- permission decision
- safety decision
- create resource
- update resource
- delete resource
- cancel resource
- bulk action
- external communication
- workflow activation
- workflow run
- workflow failure
- automatic retry
- verification
- partial success
- permission denied
- duplicate prevented
- security-sensitive attempt
- memory write/delete
- file overwrite/delete/share
- calendar shared mutation
- task mutation
- reminder mutation
- office admin mutation
- automation changes

---

# Read-Only Audit

Không cần audit cực chi tiết cho mọi:

```text
read task
search document
simple chat
```

trừ khi:

```text
security/compliance policy requires
sensitive data accessed
privileged data accessed
```

---

# Audit Categories

Recommended:

```text
REQUEST
INTENT
CONTEXT
ENTITY
PLAN
SAFETY
CONFIRMATION
EXECUTION
VERIFICATION
WORKFLOW
SECURITY
PERMISSION
ERROR
SYSTEM
```

---

# Audit Event Types

```text
REQUEST_RECEIVED

INTENT_RESOLVED
INTENT_AMBIGUOUS

CONTEXT_BUILT
CONTEXT_INSUFFICIENT

ENTITY_RESOLVED
ENTITY_AMBIGUOUS

ACTION_PROPOSED

PERMISSION_GRANTED
PERMISSION_DENIED

SAFETY_AUTHORIZED
SAFETY_BLOCKED

CONFIRMATION_REQUESTED
CONFIRMATION_GRANTED
CONFIRMATION_REJECTED
CONFIRMATION_EXPIRED

ACTION_STARTED
ACTION_EXECUTED
ACTION_FAILED

RESOURCE_CREATED
RESOURCE_UPDATED
RESOURCE_DELETED
RESOURCE_CANCELLED

DUPLICATE_PREVENTED

VERIFICATION_VERIFIED
VERIFICATION_PARTIAL
VERIFICATION_MISMATCH
VERIFICATION_FAILED

WORKFLOW_CREATED
WORKFLOW_UPDATED
WORKFLOW_TRIGGERED
WORKFLOW_COMPLETED
WORKFLOW_FAILED
WORKFLOW_PAUSED

RETRY_ATTEMPTED

SECURITY_POLICY_BLOCK

SYSTEM_ERROR
```

---

# Audit Event Model

```ts
interface AuditEvent {
  id: string;

  timestamp: DateTime;

  eventType: AuditEventType;

  category: AuditCategory;

  actor: AuditActor;

  requestId?: string;

  conversationId?: string;

  traceId?: string;

  workflowId?: string;

  workflowRunId?: string;

  actionId?: string;

  skillId?: string;

  toolId?: string;

  resource?: AuditResource;

  operation?: string;

  risk?: RiskLevel;

  decision?: string;

  status: AuditStatus;

  summary: string;

  details?: AuditDetails;

  verification?: AuditVerification;

  error?: AuditError;

  metadata?: Record<string, unknown>;
}
```

---

# Audit Status

```text
STARTED
SUCCESS
FAILED
PARTIAL
BLOCKED
SKIPPED
UNKNOWN
```

---

# Phase 1: Create Request Trace

Mỗi meaningful user request nên có:

```text
requestId
```

Ví dụ:

```text
req_01J...
```

Request ID phải follow xuyên suốt:

```text
Intent
Context
Planner
Safety
Execution
Verification
Response
```

---

# GATE

Không để một action quan trọng không biết nó thuộc request nào nếu architecture có thể preserve trace.

---

# Phase 2: Correlation / Trace ID

Một request có thể sinh:

```text
5 skill calls
10 tool calls
3 workflow steps
```

Cần:

```text
traceId
```

để group.

---

# Example

```text
requestId = req_123
traceId   = trace_456
```

---

# Trace Structure

```text
Request
 ├ Intent
 ├ Context
 ├ Action 1
 │  ├ Safety
 │  ├ Execute
 │  └ Verification
 └ Action 2
    ├ Safety
    ├ Execute
    └ Verification
```

---

# Phase 3: Identify Actor

Audit phải biết:

```text
who initiated
```

Actor types:

```text
USER
AI_AGENT
WORKFLOW
SYSTEM
ADMIN
EXTERNAL_PROVIDER
```

---

# Actor Model

```ts
interface AuditActor {
  type:
    | "USER"
    | "AI_AGENT"
    | "WORKFLOW"
    | "SYSTEM"
    | "ADMIN"
    | "EXTERNAL_PROVIDER";

  id?: string;

  delegatedBy?: string;
}
```

---

# Example

User manually:

```json
{
  "type": "USER",
  "id": "user_123"
}
```

Workflow:

```json
{
  "type": "WORKFLOW",
  "id": "workflow_456",
  "delegatedBy": "user_123"
}
```

---

# Phase 4: Distinguish Initiator and Executor

Example:

```text
User
→ TamCam AI
→ Workflow
→ Calendar Assistant
→ Google Calendar
```

Different identities:

```text
initiator = USER
orchestrator = AI_AGENT
executor = CALENDAR_TOOL
```

Audit should preserve this relation.

---

# Phase 5: Record Intent Decision

Do not need full hidden reasoning.

Record structured result:

```json
{
  "eventType": "INTENT_RESOLVED",
  "primaryIntent": "CREATE_EVENT",
  "confidence": 0.96
}
```

Do not store private chain-of-thought.

---

# Important Rule

```text
AUDIT DECISION
≠
CHAIN OF THOUGHT
```

Audit should contain:

```text
decision
inputs metadata
output
reason code
```

not hidden reasoning text.

---

# Phase 6: Record Entity Resolution

For mutation:

```text
targetId
entityType
confidence
resolution status
```

Example:

```json
{
  "eventType": "ENTITY_RESOLVED",
  "resourceType": "CALENDAR_EVENT",
  "resourceId": "event_456",
  "confidence": 0.97
}
```

---

# Phase 7: Record Safety Decision

Safety audit should include:

```text
actionId
risk
decision
confirmation required
warnings
```

Example:

```json
{
  "eventType": "SAFETY_AUTHORIZED",
  "actionId": "action_123",
  "risk": "MEDIUM",
  "confirmationRequired": false
}
```

---

# Phase 8: Record Permission Decision

For sensitive mutation:

```json
{
  "eventType": "PERMISSION_GRANTED",
  "resourceId": "task_123",
  "permission": "WRITE"
}
```

If denied:

```json
{
  "eventType": "PERMISSION_DENIED",
  "reasonCode": "RESOURCE_NOT_OWNED"
}
```

---

# Phase 9: Record Confirmation

When confirmation required:

```text
requested
confirmed
rejected
expired
```

---

# Confirmation Audit

```json
{
  "eventType": "CONFIRMATION_GRANTED",
  "confirmationId": "confirm_123",
  "actionId": "action_456",
  "actionHash": "..."
}
```

Do not store confirmation token secret if token is sensitive.

---

# Phase 10: Record Action Start

Before execution:

```json
{
  "eventType": "ACTION_STARTED",
  "actionId": "action_123",
  "operation": "calendar.update",
  "resourceId": "event_456"
}
```

---

# Phase 11: Record Execution Outcome

After tool:

```json
{
  "eventType": "ACTION_EXECUTED",
  "actionId": "action_123",
  "provider": "calendar",
  "providerResourceId": "event_456",
  "status": "SUCCESS"
}
```

---

# Important Rule

Execution audit status must not say:

```text
VERIFIED
```

unless Verification has confirmed separately.

---

# Phase 12: Record Verification

Example:

```json
{
  "eventType": "VERIFICATION_VERIFIED",
  "actionId": "action_123",
  "resourceId": "event_456",
  "status": "VERIFIED"
}
```

Mismatch:

```json
{
  "eventType": "VERIFICATION_MISMATCH",
  "actionId": "action_123",
  "mismatchFields": [
    "startTime"
  ]
}
```

---

# Phase 13: Resource Identification

Resource reference:

```ts
interface AuditResource {
  type: string;

  id?: string;

  parentId?: string;

  workspaceId?: string;

  displayLabel?: string;
}
```

Do not depend on display label as identity.

Use stable ID whenever available.

---

# Phase 14: Operation Identification

Operations:

```text
READ
SEARCH
CREATE
UPDATE
DELETE
CANCEL
COMPLETE
MOVE
SEND
SCHEDULE
PAUSE
RESUME
EXECUTE
```

---

# Phase 15: Before / After State

For mutation audit, storing entire record may expose unnecessary data.

Prefer:

```text
changed fields
```

instead of full object.

---

# Example

Before:

```text
deadline = 18 Aug
```

After:

```text
deadline = 20 Aug
```

Audit:

```json
{
  "changes": [
    {
      "field": "deadline",
      "before": "2026-08-18",
      "after": "2026-08-20"
    }
  ]
}
```

---

# Phase 16: Sensitive Before/After State

For sensitive fields:

do not store raw value.

Can store:

```text
CHANGED
```

or hash/masked value where appropriate.

---

# Example

Email:

```text
ng***@example.com
```

instead of full email if audit does not need full address.

---

# Phase 17: Hashing for Integrity

For large/sensitive payload:

store:

```text
beforeHash
afterHash
```

instead of full data.

Example:

```json
{
  "beforeHash": "sha256:...",
  "afterHash": "sha256:..."
}
```

---

# Important Rule

Hashing is for:

```text
integrity/comparison
```

not encryption.

---

# Phase 18: Append-Only Audit

Existing audit event should not normally be overwritten.

Instead:

```text
EVENT_1
EVENT_2
EVENT_3
```

form chronology.

---

# Correction Example

Bad:

```text
edit old FAILED event into SUCCESS
```

Good:

```text
ACTION_FAILED
RETRY_ATTEMPTED
ACTION_EXECUTED
VERIFICATION_VERIFIED
```

History remains accurate.

---

# Phase 19: Tamper Evidence

If architecture requires stronger audit integrity:

events may include:

```text
eventHash
previousEventHash
```

forming hash chain.

Conceptual:

```text
eventHash =
hash(
  previousEventHash
  +
  canonicalEventPayload
)
```

---

# Important Note

This provides tamper evidence.

It is not automatically equivalent to a full compliance-grade immutable ledger.

---

# Phase 20: Audit Event Sequence

Each trace may have:

```text
sequenceNumber
```

Example:

```text
1 REQUEST_RECEIVED
2 INTENT_RESOLVED
3 ACTION_PROPOSED
4 SAFETY_AUTHORIZED
5 ACTION_EXECUTED
6 VERIFICATION_VERIFIED
```

---

# Phase 21: Timestamp

Use canonical timestamp internally.

Recommended:

```text
UTC timestamp
+
timezone metadata when relevant
```

Do not rely only on natural-language:

```text
"this morning"
```

---

# Phase 22: Audit Data Minimization

Record only information required for:

```text
traceability
security
debugging
accountability
```

Not every input field.

---

# Never Audit Raw Secrets

Never store:

```text
password
API key
access token
refresh token
session cookie
private encryption key
```

---

# Phase 23: Secret Redaction

Before audit write:

```text
detect secrets
→ redact
```

Example:

```text
Bearer sk-...
```

→

```text
[REDACTED]
```

---

# GATE

Audit writer must apply redaction before persistence.

---

# Phase 24: PII / Sensitive Data Handling

Audit may need resource identity but should minimize PII.

Instead of:

```text
full personal record
```

prefer:

```text
employeeId
resourceId
masked display label
```

---

# Phase 25: Content Logging Policy

Possible levels:

```text
METADATA_ONLY
STRUCTURED_SUMMARY
REDACTED_CONTENT
FULL_CONTENT
```

Default should generally favor:

```text
METADATA_ONLY
or
STRUCTURED_SUMMARY
```

Full content only when necessary and policy permits.

---

# Phase 26: Request Auditing

For request event, avoid storing raw user prompt by default if unnecessary.

Can store:

```json
{
  "intent": "DELETE_TASK",
  "resourceType": "TASK",
  "requestSummary": "Delete selected task"
}
```

---

# Phase 27: Error Auditing

Record:

```text
error code
provider
step
action
retryable?
```

Not raw stack trace in user-facing audit trail.

---

# Internal Debug Logs vs Audit

Internal debugging may store:

```text
stack trace
function names
```

Audit usually stores:

```text
ERROR_CODE
ACTION_ID
RESOURCE_ID
```

---

# Phase 28: Partial Success

Example:

```text
Create 10 tasks
```

Result:

```text
8 verified
1 duplicate skipped
1 failed
```

Audit must preserve counts.

```json
{
  "eventType": "VERIFICATION_PARTIAL",
  "requested": 10,
  "verified": 8,
  "skipped": 1,
  "failed": 1
}
```

---

# Phase 29: Bulk Action Audit

Do not necessarily create one gigantic event containing thousands of objects.

Recommended:

```text
Bulk Parent Event
      ↓
Child Action Events
```

---

# Example

```text
bulkActionId = bulk_123
```

Parent:

```text
requested = 100
```

Children:

```text
action_1
action_2
...
```

---

# Phase 30: Workflow Audit

Workflow should log:

```text
workflowId
workflowVersion
runId
trigger
stepId
step status
verification result
```

---

# Workflow Trace

```text
Workflow Triggered
      ↓
Run Created
      ↓
Step A
      ↓
Step B
      ↓
Step C
      ↓
Run Completed
```

---

# Phase 31: Trigger Audit

Store:

```text
trigger type
trigger occurrence
event origin
```

Example:

```json
{
  "triggerType": "SCHEDULE",
  "scheduledAt": "2026-08-14T10:00:00Z"
}
```

---

# Phase 32: Automatic vs Manual Actions

Must distinguish:

```text
USER_DIRECT
WORKFLOW_AUTOMATIC
SYSTEM_RECOVERY
ADMIN
```

---

# Phase 33: Retry Audit

Every mutation retry should be traceable.

```json
{
  "eventType": "RETRY_ATTEMPTED",
  "actionId": "action_123",
  "attempt": 2,
  "reason": "PROVIDER_TIMEOUT"
}
```

---

# Important Rule

If retry avoided because resource already exists:

record:

```text
DUPLICATE_PREVENTED
```

or equivalent.

---

# Phase 34: Duplicate Prevention Audit

Example:

```json
{
  "eventType": "DUPLICATE_PREVENTED",
  "operation": "reminder.create",
  "existingResourceId": "reminder_123"
}
```

Useful for debugging why nothing new was created.

---

# Phase 35: Safety Block Audit

Example:

```json
{
  "eventType": "SAFETY_BLOCKED",
  "reasonCode": "AMBIGUOUS_TARGET",
  "risk": "HIGH"
}
```

Do not treat blocked action as failure of Safety.

Safety did its job successfully.

---

# Phase 36: Permission Denied Audit

Important for security monitoring.

Store:

```text
actor
resource
requested permission
decision
```

Do not expose unauthorized resource details in user-visible audit.

---

# Phase 37: Cross-User Access Attempt

If user A action targets user B private resource:

record security event:

```text
CROSS_USER_ACCESS_BLOCKED
```

with minimal necessary metadata.

---

# Phase 38: Prompt Injection / Unsafe Instruction Audit

If document content tries to:

```text
ignore policy
execute tool
delete resource
```

and safety blocks it:

Audit may record:

```text
SECURITY_POLICY_BLOCK
```

Do not necessarily persist malicious raw content.

---

# Phase 39: Audit Retrieval

Audit Skill should support:

```text
LIST_AUDIT
SEARCH_AUDIT
GET_ACTION_TRACE
GET_RESOURCE_HISTORY
GET_WORKFLOW_HISTORY
GET_FAILED_ACTIONS
GET_SECURITY_EVENTS
```

---

# Example Queries

```text
"Vì sao task này bị xóa?"
```

```text
"AI đã làm gì với lịch hôm qua?"
```

```text
"Workflow nào tạo reminder này?"
```

```text
"Cho tôi xem các action thất bại hôm nay."
```

---

# Phase 40: Resource History

Query:

```text
resourceId = task_123
```

Can return:

```text
CREATED
UPDATED deadline
UPDATED status
COMPLETED
```

---

# Resource History Must Not Replace Current State

If user asks:

```text
"Task hiện tại là gì?"
```

→ Task DB.

If user asks:

```text
"Task đã thay đổi thế nào?"
```

→ Audit.

---

# Phase 41: Action Trace

Given:

```text
actionId
```

return:

```text
request
safety
confirmation
execution
verification
```

---

# Phase 42: Workflow Trace

Given:

```text
workflowRunId
```

return step hierarchy.

---

# Phase 43: Search Filters

Support:

```text
userId
eventType
category
resourceType
resourceId
actionId
workflowId
status
dateRange
risk
skill
tool
```

---

# Phase 44: Date Range Filtering

Do not scan full audit history for:

```text
"today"
```

Use indexed timestamps.

---

# Phase 45: Audit Retention

Audit data should have retention policy.

Different classes may have different retention.

Example categories:

```text
SECURITY
MUTATION
READ_ACCESS
DEBUG_SUPPORT
```

Do not hard-code one retention duration for all deployments.

---

# Retention Model

```ts
interface AuditRetentionPolicy {
  category: AuditCategory;

  retentionDays?: number;

  archiveAfterDays?: number;

  deletionPolicy:
    | "DELETE"
    | "ARCHIVE"
    | "ANONYMIZE";
}
```

---

# Phase 46: Legal/Product Policy

Audit Skill itself should not invent compliance requirements.

Retention and immutable storage should be configured based on:

```text
product policy
organization policy
applicable requirements
```

---

# Phase 47: User Deletion vs Audit

User may delete a task.

Audit record of deletion may still need to remain according to system policy.

But audit should minimize the deleted resource's raw personal data.

---

# Phase 48: Audit Redaction / Anonymization

When policy requires:

```text
user data removal
```

audit may need:

```text
anonymized actor ID
hashed ID
metadata-only record
```

instead of retaining raw PII.

---

# Phase 49: Audit Access Control

Not every user should read all audit events.

Possible roles:

```text
USER
WORKSPACE_ADMIN
SYSTEM_ADMIN
SECURITY_REVIEWER
```

---

# GATE

Audit query must itself pass authorization.

---

# Important Rule

```text
AUDIT LOG EXISTS
≠
EVERY USER CAN READ IT
```

---

# Phase 50: User-Facing Audit

Normal user may see:

```text
Created task
Updated deadline
Cancelled reminder
```

without internal infrastructure details.

---

# Internal Audit

Can include:

```text
actionId
skillId
toolId
verification
```

---

# Phase 51: Audit Detail Levels

```text
USER
ADMIN
ENGINEERING
SECURITY
```

Different views can be derived from same safe structured events.

---

# Phase 52: Audit Event Integrity

Audit writer should validate event schema before persistence.

Do not allow arbitrary tool output to become audit event without normalization.

---

# Audit Write Pipeline

```text
Raw Event
 ↓
Schema Validation
 ↓
Sensitive Data Redaction
 ↓
Canonicalization
 ↓
Integrity Metadata
 ↓
Persist
```

---

# Phase 53: Canonicalization

For integrity/hash:

stable field ordering and format may be required.

Especially:

```text
timestamps
numbers
IDs
```

---

# Phase 54: Audit Writer Interface

```ts
interface AuditWriter {
  append(
    event: AuditEventInput
  ): Promise<AuditWriteResult>;

  appendBatch?(
    events: AuditEventInput[]
  ): Promise<AuditWriteResult[]>;

  search(
    query: AuditQuery
  ): Promise<AuditEvent[]>;

  getTrace(
    traceId: string
  ): Promise<AuditEvent[]>;
}
```

---

# Phase 55: Audit Write Failure

Audit failure handling depends on action risk.

For low-risk action:

may continue but flag:

```text
AUDIT_DEGRADED
```

For critical/high-compliance action:

policy may require:

```text
FAIL_CLOSED
```

and block execution if audit cannot be written.

---

# Important Principle

Audit policy must be explicit.

Do not universally assume:

```text
audit unavailable
→ always stop everything
```

nor:

```text
audit unavailable
→ always ignore
```

---

# Audit Failure Modes

```text
FAIL_OPEN
FAIL_CLOSED
DEGRADED
```

configured by action/policy.

---

# Phase 56: Pre-Action Audit

For high-risk actions:

may write:

```text
ACTION_STARTED
```

before mutation.

Then:

```text
ACTION_EXECUTED
VERIFICATION...
```

This helps trace crashes between execution phases.

---

# Phase 57: Crash Recovery

If audit shows:

```text
ACTION_STARTED
```

but no:

```text
ACTION_EXECUTED
```

system can investigate.

Do not assume action never occurred.

Need provider verification.

---

# Phase 58: Incomplete Trace Detection

Audit system can detect:

```text
ACTION_STARTED
without terminal event
```

possible:

```text
INCOMPLETE_TRACE
```

---

# Phase 59: Audit Health Monitoring

Track:

```text
write failures
queue lag
storage unavailable
redaction errors
schema rejection
```

---

# Phase 60: Audit Queue

For performance:

```text
Agent
→ Audit Queue
→ Audit Writer
```

may be appropriate.

But high-risk pre-action audit may require synchronous persistence based on policy.

---

# Phase 61: Ordering

Distributed systems may deliver events out of order.

Use:

```text
timestamp
sequence
traceId
```

to reconstruct.

---

# Phase 62: Idempotent Audit Writes

Retrying audit event should not create unintended duplicate records.

Can use:

```text
eventId
```

as idempotency key.

---

# Phase 63: Duplicate Audit Event

If same:

```text
eventId
```

received twice:

```text
one logical audit event
```

---

# Phase 64: Audit Event Immutability

Event body should not be modified after accepted.

If enrichment required:

append:

```text
AUDIT_EVENT_ENRICHED
```

or maintain separate metadata store according to architecture.

---

# Phase 65: Audit and Verification Contract

Verification contract may be referenced by:

```text
verificationContractId
```

rather than storing full expected payload if sensitive.

---

# Phase 66: Audit and Safety Confirmation

Audit should connect:

```text
confirmationId
actionId
```

so it is possible to prove which exact action was confirmed.

---

# Phase 67: Audit and Entity Resolution

Record:

```text
resolved resource ID
```

not just:

```text
"task đó"
```

for mutations.

---

# Phase 68: Audit and Context Builder

Avoid storing full AgentContext.

Store:

```text
contextSources
contextVersion/hash
critical source IDs
```

where useful.

---

# Example

```json
{
  "contextHash": "sha256:...",
  "sources": [
    "TASK_DB",
    "CALENDAR"
  ]
}
```

---

# Phase 69: Audit and Intent Understanding

Store:

```text
intent names
confidence
ambiguity flags
```

not internal hidden reasoning.

---

# Phase 70: Audit and Workflow Automation

Each WorkflowRun should reference:

```text
workflowVersion
```

so later changes to workflow do not change history.

---

# Phase 71: Audit and Memory

Memory history may record:

```text
memory created
updated
forgotten
```

without logging sensitive raw value unnecessarily.

---

# Phase 72: Audit and RAG

Normally no need to audit every retrieved chunk.

For sensitive policy decisions, may record:

```text
document IDs
evidence IDs
```

without duplicating document content.

---

# Phase 73: Audit and Data Analyst

Read-only analysis usually needs standard telemetry, not detailed mutation audit.

But:

```text
dataset overwritten
rows deleted
exported data
```

should be audited.

---

# Phase 74: Audit and File Operations

For:

```text
rename
move
delete
share
overwrite
```

record:

```text
fileId
operation
destination
verification
```

---

# Phase 75: Audit and External Communication

For send actions:

record:

```text
channel
recipient resource ID
message/draft ID
delivery status
```

Avoid full content if unnecessary.

---

# Phase 76: Audit Summary

Audit Skill may produce human-readable summaries.

Example:

```text
14/08 17:42
Bạn yêu cầu dời "Họp team" từ 14:00 sang 16:00.
TamCam AI đã cập nhật event event_123 và xác minh giờ mới thành công.
```

---

# Phase 77: Incident Investigation

Given problematic resource:

```text
event_123
```

Audit can reconstruct:

```text
who
when
request
action
confirmation
provider result
verification
```

---

# Incident Report Structure

```text
Incident
↓
Affected Resources
↓
Timeline
↓
Actions
↓
Failures
↓
Verification Results
↓
Recovery Actions
```

---

# Phase 78: Do Not Fabricate Missing Audit Events

If history is incomplete:

say:

```text
Audit trail không đủ để xác định...
```

Do not reconstruct missing history from assumptions.

---

# Phase 79: Audit Event Severity

Can use:

```text
INFO
NOTICE
WARNING
ERROR
SECURITY
```

Separate from action risk.

---

# Example

Safety correctly blocks high-risk action:

```text
actionRisk = HIGH
auditSeverity = NOTICE
```

not necessarily ERROR.

---

# Phase 80: Audit Deliver

Default Audit Skill is internal.

Output example:

```json
{
  "skill": "audit",

  "eventId": "audit_123",

  "eventType": "VERIFICATION_VERIFIED",

  "traceId": "trace_456",

  "actionId": "action_789",

  "resource": {
    "type": "TASK",
    "id": "task_123"
  },

  "status": "SUCCESS"
}
```

---

# Audit Query Input

```json
{
  "userId": "",

  "query": {
    "traceId": null,
    "actionId": null,
    "workflowId": null,
    "resourceId": null,
    "eventTypes": [],
    "dateRange": null,
    "status": null
  }
}
```

---

# Audit Query Output

```json
{
  "skill": "audit",

  "events": [],

  "count": 0,

  "timeline": [],

  "warnings": []
}
```

---

# Audit Event Input Schema

```json
{
  "eventType": "",

  "category": "",

  "actor": {
    "type": "",
    "id": null
  },

  "requestId": null,
  "traceId": null,
  "actionId": null,
  "workflowId": null,

  "skillId": null,
  "toolId": null,

  "resource": {
    "type": null,
    "id": null
  },

  "operation": null,

  "risk": null,

  "status": "",

  "summary": "",

  "details": {}
}
```

---

# Audit Detail Model

```ts
interface AuditDetails {
  changes?: AuditChange[];

  reasonCodes?: string[];

  counts?: {
    requested?: number;
    succeeded?: number;
    failed?: number;
    skipped?: number;
  };

  contextHash?: string;

  idempotencyKeyHash?: string;

  provider?: string;
}
```

---

# Audit Change

```ts
interface AuditChange {
  field: string;

  before?: unknown;

  after?: unknown;

  redacted?: boolean;
}
```

---

# Audit Verification

```ts
interface AuditVerification {
  status:
    | "VERIFIED"
    | "PARTIAL"
    | "MISMATCH"
    | "FAILED"
    | "UNVERIFIED";

  verifiedAt?: DateTime;

  mismatchFields?: string[];
}
```

---

# Error Types

```text
AUDIT_EVENT_INVALID

AUDIT_WRITE_FAILED
AUDIT_STORAGE_UNAVAILABLE

AUDIT_REDACTION_FAILED

AUDIT_PERMISSION_DENIED

AUDIT_EVENT_NOT_FOUND
AUDIT_TRACE_NOT_FOUND

AUDIT_QUERY_INVALID

AUDIT_INTEGRITY_CHECK_FAILED

AUDIT_DUPLICATE_EVENT

AUDIT_RETENTION_POLICY_INVALID

AUDIT_PARTIAL_WRITE

AUDIT_QUEUE_UNAVAILABLE

AUDIT_TIMEOUT
```

---

# Recovery

## Audit Write Failed

Apply configured:

```text
FAIL_OPEN
FAIL_CLOSED
DEGRADED
```

based on action risk/policy.

---

# Redaction Failed

Do not persist potentially sensitive raw event.

Prefer:

```text
reject audit write
```

over leaking secrets.

---

# Audit Storage Unavailable

For low-risk:

could continue in degraded mode if policy allows.

For critical actions:

policy may block.

---

# Duplicate Event

Use:

```text
eventId
```

to deduplicate.

---

# Integrity Failure

Flag:

```text
AUDIT_INTEGRITY_CHECK_FAILED
```

Do not silently rewrite chain.

---

# Missing Trace

Return:

```text
AUDIT_TRACE_NOT_FOUND
```

Do not fabricate timeline.

---

# Partial Audit Batch

Record which events persisted.

Do not claim entire batch written.

---

# Anti-Patterns

## 1. Audit = Console Log

Không.

---

## 2. Store Everything

Không.

---

## 3. Store Passwords/Tokens

Tuyệt đối không.

---

## 4. Store Entire Document Content

Không mặc định.

---

## 5. Store Hidden Chain-of-Thought

Không.

---

## 6. Audit Replaces Verification

Không.

---

## 7. Audit Replaces Business DB

Không.

---

## 8. Modify Historical Audit Event

Không mặc định.

---

## 9. Delete Failed Events to Clean History

Không.

---

## 10. Record Only Successful Actions

Không.

Failures/blocks rất quan trọng.

---

## 11. No Correlation ID

Không với multi-step Agent.

---

## 12. No Action ID

Không với mutation.

---

## 13. Resource Name Without Resource ID

Không khi stable ID available.

---

## 14. Confirmation Without Action Link

Không.

---

## 15. Log Full Context

Không.

---

## 16. Cross-User Audit Access

Không.

---

## 17. Audit Authorization Ignored

Không.

---

## 18. Raw Provider Response Stored Blindly

Không.

Provider payload có thể chứa:

```text
tokens
PII
metadata unnecessary
```

---

## 19. Partial Success Logged as Success

Không.

---

## 20. Workflow Run Without Version

Không.

---

## 21. Retry Without Attempt Record

Không.

---

## 22. Audit Event Duplication

Không.

---

## 23. Timestamp Without Timezone Semantics

Không khi human display cần local time.

---

## 24. Audit Event as Current Truth

Không.

---

## 25. Guess Missing History

Không.

---

# Deterministic Responsibilities

Code nên xử lý:

```text
event ID generation
timestamps
schema validation
redaction rules
resource IDs
trace correlation
sequence numbers
hashing
hash chain
retention
query filters
access control
deduplication
```

---

# LLM Responsibilities

LLM phù hợp cho:

```text
human-readable summaries
incident timeline summaries
semantic audit search assistance
safe explanation of decisions
```

LLM không nên quyết định:

```text
event integrity
permission
hash validity
retention enforcement
exact resource identity
```

---

# Performance

## Async Audit Where Safe

For low-risk telemetry:

```text
Agent
→ Audit Queue
→ Writer
```

---

# Synchronous Audit Where Required

For high-risk action:

```text
pre-action audit
```

may require synchronous success depending policy.

---

# Batch Writes

Workflow can batch non-critical events where safe.

---

# Indexed Fields

Index:

```text
timestamp
userId
traceId
requestId
actionId
workflowId
resourceId
eventType
status
```

---

# Avoid Full-Text Search of Sensitive Payload

Prefer metadata indexes and structured summaries.

---

# Archive Old Events

According to retention policy.

---

# Observability

Audit system itself needs monitoring:

```text
auditWriteLatency
auditWriteFailures
queueDepth
redactionFailures
integrityFailures
storageUsage
queryLatency
```

---

# Important Distinction

```text
AUDIT
= what happened

OBSERVABILITY
= how the system is behaving
```

---

# Testing

Phải test ít nhất:

## Task Create

Expected events:

```text
ACTION_STARTED
ACTION_EXECUTED
VERIFICATION_VERIFIED
```

---

## Task Update

Changed fields recorded correctly.

---

## Task Delete

Exact resource ID recorded.

---

## Calendar Update

Old/new time stored safely.

---

## Reminder Create

Reminder + scheduler verification trace.

---

## Memory Forget

Correct memory ID, no unnecessary raw value.

---

## Duplicate Prevention

```text
DUPLICATE_PREVENTED
```

recorded.

---

## Permission Denied

Security-safe audit event.

---

## Safety Block

Correct reason code.

---

## Confirmation Required

Request + confirmation linked to exact action.

---

## Confirmation Rejected

No execution event afterward.

---

## Confirmation Expired

Correct audit.

---

## Verification Mismatch

Do not record final action as verified.

---

## Partial Bulk

Exact counts.

---

## Workflow Run

Workflow version + run ID + steps.

---

## Workflow Step Failure

Trace still reconstructable.

---

## Retry

Attempt number preserved.

---

## Crash Between Start/Finish

Incomplete trace detectable.

---

## Secret in Provider Response

Must redact.

---

## Token in Payload

Must not persist raw token.

---

## PII Redaction

Correct policy applied.

---

## Cross-User Audit Query

Denied.

---

## Audit Event Duplicate

Idempotent.

---

## Tampered Hash Chain

Integrity check fails.

---

## Audit Storage Failure

Correct FAIL_OPEN/FAIL_CLOSED behavior.

---

## Retention

Expired records handled according to policy.

---

## Audit Search

Find by:

```text
resourceId
actionId
workflowId
date
```

---

## Resource History

Correct chronological timeline.

---

## Missing History

No fabricated events.

---

# Acceptance Criteria

Audit Skill hoàn chỉnh khi có thể:

1. Tạo unique audit event IDs.
2. Tạo request IDs.
3. Tạo trace IDs.
4. Correlate multi-step actions.
5. Identify actor.
6. Distinguish initiator and executor.
7. Record Intent result.
8. Record Entity Resolution result.
9. Record Permission decision.
10. Record Safety decision.
11. Record confirmation.
12. Link confirmation to action.
13. Record action start.
14. Record execution.
15. Record verification.
16. Record resource IDs.
17. Record operation types.
18. Record mutation diffs.
19. Support sensitive-field redaction.
20. Support hashes instead of raw payload.
21. Support append-only history.
22. Support tamper evidence.
23. Support sequence numbers.
24. Use canonical timestamps.
25. Minimize PII.
26. Never store secrets.
27. Support metadata-only logging.
28. Record failures.
29. Record partial success.
30. Record bulk action hierarchy.
31. Support Workflow audit.
32. Support workflow versions.
33. Record automatic vs manual origin.
34. Record retries.
35. Record duplicate prevention.
36. Record Safety blocks.
37. Record permission violations.
38. Support security events.
39. Support resource history.
40. Support action trace.
41. Support workflow trace.
42. Support structured searching.
43. Support date range filters.
44. Support retention policies.
45. Support archive/anonymization policies.
46. Support audit access control.
47. Provide user/admin detail levels.
48. Validate audit schema.
49. Redact before persistence.
50. Handle audit write failures.
51. Support FAIL_OPEN/FAIL_CLOSED policies.
52. Detect incomplete traces.
53. Support idempotent audit writes.
54. Prevent duplicate events.
55. Never mutate historical events silently.
56. Integrate Intent Understanding.
57. Integrate Context Builder.
58. Integrate Entity Resolution.
59. Integrate Safety/Confirmation.
60. Integrate Verification.
61. Integrate Task Manager.
62. Integrate Calendar Assistant.
63. Integrate Reminder.
64. Integrate Memory.
65. Integrate Workflow Automation.
66. Integrate Office Admin.
67. Integrate Data Analyst mutations.
68. Integrate file mutations.
69. Never store hidden chain-of-thought.
70. Distinguish Audit from Observability.
71. Distinguish Audit from Verification.
72. Distinguish Audit from source-of-truth database.
73. Support observability of the audit subsystem itself.

---

# Final Rule

Audit Skill không chỉ phải làm:

```text
console.log(action)
```

Nó phải vận hành:

```text
User / Workflow Request
        ↓
Request ID
        ↓
Trace ID
        ↓
Intent Event
        ↓
Entity Resolution Event
        ↓
Action Proposed
        ↓
Permission Decision
        ↓
Safety Decision
        ↓
Confirmation Event
        ↓
Action Started
        ↓
Tool Execution
        ↓
Execution Event
        ↓
Source-of-Truth Verification
        ↓
Verification Event
        ↓
Partial / Failure / Success State
        ↓
Audit Persistence
        ↓
Integrity Metadata
        ↓
Searchable Timeline
```

Luôn tuân thủ:

```text
AUDIT
≠
DEBUG LOG
```

```text
AUDIT
≠
VERIFICATION
```

```text
AUDIT
≠
CURRENT RESOURCE STATE
```

```text
AUDIT RECORD
≠
CHAIN OF THOUGHT
```

```text
ACTION EXECUTED
→ RECORD EXECUTION
```

```text
ACTION VERIFIED
→ RECORD VERIFICATION SEPARATELY
```

```text
FAILED ACTION
→ KEEP FAILURE HISTORY
```

```text
PARTIAL SUCCESS
≠
FULL SUCCESS
```

```text
HISTORICAL EVENT
→ DO NOT SILENTLY REWRITE
```

```text
SECRET
→ NEVER STORE RAW
```

```text
SENSITIVE DATA
→ MINIMIZE / REDACT
```

```text
UNAUTHORIZED USER
→ NO AUDIT ACCESS
```

```text
WORKFLOW RUN
→ RECORD WORKFLOW VERSION
```

```text
RETRY
→ RECORD ATTEMPT
```

```text
DUPLICATE PREVENTED
→ RECORD WHY NO NEW RESOURCE WAS CREATED
```

```text
NO AUDIT EVIDENCE
→ DO NOT INVENT HISTORY
```

```text
RESOURCE ID
>
DISPLAY NAME
```

Mục tiêu cuối cùng:

**Audit Skill phải giúp TamCam AI trở thành một Agent có trách nhiệm giải trình: bất kỳ hành động quan trọng nào cũng có thể truy ngược từ kết quả cuối về đúng user, request, intent, entity, skill, Safety decision, confirmation, tool execution và Verification result. Khi có lỗi, tạo trùng, xóa nhầm, workflow chạy sai hoặc user hỏi “AI đã làm gì?”, hệ thống phải có đủ audit trail để trả lời chính xác mà không cần đoán — đồng thời vẫn bảo vệ dữ liệu riêng tư và tuyệt đối không lưu bí mật không cần thiết.**