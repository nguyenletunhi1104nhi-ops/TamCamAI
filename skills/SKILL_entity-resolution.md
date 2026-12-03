---
name: entity-resolution
description: "Xác định chính xác entity/resource mà người dùng đang đề cập trong natural language trước khi TamCam AI reasoning hoặc thực hiện mutation. Skill resolve các tham chiếu như 'task đó', 'lịch hôm qua', 'file này', 'anh Nam', 'seller kia', 'meeting lúc chiều', 'deadline đó' thành resource/entity cụ thể bằng conversation context, current selection, structured databases, contacts, documents, tasks, calendar và metadata. Skill phải hỗ trợ entity linking, coreference resolution, semantic matching, candidate ranking, ambiguity detection, confidence scoring và bảo vệ destructive actions khỏi target mơ hồ. Entity Resolution không tự create/update/delete resource; nó chỉ trả target đã resolve hoặc trạng thái unresolved/ambiguous cho Planner, Skill Router và Safety."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: core-intelligence
  type: understanding-skill
---

# Entity Resolution Skill

## Purpose

Entity Resolution là **Entity Linking, Reference Resolution & Resource Identification Layer** của TamCam AI.

Skill nằm sau:

```text
Intent Understanding
      ↓
Context Builder
      ↓
Entity Resolution
      ↓
Planner / Skill Router
      ↓
Domain Skills
      ↓
Safety / Confirmation
```

Nó xử lý các câu như:

```text
"Dời nó sang 8 giờ."
```

```text
"Xóa task đó."
```

```text
"Mở file hôm qua."
```

```text
"Hẹn với Nam."
```

```text
"Nhắc tôi trước deadline đó."
```

```text
"Seller này đang có bao nhiêu ticket?"
```

Mục tiêu:

**Biến tham chiếu ngôn ngữ tự nhiên thành đúng entity/resource ID trước khi AI sử dụng hoặc thay đổi dữ liệu thật.**

---

# Core Principle

```text
NAME MATCH
≠
ENTITY RESOLVED
```

Ví dụ:

```text
"Nam"
```

có thể là:

```text
Nguyễn Văn Nam
Trần Hoàng Nam
Nam — Seller
Nam — Employee
```

Không được chọn entity chỉ vì tên giống nhất.

---

# Second Core Principle

```text
UNKNOWN TARGET
→ NO MUTATION
```

Nếu user nói:

```text
"Xóa meeting đó."
```

mà không xác định chắc meeting nào:

```text
DO NOT DELETE
```

---

# Third Core Principle

**CONTEXTUAL IDENTITY > STRING SIMILARITY**

Entity phù hợp phải xét:

```text
conversation context
current selected resource
intent domain
time
owner
relationship
metadata
source
```

không chỉ tên.

---

# Fourth Core Principle

```text
ENTITY RESOLUTION
≠
ENTITY SEARCH
```

Search trả candidates.

Resolution quyết định:

```text
candidate nào thực sự là entity user muốn nói tới
```

---

# Fifth Core Principle

**AMBIGUITY PHẢI ĐƯỢC GIỮ LẠI NẾU KHÔNG ĐỦ BẰNG CHỨNG.**

Không ép hệ thống phải luôn có một answer.

Valid result:

```text
AMBIGUOUS
```

hoặc:

```text
UNRESOLVED
```

---

# When to Use This Skill

Use Entity Resolution khi user đề cập:

- người
- contact
- task
- event
- meeting
- reminder
- file
- document
- project
- dataset
- seller
- ticket
- order
- employee
- department
- workflow
- deadline
- resource trước đó
- pronoun/reference
- tên không đầy đủ
- tên trùng
- từ như "nó", "đó", "này", "kia"

Ví dụ:

```text
"Task đó deadline khi nào?"
```

```text
"Dời meeting với Nam."
```

```text
"File trước tôi upload đâu?"
```

```text
"Seller ABC có vấn đề gì?"
```

```text
"Xóa reminder chấm công cũ."
```

---

# DO NOT Use This Skill For

Không dùng làm primary skill cho:

```text
general question không có entity target
```

Ví dụ:

```text
"Task là gì?"
```

Không cần Entity Resolution.

---

Không dùng để:

```text
create resource
update resource
delete resource
schedule
send
```

Nó chỉ:

```text
SEARCH
MATCH
RESOLVE
RANK
RETURN
```

---

# Supported Entity Types

```text
USER
PERSON
CONTACT
EMPLOYEE
SELLER
CUSTOMER

TASK
SUBTASK
PROJECT

CALENDAR_EVENT
MEETING

REMINDER

DOCUMENT
FILE
FOLDER

DATASET
SHEET

TICKET
ORDER

WORKFLOW
OFFICE_CASE

DEPARTMENT
TEAM
ORGANIZATION

DEADLINE

OTHER_RESOURCE
```

---

# Reference Types

Entity Resolution phải hiểu:

```text
EXPLICIT_NAME
PARTIAL_NAME
PRONOUN
DEMONSTRATIVE
RELATIVE_REFERENCE
TEMPORAL_REFERENCE
POSITIONAL_REFERENCE
RELATIONAL_REFERENCE
SEMANTIC_REFERENCE
```

---

# EXPLICIT_NAME

```text
"Nguyễn Văn Nam"
```

---

# PARTIAL_NAME

```text
"Nam"
```

---

# PRONOUN

```text
"anh ấy"
"nó"
"cô ấy"
```

---

# DEMONSTRATIVE

```text
"task này"
"file đó"
"lịch kia"
```

---

# RELATIVE_REFERENCE

```text
"task vừa tạo"
"file vừa upload"
"meeting vừa nói"
```

---

# TEMPORAL_REFERENCE

```text
"meeting hôm qua"
"task tuần trước"
"file tháng 7"
```

---

# POSITIONAL_REFERENCE

```text
"task đầu tiên"
"file thứ hai"
"meeting cuối cùng"
```

---

# RELATIONAL_REFERENCE

```text
"task của project TamCam"
"meeting với Nam"
"ticket của seller ABC"
```

---

# SEMANTIC_REFERENCE

```text
"task làm bài ML"
```

có thể match task:

```text
Hoàn thành Machine Learning Assignment
```

---

# Entity Resolution Pipeline

```text
User Reference
      ↓
Detect Entity Type
      ↓
Extract Reference Features
      ↓
Read Relevant Context
      ↓
Generate Candidate Set
      ↓
Apply Hard Filters
      ↓
Semantic / Metadata Matching
      ↓
Relationship Matching
      ↓
Temporal Matching
      ↓
Candidate Scoring
      ↓
Ambiguity Check
      ↓
Confidence Check
      ↓
Resolve Entity
      ↓
Return entityId + evidence
```

---

# Phase 1: Receive Intent + Context

Input nên có:

```json
{
  "intent": {},
  "agentContext": {},
  "references": []
}
```

Không nên chỉ nhận raw string nếu Context Builder đã chạy.

---

# Phase 2: Detect Entity Type

Ví dụ:

```text
"Xóa lịch đó."
```

Intent:

```text
DELETE_EVENT
```

Entity type:

```text
CALENDAR_EVENT
```

---

# Intent Helps Resolution

```text
"Nam"
```

trong:

```text
"Hẹn meeting với Nam."
```

→ likely CONTACT/PERSON.

Trong:

```text
"Seller Nam tháng này thế nào?"
```

→ SELLER.

---

# GATE

Không search tất cả entity types nếu intent đã xác định domain rõ.

---

# Phase 3: Extract Reference Features

Ví dụ:

```text
"Meeting với Nam chiều mai."
```

Features:

```json
{
  "entityType": "CALENDAR_EVENT",
  "participant": "Nam",
  "date": "tomorrow",
  "period": "afternoon"
}
```

---

# Reference Features

Có thể gồm:

```text
name
title
type
date
time
owner
participant
project
status
category
source
position
relationship
currentSelection
```

---

# Phase 4: Use Current Selected Resource

Nếu UI/current workflow đã chọn:

```text
task_123
```

User:

```text
"Đổi deadline task này."
```

Current selection là strong signal.

---

# Source Priority

```text
Explicit ID
>
Current Selected Resource
>
Exact Recent Reference
>
Structured Metadata Match
>
Semantic Match
>
Weak Inference
```

---

# Phase 5: Conversation Coreference Resolution

Ví dụ:

```text
User:
"Tôi có meeting với Nam lúc 14h."

User:
"Dời nó sang 16h."
```

`nó` → meeting trước đó.

---

# Coreference Context

Nên xét:

```text
recent entities
active topic
active resource
previous action
pending draft
```

Không cần toàn bộ conversation.

---

# Phase 6: Candidate Generation

Candidate sources tùy entity.

## TASK

```text
Task repository
```

## CALENDAR_EVENT

```text
Calendar provider
```

## CONTACT

```text
Contacts
```

## DOCUMENT

```text
Document/File metadata store
```

## REMINDER

```text
Reminder repository
```

## SELLER/TICKET/ORDER

```text
Business database
```

---

# Candidate Query

Không:

```text
search all user data
```

nếu reference có scope.

Ví dụ:

```text
"meeting ngày mai"
```

filter date trước.

---

# Phase 7: Hard Filtering

Apply deterministic filters first:

```text
userId
resource type
date range
status
projectId
calendarId
documentId
ownerId
```

---

# Security GATE

```text
resource.userId != currentUser
→ EXCLUDE
```

Unauthorized resource không được trở thành candidate.

---

# Phase 8: Exact Identifier Matching

Nếu user cung cấp:

```text
task ID
order number
ticket code
tracking code
```

exact lookup phải ưu tiên semantic matching.

Example:

```text
"Ticket 857"
```

→ exact business key.

---

# Phase 9: Exact Name / Title Matching

Normalize:

```text
case
whitespace
punctuation
common abbreviations
```

Nhưng giữ:

```text
IDs
codes
numbers
dates
```

---

# Phase 10: Fuzzy Name Matching

Use khi typo.

Ví dụ:

```text
"Tấm Cám Ai projeckt"
```

có thể match:

```text
TamCam AI Project
```

Nhưng fuzzy match không đủ cho destructive action nếu có nhiều candidates.

---

# Phase 11: Semantic Matching

Example:

User:

```text
"task làm bài machine learning"
```

Candidate title:

```text
"Hoàn thành Spam/Ham Classification Report"
```

Conversation/project context có thể cho semantic match.

---

# Semantic Similarity Is Supporting Evidence

Không:

```text
highest embedding score
→ automatically resolved
```

---

# Phase 12: Metadata Matching

Use:

```text
date
status
category
owner
participant
project
source
```

Example:

```text
"task ML chưa xong"
```

filter:

```text
project/category = ML
status != COMPLETED
```

---

# Phase 13: Temporal Matching

User:

```text
"meeting sáng nay"
```

Candidates phải match requested time window.

---

# Temporal Resolution

Intent/Time Resolver cung cấp normalized:

```text
2026-08-14 06:00–12:00
```

Entity Resolution chỉ filter/match.

Không để LLM tự tính date arithmetic.

---

# Phase 14: Relational Matching

Example:

```text
"meeting với Nam"
```

Check:

```text
event attendees
event title
event metadata
```

---

# Example

Candidates:

```text
Meeting Marketing — Nam attendee
Meeting Finance
```

→ first gets relationship boost.

---

# Phase 15: Project/Container Matching

```text
"task của TamCam"
```

Filter:

```text
projectId == TamCam
```

nếu known.

---

# Phase 16: Status Matching

```text
"task chưa xong"
```

Filter:

```text
status IN [
  NOT_STARTED,
  IN_PROGRESS,
  BLOCKED,
  WAITING,
  OVERDUE
]
```

không COMPLETED.

---

# Phase 17: Positional References

Conversation/UI list:

```text
1. Task A
2. Task B
3. Task C
```

User:

```text
"task thứ hai"
```

→ Task B.

---

# Important Rule

Positional resolution chỉ hợp lệ nếu list context còn current.

Không dùng order từ list cũ sau khi list đã thay đổi mà không verify.

---

# Phase 18: Relative References

```text
"task vừa tạo"
```

Resolve:

```text
most recent verified created task
```

không:

```text
latest task by database timestamp
```

nếu current workflow có created resource rõ ràng hơn.

---

# Phase 19: "Last / Previous" Resolution

```text
"file trước"
```

Có thể nghĩa:

```text
previous file in conversation
```

không nhất thiết:

```text
second newest file in account
```

Context priority rất quan trọng.

---

# Phase 20: Deadline as Entity

User:

```text
"Nhắc tôi trước deadline đó."
```

Deadline có thể thuộc:

```text
task
document
project
calendar milestone
office case
```

Entity Resolution phải giữ relationship:

```json
{
  "type": "DEADLINE",
  "sourceType": "TASK",
  "sourceId": "task_123"
}
```

---

# Phase 21: Entity Candidate Schema

```ts
interface EntityCandidate {
  id: string;

  entityType: EntityType;

  displayName: string;

  source: string;

  metadata?: Record<string, unknown>;

  match: {
    exactName: number;
    semantic: number;
    temporal: number;
    relational: number;
    contextual: number;
  };

  score: number;

  evidence: EntityResolutionEvidence[];
}
```

---

# Phase 22: Candidate Scoring

Conceptual:

```text
ResolutionScore =
ExactIdentifierMatch
+ NameMatch
+ ContextMatch
+ RelationshipMatch
+ TemporalMatch
+ MetadataMatch
+ SemanticMatch
```

Weights phụ thuộc entity type.

---

# Example

Contact resolution nên ưu tiên:

```text
email/exact identity
relationship
name
organization
```

Calendar resolution ưu tiên:

```text
date
time
title
attendee
```

Task ưu tiên:

```text
title
project
status
deadline
recent context
```

---

# Phase 23: Negative Evidence

Candidate cũng phải bị giảm score khi:

```text
wrong date
wrong status
wrong owner
wrong project
wrong participant
```

Không chỉ cộng positive signals.

---

# Phase 24: Candidate Ranking

Output top candidates:

```json
[
  {
    "id": "event_1",
    "score": 0.93
  },
  {
    "id": "event_2",
    "score": 0.61
  }
]
```

---

# Phase 25: Resolution Confidence

Phải xét cả:

```text
top score
score gap
evidence quality
candidate count
target specificity
```

---

# Example

```text
Top = 0.92
Second = 0.91
```

→ ambiguous.

Không HIGH confidence.

---

# Example

```text
Top = 0.94
Second = 0.42
```

→ likely safe.

---

# Confidence Levels

```text
EXACT
HIGH
MEDIUM
LOW
```

---

# Resolution Status

```text
RESOLVED
AMBIGUOUS
UNRESOLVED
NOT_FOUND
```

---

# Phase 26: Ambiguity Detection

Ambiguous when:

```text
multiple plausible candidates
```

Example:

```text
Meeting với Nam — 10:00
Meeting với Nam — 15:00
```

User:

```text
"Dời meeting với Nam."
```

→ AMBIGUOUS.

---

# GATE

For:

```text
DELETE
UPDATE
MOVE
CANCEL
SEND
```

```text
resolutionStatus != RESOLVED
→ NO EXECUTION
```

---

# Phase 27: Read-Only vs Mutation Threshold

Read-only queries có thể tolerate lower confidence.

Example:

```text
"Cho tôi các task liên quan đến Machine Learning."
```

Can return candidate set.

---

Mutation:

```text
"Xóa task Machine Learning."
```

must resolve exact target.

---

# Principle

```text
Higher action risk
→ higher entity confidence required
```

---

# Phase 28: Ambiguous Result Handoff

If ambiguous:

```json
{
  "status": "AMBIGUOUS",

  "candidates": [
    {
      "id": "event_1",
      "displayName": "Họp team — 10:00"
    },
    {
      "id": "event_2",
      "displayName": "Họp team — 15:00"
    }
  ]
}
```

Response Composer có thể hỏi user chọn.

---

# Phase 29: Clarification Optimization

Không hỏi:

```text
"Bạn muốn meeting nào?"
```

nếu chỉ còn một candidate hợp lệ.

Hỏi khi thật sự cần.

---

# Good Clarification

```text
Bạn có 2 lịch họp với Nam ngày mai:
- 10:00–10:30
- 15:00–16:00

Bạn muốn dời lịch nào?
```

---

# Phase 30: Resolve User Clarification

User:

```text
"Cái 15h."
```

Need pending candidate context.

Resolve:

```text
event_2
```

Không restart toàn search nếu không cần.

---

# Phase 31: Entity Resolution Across Multi-Intent

Example:

```text
"Tìm task ML rồi dời deadline của nó sang thứ Sáu."
```

Flow:

```text
SEARCH_TASK
      ↓
Resolve Task
      ↓
UPDATE_TASK targetId
```

Same resolved entity should be reused downstream.

---

# Phase 32: Entity Binding

After resolved:

assign:

```json
{
  "reference": "nó",
  "entityId": "task_123",
  "entityType": "TASK"
}
```

to dependent intents.

---

# Phase 33: Prevent Entity Drift

Once user confirms:

```text
task_123
```

downstream skills must not re-resolve to another task unless context materially changes.

---

# Entity Binding Lifecycle

```text
UNRESOLVED
→ CANDIDATES
→ RESOLVED
→ BOUND
```

---

# Phase 34: Revalidation Before Destructive Action

Even resolved entity should be re-read before destructive mutation.

Entity Resolution says:

```text
targetId = task_123
```

Safety/TaskManager must still verify current existence/ownership/state.

---

# Important Separation

```text
ENTITY RESOLVED
≠
ACTION AUTHORIZED
```

---

# Phase 35: Contacts

Special handling:

```text
name
email
company
role
recent interaction
relationship
```

User:

```text
"Gửi cho Lan."
```

Multiple Lans → ambiguous.

Never infer email from name.

---

# Phase 36: Calendar Events

Match using:

```text
title
date
start
end
attendees
calendar
location
recurrence
```

---

# Recurring Events

Need distinguish:

```text
SERIES
OCCURRENCE
```

Entity:

```json
{
  "seriesId": "",
  "occurrenceId": ""
}
```

User may mean occurrence, not whole series.

---

# Phase 37: Tasks

Match using:

```text
title
project
category
status
deadline
assignee
recent activity
```

---

# Phase 38: Reminders

Match:

```text
purpose
trigger time
recurrence
source task/event
status
```

Example:

```text
"reminder chấm công buổi sáng"
```

---

# Phase 39: Documents

Match:

```text
filename
document title
type
upload time
project
conversation context
content summary metadata
```

---

# Example

User:

```text
"file Excel hôm qua"
```

Filter:

```text
fileType = spreadsheet
uploadDate = yesterday
```

---

# Phase 40: File vs Document

May distinguish:

```text
FILE = storage resource
DOCUMENT = parsed/indexed content resource
```

depending architecture.

Entity Resolution should preserve IDs.

---

# Phase 41: Business Entities

For:

```text
seller
order
ticket
employee
```

prefer stable business IDs.

Example:

```text
sellerId
orderId
ticketId
employeeId
```

over names.

---

# Phase 42: Alias Support

Entity may have:

```text
formal name
nickname
abbreviation
alias
code
```

Example:

```text
TamCam AI
Tấm Cám
TamCam
TC AI
```

can refer same project if alias mapping verified.

---

# Alias Storage

Do not automatically persist every typo as alias.

Alias should come from:

```text
explicit mapping
verified pattern
trusted metadata
```

---

# Phase 43: Entity History

Can maintain lightweight history:

```text
recentlyReferencedEntities
```

for current workflow.

Example:

```text
task_123 mentioned 3 turns ago
```

gets context boost.

---

# Do Not Turn History Into Long-Term Memory

Recent entity reference is:

```text
working context
```

not stable user memory.

---

# Phase 44: Semantic Search Fallback

If no exact candidates:

can use semantic resource search.

Example:

```text
"bài classification spam"
```

match task:

```text
"Machine Learning — Spam/Ham Model"
```

---

# GATE

Semantic fallback result with weak evidence should not authorize destructive action automatically.

---

# Phase 45: NOT_FOUND

If repository has no matching resource:

return:

```text
ENTITY_NOT_FOUND
```

Do not invent entity.

---

# Phase 46: Deleted / Archived Entities

By default:

```text
deleted resources
```

should not match normal current references unless user asks:

```text
"task tôi đã xóa"
```

---

# Phase 47: Stale Context

Conversation references may point to resource that changed/deleted.

Must verify resource still exists.

---

# Phase 48: Cross-User Protection

All searches must be scoped:

```text
currentUser
workspace permission
```

Never rank unauthorized candidates.

---

# Phase 49: Workspace Scope

Same title may exist:

```text
Personal Workspace
Company Workspace
School Project
```

Scope must be part of resolution.

---

# Phase 50: Source Authority

Entity identity should prefer:

```text
stable resource ID
>
verified provider ID
>
structured metadata
>
conversation name
>
semantic inference
```

---

# Entity Resolution Input

```json
{
  "userId": "",

  "reference": {
    "text": "task đó",
    "expectedType": "TASK"
  },

  "intent": {},

  "context": {
    "activeResource": null,
    "recentEntities": [],
    "conversation": {},
    "scope": {}
  },

  "options": {
    "allowSemanticSearch": true,
    "maxCandidates": 10
  }
}
```

---

# Entity Resolution Output

```json
{
  "skill": "entity-resolution",

  "reference": "task đó",

  "expectedType": "TASK",

  "status": "RESOLVED",

  "entity": {
    "id": "task_123",
    "type": "TASK",
    "displayName": "Machine Learning Assignment"
  },

  "confidence": 0.96,

  "candidates": [],

  "evidence": [],

  "warnings": []
}
```

---

# Result Interface

```ts
interface EntityResolutionResult {
  success: boolean;

  reference: string;

  expectedType?: EntityType;

  status:
    | "RESOLVED"
    | "AMBIGUOUS"
    | "UNRESOLVED"
    | "NOT_FOUND";

  entity?: ResolvedEntity;

  candidates: EntityCandidate[];

  confidence: number;

  evidence: EntityResolutionEvidence[];

  warnings: string[];

  error?: EntityResolutionError;
}
```

---

# Resolved Entity

```ts
interface ResolvedEntity {
  id: string;

  type: EntityType;

  displayName: string;

  source: string;

  metadata?: Record<string, unknown>;
}
```

---

# Evidence Schema

```ts
interface EntityResolutionEvidence {
  type:
    | "EXACT_ID"
    | "EXACT_NAME"
    | "CURRENT_SELECTION"
    | "RECENT_REFERENCE"
    | "TEMPORAL_MATCH"
    | "RELATIONSHIP_MATCH"
    | "PROJECT_MATCH"
    | "STATUS_MATCH"
    | "SEMANTIC_MATCH";

  score?: number;

  description?: string;
}
```

---

# Error Types

```text
ENTITY_NOT_FOUND
ENTITY_TYPE_UNKNOWN

AMBIGUOUS_ENTITY
UNRESOLVED_REFERENCE

REFERENCE_CONTEXT_MISSING
INVALID_REFERENCE

ENTITY_PROVIDER_UNAVAILABLE

PERMISSION_DENIED

STALE_ENTITY_CONTEXT

CROSS_USER_ENTITY_ACCESS

TOO_MANY_CANDIDATES

RESOLUTION_FAILED
```

---

# Recovery

## Exact Lookup Fails

Try:

```text
normalized match
→ metadata match
→ semantic fallback
```

if safe.

---

# Too Many Candidates

Apply:

```text
intent scope
date
project
status
relationship
```

to reduce candidates.

---

# Still Ambiguous

Return top distinguishable candidates.

Do not guess.

---

# Provider Unavailable

If mutation target:

do not resolve purely from stale conversation.

Return:

```text
ENTITY_PROVIDER_UNAVAILABLE
```

or provisional result only.

---

# Stale Entity

Reload provider state.

---

# Not Found

Do not create a new entity automatically.

Example:

```text
"Xóa task XYZ."
```

Task XYZ not found.

Do NOT:

```text
create task XYZ
```

---

# Anti-Patterns

## 1. First Name Match Wins

Không.

---

## 2. Highest Vector Score Wins

Không.

---

## 3. Guess Pronoun

Không.

---

## 4. Ignore Intent Domain

Không.

---

## 5. Search Entire User Database Always

Không.

---

## 6. Use Unauthorized Candidate

Tuyệt đối không.

---

## 7. Ambiguous Delete

Không.

---

## 8. Ambiguous Update

Không.

---

## 9. Name as Stable ID

Không.

---

## 10. Ignore Dates

Không với calendar/reference theo thời gian.

---

## 11. Ignore Status

Không với:

```text
task chưa xong
```

---

## 12. Ignore Relationships

Không với:

```text
meeting với Nam
```

---

## 13. Old Conversation = Current Entity Truth

Không.

---

## 14. Deleted Resource Still Current

Không.

---

## 15. Re-resolve Different Target Downstream

Không sau khi target đã bound.

---

## 16. Exact String Only

Không hiểu aliases/semantic references.

---

## 17. Fuzzy Match for IDs

Không fuzzy match:

```text
ticket 857
```

thành:

```text
ticket 875
```

---

## 18. Invent Missing Contact Details

Không.

---

## 19. Global Alias From Typo

Không.

---

## 20. Resolution = Authorization

Không.

---

# Deterministic Responsibilities

Code nên xử lý:

```text
resource IDs
user/workspace filtering
exact identifier lookup
date filtering
status filtering
owner filtering
candidate counts
score calculations
candidate sorting
```

---

# LLM Responsibilities

LLM phù hợp cho:

```text
semantic reference understanding
pronoun interpretation
semantic title matching
relationship interpretation
alias interpretation
ambiguity reasoning
```

---

# Performance

## Narrow Scope First

```text
entity type
→ user/workspace
→ date/project/status filters
→ semantic ranking
```

---

# Fast Path

Explicit ID:

```text
task_123
```

→ exact lookup.

No LLM required.

---

# Medium Path

Exact title + unique result:

```text
"Báo cáo KPI"
```

→ deterministic lookup.

---

# Complex Path

```text
"cái task ML tôi nói hôm trước"
```

→ conversation + semantic resolution.

---

# Parallel Candidate Sources

When needed:

```text
conversation candidates
+
database candidates
```

can be gathered concurrently.

---

# Cache

Can cache:

```text
recent entity bindings
aliases
contact metadata
```

short-term.

But must invalidate resource changes.

---

# Observability

Log:

```text
requestId
userId

referenceText
expectedEntityType

candidateCount

resolutionStatus
resolvedEntityId

confidence

exactMatchScore
semanticScore
contextScore

ambiguity
providerLatency

errorCode
```

Không log sensitive resource data unnecessarily.

---

# Testing

Phải test ít nhất:

## Exact ID

```text
"ticket 857"
```

Correct exact entity.

---

## Exact Unique Name

```text
"Task Machine Learning Assignment"
```

---

## Duplicate Name

Two tasks same title.

Must be ambiguous or use context.

---

## Pronoun

```text
"nó"
```

Resolve previous entity.

---

## Demonstrative

```text
"task này"
```

Use current selection.

---

## Recent Resource

```text
"task vừa tạo"
```

Resolve verified creation.

---

## Temporal Event

```text
"meeting sáng nay"
```

---

## Relationship

```text
"meeting với Nam"
```

---

## Multiple Nam Contacts

Do not guess.

---

## Project Scope

```text
"task của TamCam"
```

---

## Status Filter

```text
"task ML chưa xong"
```

---

## Positional Reference

```text
"cái thứ hai"
```

using current list.

---

## Semantic Match

```text
"bài spam mail"
```

to correct ML task.

---

## Typo

Name typo still matched cautiously.

---

## Exact Business Key

No fuzzy ID mistake.

---

## Deleted Entity

Not resolved as active.

---

## Unauthorized Entity

Never returned.

---

## Cross Workspace

Correct scope.

---

## Ambiguous Delete

No target authorization.

---

## Read-Only Search

Can return candidate collection.

---

## Low Confidence

No destructive resolution.

---

## Entity Binding

Dependent intent uses same ID.

---

## User Clarification

```text
"cái 3 giờ"
```

selects correct prior candidate.

---

## Provider Unavailable

No fake verified resolution.

---

# Acceptance Criteria

Entity Resolution hoàn chỉnh khi có thể:

1. Detect expected entity type.
2. Resolve explicit resource ID.
3. Resolve exact names.
4. Resolve partial names.
5. Resolve aliases.
6. Handle typos.
7. Handle semantic references.
8. Resolve pronouns.
9. Resolve demonstratives.
10. Resolve relative references.
11. Resolve temporal references.
12. Resolve positional references.
13. Resolve relational references.
14. Use active resource context.
15. Use recent conversation context.
16. Generate candidate sets.
17. Apply user scope.
18. Apply workspace scope.
19. Check permissions.
20. Apply deterministic filters.
21. Match dates.
22. Match times.
23. Match status.
24. Match project.
25. Match owner.
26. Match participants.
27. Match relationships.
28. Rank candidates.
29. Use positive evidence.
30. Use negative evidence.
31. Calculate resolution confidence.
32. Consider top-vs-second score gap.
33. Detect ambiguity.
34. Return AMBIGUOUS safely.
35. Return NOT_FOUND safely.
36. Never invent target.
37. Use higher threshold for mutations.
38. Allow candidate sets for read-only search.
39. Support clarification turns.
40. Bind resolved entities to intents.
41. Reuse entity bindings downstream.
42. Prevent entity drift.
43. Support Tasks.
44. Support Calendar Events.
45. Support Contacts.
46. Support Reminders.
47. Support Documents.
48. Support Datasets.
49. Support Sellers.
50. Support Orders.
51. Support Tickets.
52. Support Employees.
53. Support Projects.
54. Support Deadlines.
55. Handle recurring event occurrence vs series.
56. Detect stale context.
57. Ignore deleted resources.
58. Never cross user boundaries.
59. Separate resolution and authorization.
60. Provide provenance/evidence.
61. Support observability.

---

# Final Rule

Entity Resolution không chỉ phải làm:

```text
Reference
→ Search Name
```

Nó phải vận hành:

```text
Intent + Reference
      ↓
Expected Entity Type
      ↓
Current Selection
      ↓
Conversation Coreference
      ↓
Entity Features
      ↓
Scope
      ↓
Permission Filter
      ↓
Candidate Generation
      ↓
Exact ID Match
      ↓
Exact / Fuzzy Name
      ↓
Metadata Match
      ↓
Temporal Match
      ↓
Relationship Match
      ↓
Semantic Match
      ↓
Negative Evidence
      ↓
Candidate Ranking
      ↓
Confidence
      ↓
Ambiguity Detection
      ↓
RESOLVED / AMBIGUOUS / NOT_FOUND
      ↓
Entity Binding
      ↓
Planner / Domain Skill / Safety
```

Luôn tuân thủ:

```text
NAME
≠
IDENTITY
```

```text
VECTOR SIMILARITY
≠
ENTITY IDENTITY
```

```text
REFERENCE
≠
RESOLVED RESOURCE
```

```text
UNKNOWN TARGET
→ NO MUTATION
```

```text
AMBIGUOUS TARGET
→ NO DESTRUCTIVE ACTION
```

```text
UNAUTHORIZED RESOURCE
→ NEVER BECOME CANDIDATE
```

```text
EXACT BUSINESS ID
>
FUZZY MATCH
```

```text
CURRENT CONTEXT
>
UNRELATED OLD CONTEXT
```

```text
RESOLVED ENTITY
≠
AUTHORIZED ACTION
```

```text
BOUND ENTITY
→ KEEP SAME TARGET
```

```text
NO MATCH
→ DO NOT INVENT
```

Mục tiêu cuối cùng:

**Entity Resolution Skill phải giúp TamCam AI hiểu chính xác user đang nói về ai hoặc resource nào. Khi người dùng nói “nó”, “task đó”, “meeting với Nam”, “file hôm qua” hay “deadline này”, Agent phải có khả năng dùng context, metadata, quan hệ và dữ liệu thật để resolve thành đúng ID; và nếu không đủ chắc chắn, phải giữ trạng thái ambiguous thay vì đoán rồi thao tác nhầm dữ liệu.**