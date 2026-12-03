---
name: context-builder
description: "Xây dựng ngữ cảnh làm việc chính xác và tối thiểu cần thiết cho TamCam AI trước khi reasoning hoặc execution. Skill nhận Structured Intent từ Intent Understanding, xác định các nguồn context cần truy xuất như conversation, user profile, memory, tasks, calendar, documents, RAG, contacts và workflow; đọc dữ liệu theo scope phù hợp, kiểm tra freshness, permission và source-of-truth, phát hiện context mâu thuẫn hoặc thiếu, xếp hạng relevance, nén context và tạo AgentContext có cấu trúc. Context Builder không tự thực hiện business action; nhiệm vụ của nó là cung cấp đúng dữ liệu, đúng thời điểm, đúng phạm vi cho Planner, Skill Router và các domain skills."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: core-intelligence
  type: context-skill
---

# Context Builder Skill

## Purpose

Context Builder là **Context Retrieval, Resolution & Assembly Layer** của TamCam AI.

Nó nằm sau:

```text
Intent Understanding
```

và trước:

```text
Planner
Skill Router
Domain Skills
```

Pipeline:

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
Domain Skills
 ↓
Safety
 ↓
Execution
```

Context Builder không chỉ:

```text
load chat history
```

mà phải:

```text
Structured Intent
      ↓
Determine Required Context
      ↓
Determine Sources
      ↓
Check Permission
      ↓
Retrieve Relevant Data
      ↓
Check Freshness
      ↓
Resolve Source Priority
      ↓
Detect Conflicts
      ↓
Detect Missing Context
      ↓
Rank Relevance
      ↓
Remove Irrelevant Context
      ↓
Compress
      ↓
Build Structured AgentContext
```

Mục tiêu:

**Cho AI đủ context để hiểu và hành động chính xác, nhưng không nhét toàn bộ dữ liệu của user vào prompt.**

---

# Core Principle

**RIGHT CONTEXT > MORE CONTEXT**

Không:

```text
More tokens
= smarter AI
```

Mà:

```text
Relevant
+
Current
+
Trusted
+
Minimal
=
Better reasoning
```

---

# Second Core Principle

```text
SOURCE OF TRUTH
>
MEMORY
>
CONVERSATION ASSUMPTION
```

Ví dụ:

Conversation cũ:

```text
Task ABC đang IN_PROGRESS
```

Database hiện tại:

```text
Task ABC = COMPLETED
```

Context Builder phải dùng:

```text
COMPLETED
```

---

# Third Core Principle

**CURRENT REQUEST DEFINES THE CONTEXT SCOPE.**

User hỏi:

```text
"Hôm nay tôi có task gì?"
```

Không cần tải:

```text
all documents
all memory
all calendar history
all RAG chunks
```

Chỉ lấy context cần thiết.

---

# Fourth Core Principle

```text
CONTEXT
≠
AUTHORITY
```

Một đoạn chat cũ hoặc memory không được tự động trở thành instruction mạnh hơn current user request.

---

# Fifth Core Principle

**STALE CONTEXT MUST NOT SILENTLY BECOME CURRENT TRUTH.**

Context phải có:

```text
source
freshness
confidence
```

---

# When to Use This Skill

Use Context Builder khi:

- Intent Understanding đã xác định request
- Planner cần hiểu schedule/constraints
- Calendar Assistant cần lịch hiện tại
- Task Manager cần task state
- Reminder cần task/event context
- RAG QA cần active document
- Office Admin cần workflow/document/task context
- AI cần resolve câu follow-up
- User nói "cái đó", "task này", "file trước"
- AI cần preference từ Memory
- AI cần working hours
- AI cần profile
- AI cần task/calendar/document liên quan
- AI cần xác định data nào là current truth
- nhiều nguồn context đang mâu thuẫn
- cần tránh đưa quá nhiều context vào LLM

---

# DO NOT Use This Skill As

Context Builder KHÔNG trực tiếp:

```text
create task
update task
delete task

create calendar event
delete calendar event

create reminder

write memory

analyze spreadsheet deeply

answer document question

send message
```

Nó chỉ:

```text
READ
SELECT
RESOLVE
ASSEMBLE
```

context.

---

# Core Context Sources

Context Builder nên hỗ trợ:

```text
CURRENT_MESSAGE
CONVERSATION
USER_PROFILE
MEMORY
TASKS
CALENDAR
REMINDERS
DOCUMENTS
RAG
CONTACTS
DATASETS
WORKFLOW
OFFICE_CASES
SYSTEM_CAPABILITIES
```

---

# Context Source Priority

Default priority:

```text
1. Current explicit user request
2. Current provider/database state
3. Verified tool results
4. Current selected resource
5. Current conversation
6. Stable user memory
7. Older conversation
8. AI inference
```

Không phải mọi domain đều giống nhau.

Ví dụ Task:

```text
Task DB > Memory
```

Calendar:

```text
Calendar Provider > Conversation
```

Document QA:

```text
Document Evidence > Memory
```

---

# Context Types

```text
REQUEST_CONTEXT
CONVERSATION_CONTEXT
RESOURCE_CONTEXT
USER_CONTEXT
TEMPORAL_CONTEXT
KNOWLEDGE_CONTEXT
WORKFLOW_CONTEXT
CAPABILITY_CONTEXT
```

---

# Request Context

Từ Intent Understanding:

```json
{
  "goal": "",
  "intents": [],
  "entities": [],
  "constraints": [],
  "missingInformation": []
}
```

---

# Conversation Context

Bao gồm:

```text
recent turns
active topic
pending action
previous correction
confirmation state
selected resource
```

Không phải toàn bộ chat history.

---

# Resource Context

Có thể:

```text
Task
Calendar Event
Reminder
Document
Dataset
Office Case
Workflow
```

---

# User Context

Có thể:

```text
timezone
working hours
preferences
stable routines
profile
```

---

# Temporal Context

```text
currentDate
currentTime
timezone
requestedDateRange
deadlineWindow
```

---

# Knowledge Context

```text
Document chunks
RAG evidence
Policy
SOP
```

---

# Workflow Context

```text
current plan
pending actions
dependencies
previous execution state
```

---

# Capability Context

Agent cần biết:

```text
available skills
available tools
permissions
provider status
```

để không plan action không thể thực hiện.

---

# Context Requirement Model

Intent Understanding output:

```ts
interface ContextRequirement {
  type: ContextType;

  required: boolean;

  scope?: unknown;

  freshness?: FreshnessRequirement;

  reason?: string;
}
```

---

# Example

User:

```text
"Chiều mai tôi rảnh lúc nào?"
```

Intent Understanding:

```json
{
  "intent": "FIND_FREE_TIME",

  "requiredContext": [
    {
      "type": "CALENDAR",
      "required": true
    },
    {
      "type": "TIMEZONE",
      "required": true
    },
    {
      "type": "WORKING_HOURS",
      "required": false
    }
  ]
}
```

---

# Phase 1: Receive Structured Intent

Input:

```json
{
  "userId": "",

  "intentResult": {
    "primaryGoal": {},
    "intents": [],
    "requiredContext": []
  }
}
```

Context Builder không nên bắt đầu từ raw user text nếu Structured Intent đã có.

---

# Phase 2: Build Context Retrieval Plan

Không gọi tất cả sources.

Tạo plan:

```json
{
  "reads": [
    {
      "source": "CALENDAR",
      "scope": "tomorrow afternoon",
      "required": true
    },
    {
      "source": "MEMORY",
      "keys": [
        "timezone",
        "workingHours"
      ],
      "required": false
    }
  ]
}
```

---

# GATE

Không retrieve source không liên quan chỉ vì source tồn tại.

---

# Phase 3: Determine Current Temporal Context

Agent phải biết:

```text
now
date
timezone
```

khi request có yếu tố thời gian.

Ví dụ:

```text
"ngày mai"
"tuần sau"
"hôm nay"
```

Context Builder cung cấp temporal context cho Time Resolver.

---

# Temporal Context Schema

```json
{
  "currentDateTime": "",
  "timezone": "",
  "locale": "",
  "requestedWindow": null
}
```

---

# Phase 4: Retrieve Conversation Context

Không đưa toàn bộ conversation.

Retrieve:

```text
recent relevant turns
active resource
pending action
previous intent
corrections
confirmation
```

---

# Conversation Relevance

User:

```text
"Đổi nó sang 9 giờ."
```

Need recent conversation.

User:

```text
"Hôm nay task nào quá hạn?"
```

Older conversation có thể không cần.

---

# Conversation Window

Không hard-code:

```text
last 20 messages always
```

Có thể dùng:

```text
semantic relevance
recent turns
workflow state
```

---

# Phase 5: Retrieve User Profile

Chỉ lấy profile field cần thiết.

Ví dụ Planner có thể cần:

```text
timezone
work role
```

Không cần:

```text
all personal profile fields
```

---

# Data Minimization

```text
Need timezone
→ retrieve timezone
```

Không:

```text
retrieve entire user profile
```

---

# Phase 6: Retrieve Memory

Memory query phải được tạo từ current intent.

Ví dụ:

```text
PLAN_STUDY
```

Relevant memory:

```text
working hours
study preference
session preference
routine
```

Không relevant:

```text
favorite dashboard color
```

---

# Memory Retrieval

```text
Context Builder
→ Memory Skill
→ relevant memories
```

Không query memory database trực tiếp nếu Memory Skill sở hữu domain.

---

# Important Rule

Memory:

```text
Preference
```

không tự trở thành:

```text
Hard Constraint
```

Context Builder phải preserve memory type.

---

# Phase 7: Retrieve Task Context

Nếu intent liên quan task:

read:

```text
target task
related subtasks
dependencies
relevant deadline
status
priority
```

Không đọc toàn bộ user task database nếu không cần.

---

# Example

```text
"Task này còn bao lâu?"
```

Need:

```text
target task
deadline
progress
estimate
```

Không cần 300 tasks khác.

---

# Phase 8: Retrieve Calendar Context

Intent:

```text
FIND_FREE_TIME
```

Need:

```text
events in relevant date range
timezone
working hours optional
```

Intent:

```text
UPDATE_EVENT
```

Need:

```text
target event
events around proposed new time
```

---

# Calendar Window Principle

Không:

```text
load 1 year calendar
```

nếu user hỏi chiều mai.

---

# Phase 9: Retrieve Reminder Context

Nếu:

```text
"Đổi giờ nhắc chấm công."
```

Need:

```text
matching reminder(s)
```

Không cần toàn bộ task/calendar nếu reminder standalone.

---

# Phase 10: Retrieve Document Context

Nếu current file selected:

Context Builder phải biết:

```text
documentId
filename
documentType
processingStatus
```

Không nhất thiết retrieve entire content.

---

# Phase 11: Retrieve RAG Context

Context Builder không tự vector search nội dung chuyên sâu.

Nó xác định:

```text
RAG context required
```

và delegate:

```text
RAGQA
```

---

# Separation

```text
Context Builder:
Which documents / knowledge scope?

RAG QA:
Which chunks answer the question?
```

---

# Phase 12: Retrieve Dataset Context

Nếu Data Analyst request:

Context Builder có thể retrieve:

```text
datasetId
sheet names
selected sheet
analysis history
business rules
```

Nhưng statistical computation thuộc Data Analyst.

---

# Phase 13: Retrieve Contact Context

User:

```text
"Hẹn lịch với Nam."
```

Context Builder có thể request:

```text
CONTACTS
```

Entity Resolution xử lý đúng Nam nào.

---

# Phase 14: Retrieve Workflow Context

Nếu request là follow-up trong workflow:

```text
pending plan
pending agent actions
last execution result
confirmation state
```

rất quan trọng.

---

# Example

Assistant trước tạo draft:

```text
4 events ready to create
```

User:

```text
"Tạo luôn."
```

Context Builder phải retrieve:

```text
pending action group
```

Không interpret thành request mới không liên quan.

---

# Phase 15: Retrieve Capability Context

Agent cần biết:

```text
calendar connected?
task database available?
RAG index available?
email available?
```

để Planner không tạo impossible plan.

---

# Capability Context Example

```json
{
  "calendar": {
    "read": true,
    "write": true
  },

  "email": {
    "available": false
  }
}
```

---

# Phase 16: Permission Check Before Retrieval

Không retrieve resource user không được phép đọc.

```text
permission check
→ retrieve
```

không:

```text
retrieve
→ then hide
```

---

# GATE

```text
NO READ PERMISSION
→ DO NOT ADD TO CONTEXT
```

---

# Phase 17: Normalize Context Records

Mọi source nên normalize thành context item.

```ts
interface ContextItem {
  id: string;

  type: ContextType;

  source: ContextSource;

  data: unknown;

  relevance: number;

  confidence: number;

  freshness: FreshnessLevel;

  authority: AuthorityLevel;

  scope?: string;

  retrievedAt?: DateTime;
}
```

---

# Phase 18: Add Provenance

Context item phải biết nguồn.

```json
{
  "source": {
    "type": "TASK_DATABASE",
    "resourceId": "task_123"
  }
}
```

---

# Phase 19: Freshness Assessment

Context có thể:

```text
REALTIME
FRESH
RECENT
STALE
UNKNOWN
```

---

# Example

Calendar events:

```text
REALTIME / FRESH
```

Stable preference:

```text
can be older
```

Task state from conversation 3 days ago:

```text
STALE
```

---

# Freshness Is Domain-Specific

Không hard-code một TTL cho mọi context.

Ví dụ:

```text
timezone
```

có thể stable.

```text
calendar availability
```

phải rất fresh.

---

# Phase 20: Detect Context Conflicts

Ví dụ:

Memory:

```text
workingHours 08:00–17:00
```

Current message:

```text
"Tuần này tôi làm ca tối."
```

Conflict.

Current instruction wins for current scope.

---

# Another Example

Conversation:

```text
Task deadline Friday
```

Task DB:

```text
Deadline Monday
```

Task DB wins.

---

# Conflict Schema

```json
{
  "field": "deadline",

  "sources": [
    {
      "source": "CONVERSATION",
      "value": "Friday"
    },
    {
      "source": "TASK_DATABASE",
      "value": "Monday"
    }
  ],

  "resolution": "TASK_DATABASE"
}
```

---

# Phase 21: Context Authority Levels

Can use:

```text
CURRENT_USER
PROVIDER_TRUTH
VERIFIED_RESULT
STRUCTURED_PROFILE
MEMORY
CONVERSATION
INFERENCE
```

Priority usually:

```text
CURRENT_USER
+
PROVIDER_TRUTH
```

tùy field.

---

# Important Nuance

Current user có thể nói:

```text
"Task đã xong rồi."
```

nhưng Task DB chưa update.

Context Builder phải preserve:

```text
user claims completed
DB says in progress
```

không âm thầm collapse nếu request là mutation.

Task Manager sẽ xử lý update.

---

# Phase 22: Context Conflict Resolution

Có ba modes:

```text
RESOLVE
PRESERVE_BOTH
REQUEST_CLARIFICATION
```

---

# RESOLVE

Khi authority rõ.

---

# PRESERVE_BOTH

Khi một source là user intent, một source là current system state.

Example:

```text
User wants new deadline Friday
Current DB deadline Monday
```

Both needed:

```text
currentState
desiredState
```

---

# REQUEST_CLARIFICATION

Khi:

```text
two equally authoritative sources
+
material difference
```

---

# Phase 23: Detect Missing Context

After retrieval:

compare:

```text
required context
vs
available context
```

---

# Missing Context Types

```text
REQUIRED_MISSING
OPTIONAL_MISSING
UNAVAILABLE
PERMISSION_DENIED
NOT_FOUND
```

---

# Example

CREATE_EVENT needs:

```text
timezone
```

If timezone unavailable and date/time interpretation depends on it:

```text
REQUIRED_MISSING
```

---

# Phase 24: Missing Context Strategy

If optional:

continue.

If required:

```text
retrieve alternative source
```

or flag orchestrator.

Do not hallucinate.

---

# Phase 25: Context Relevance Scoring

Not every retrieved item enters final context.

Conceptual score:

```text
ContextScore =
IntentRelevance
× SourceAuthority
× Freshness
× Confidence
× ScopeMatch
```

---

# Relevance > Recency

A highly relevant memory from months ago may beat an irrelevant message from 10 minutes ago.

---

# Phase 26: Scope Matching

Context scope:

```text
GLOBAL
PROJECT
DOCUMENT
TASK
DATE_RANGE
WORKSPACE
```

Example:

Project-specific memory must not automatically apply globally.

---

# Phase 27: Remove Redundant Context

Deduplicate:

```text
same task repeated
same calendar event
same memory
same document chunk
same fact from repeated chat
```

---

# Context Deduplication

Can use:

```text
resourceId
content hash
semantic similarity
```

---

# Phase 28: Context Compression

Final context should be compact.

Instead of:

```text
User: I work Monday...
Assistant...
User...
```

Use:

```json
{
  "workingHours": {
    "Mon-Fri": "08:00-17:00"
  }
}
```

---

# Compression Principle

Preserve:

```text
dates
numbers
negation
conditions
dependencies
source
confidence
```

---

# Do Not Over-Compress

```text
"Do not schedule after 18:00"
```

must not become:

```text
"prefers before 18:00"
```

Hard constraint would become soft.

---

# Phase 29: Separate Facts / Preferences / Constraints

Final context should classify.

```json
{
  "facts": [],
  "constraints": [],
  "preferences": [],
  "resources": [],
  "knowledge": []
}
```

---

# Why Important

Planner needs to know:

```text
work shift = HARD constraint
```

versus:

```text
likes studying evening = PREFERENCE
```

---

# Phase 30: Separate Current State / Desired State

Critical for mutations.

Example:

```text
Current event:
14:00

User wants:
16:00
```

Final context:

```json
{
  "currentState": {
    "start": "14:00"
  },

  "desiredState": {
    "start": "16:00"
  }
}
```

Do not overwrite current state before execution.

---

# Phase 31: Entity Candidate Context

Context Builder may supply candidates for Entity Resolution.

User:

```text
"Họp với Nam."
```

Context Builder:

```json
{
  "entityCandidates": [
    {
      "type": "CONTACT",
      "id": "...",
      "name": "Nguyễn Văn Nam"
    }
  ]
}
```

Entity Resolution decides exact match.

---

# Phase 32: Context for Multi-Intent

Example:

```text
"Xem lịch, tìm giờ rảnh rồi tạo lịch học."
```

Context may be shared.

```text
Calendar read
```

should not execute twice for each intent if same range.

---

# Shared Context Optimization

```text
Intent 1 ─┐
Intent 2 ─┼→ shared calendar context
Intent 3 ─┘
```

---

# Phase 33: Parallel Context Retrieval

Independent reads can run parallel:

```text
tasks
calendar
memory
profile
```

when needed.

---

# Example

Planner needs:

```text
tasks + calendar + working hours
```

Can retrieve concurrently.

---

# Phase 34: Sequential Context Retrieval

Some context depends on prior resolution.

Example:

```text
"Nhắc tôi trước deadline của task đó."
```

Need:

```text
resolve task
→ get task
→ get deadline
```

Not all parallel.

---

# Phase 35: Context Caching

Safe cache candidates:

```text
timezone
stable profile
skill capabilities
stable memory
```

Short-lived cache:

```text
task state
calendar events
reminders
```

---

# Cache Key

Should include:

```text
userId
resourceId
version
scope
```

---

# Phase 36: Cache Invalidation

When:

```text
task updated
calendar changed
memory updated
document changed
```

invalidate relevant cache.

---

# Phase 37: Resource Versioning

Context item can have:

```text
resourceVersion
updatedAt
```

for stale detection.

---

# Phase 38: Document Version Awareness

If active document has:

```text
v1
v2
```

Context Builder should expose version metadata to RAG QA.

---

# Phase 39: Context Budget

Agent context is limited.

Must manage:

```text
tokenBudget
resourceBudget
chunkBudget
```

---

# Suggested Priority Under Budget

```text
1. Current request
2. Required current state
3. Hard constraints
4. Critical evidence
5. Relevant preferences
6. Supporting history
```

---

# Remove First

When over budget remove:

```text
irrelevant old conversation
duplicate facts
low-confidence inference
verbose provenance
```

not critical constraints.

---

# Phase 40: Build Agent Context

Recommended structure:

```ts
interface AgentContext {
  user: UserContext;

  request: RequestContext;

  temporal: TemporalContext;

  conversation: ConversationContext;

  facts: ContextFact[];

  constraints: ContextConstraint[];

  preferences: ContextPreference[];

  resources: ResourceContext[];

  knowledge: KnowledgeContext[];

  workflow: WorkflowContext;

  capabilities: CapabilityContext;

  conflicts: ContextConflict[];

  missing: MissingContext[];

  metadata: ContextMetadata;
}
```

---

# Example Agent Context

```json
{
  "user": {
    "id": "user_123",
    "timezone": "Asia/Ho_Chi_Minh"
  },

  "request": {
    "goal": "Find 2 hours to study tomorrow evening"
  },

  "temporal": {
    "requestedDate": "2026-08-15",
    "timeWindow": "evening"
  },

  "constraints": [
    {
      "type": "DURATION",
      "value": 120,
      "strength": "HARD"
    }
  ],

  "preferences": [
    {
      "key": "preferredStudyPeriod",
      "value": "evening"
    }
  ],

  "resources": [
    {
      "type": "CALENDAR",
      "events": []
    }
  ],

  "conflicts": [],

  "missing": []
}
```

---

# Phase 41: Context Quality Check

Before deliver:

check:

```text
required context available?
source known?
stale critical data?
conflicting facts?
wrong user scope?
duplicate resources?
token budget exceeded?
```

---

# GATE

Context with unresolved critical conflict must not silently pass into destructive execution.

---

# Phase 42: Context Completeness

Can report:

```text
COMPLETE
PARTIAL
INSUFFICIENT
```

---

# Example

Planner context:

```text
Calendar available
Tasks available
Memory unavailable
```

May be:

```text
PARTIAL
```

but still usable if memory optional.

---

# Phase 43: Context Confidence

Overall confidence can reflect:

```text
required source availability
freshness
conflict level
entity resolution
```

Do not average random scores blindly.

---

# Phase 44: Context Handoff to Planner

Planner should receive:

```text
goal
tasks
calendar
constraints
preferences
deadline
working hours
```

Not raw database dumps.

---

# Phase 45: Context Handoff to Skill Router

Skill Router needs:

```text
resolved intents
available data
capabilities
required skills
missing dependencies
```

---

# Phase 46: Context Handoff to Task Manager

Example:

```text
current task
requested patch
dependencies
related calendar/reminder IDs
```

---

# Phase 47: Context Handoff to Calendar Assistant

```text
target event
relevant date window
timezone
existing nearby events
requested new state
```

---

# Phase 48: Context Handoff to Reminder

```text
target reminder
linked task/event
timezone
current recurrence
requested change
```

---

# Phase 49: Context Handoff to RAG QA

```text
activeDocumentIds
collection scope
active topic
conversation reference
```

RAG QA retrieves chunks.

---

# Phase 50: Context Handoff to Data Analyst

```text
datasetId
selected sheet
business rules
requested filters
```

---

# Phase 51: Context Handoff to Safety

Safety needs:

```text
current resource
desired mutation
permissions
linked resources
scope
```

---

# Input Schema

```json
{
  "userId": "",

  "intentResult": {},

  "conversationState": {
    "conversationId": "",
    "activeResource": null,
    "pendingAction": null
  },

  "options": {
    "maxContextTokens": null,
    "allowMemory": true,
    "allowRAG": true
  }
}
```

---

# Output Schema

```json
{
  "skill": "context-builder",

  "status": "COMPLETE",

  "context": {
    "user": {},
    "request": {},
    "temporal": {},
    "conversation": {},
    "facts": [],
    "constraints": [],
    "preferences": [],
    "resources": [],
    "knowledge": [],
    "workflow": {},
    "capabilities": {}
  },

  "conflicts": [],

  "missingContext": [],

  "retrievals": [],

  "confidence": 0,

  "warnings": []
}
```

---

# Context Builder Result

```ts
interface ContextBuilderResult {
  success: boolean;

  status:
    | "COMPLETE"
    | "PARTIAL"
    | "INSUFFICIENT";

  context: AgentContext;

  conflicts: ContextConflict[];

  missingContext: MissingContext[];

  retrievals: ContextRetrievalResult[];

  confidence: number;

  warnings: string[];

  error?: ContextBuilderError;
}
```

---

# Error Types

```text
CONTEXT_REQUIREMENT_INVALID

CONVERSATION_CONTEXT_UNAVAILABLE

USER_PROFILE_UNAVAILABLE
MEMORY_UNAVAILABLE

TASK_CONTEXT_UNAVAILABLE
CALENDAR_CONTEXT_UNAVAILABLE
REMINDER_CONTEXT_UNAVAILABLE

DOCUMENT_CONTEXT_UNAVAILABLE
RAG_CONTEXT_UNAVAILABLE
DATASET_CONTEXT_UNAVAILABLE

CONTACT_CONTEXT_UNAVAILABLE

PERMISSION_DENIED

RESOURCE_NOT_FOUND

STALE_CONTEXT
CONFLICTING_CONTEXT

CONTEXT_BUDGET_EXCEEDED

REQUIRED_CONTEXT_MISSING

CONTEXT_BUILD_FAILED
PARTIAL_CONTEXT
```

---

# Recovery

## Memory unavailable

If optional:

```text
continue without memory
```

If memory is required for a specific operation:

flag.

Do not invent preference.

---

# Calendar unavailable

If user only wants tentative planning:

can provide:

```text
provisional context
```

but flag:

```text
calendar not verified
```

Do not claim free time is real.

---

# Task unavailable

Do not rely on conversation task state as guaranteed current truth.

---

# Document unavailable

Do not use filename or memory to invent document contents.

---

# Conflicting context

Preserve conflict and apply authority rules.

If still unresolved and material:

flag orchestrator.

---

# Context budget exceeded

Compress/remove low-value context.

Do not truncate critical constraint arbitrarily.

---

# Partial Context

Return usable data + explicit missing sources.

---

# Anti-Patterns

## 1. Load Everything

Không.

---

## 2. Entire Chat History Every Turn

Không.

---

## 3. Memory as Source of Truth for Dynamic State

Không.

---

## 4. Old Conversation Overrides Database

Không.

---

## 5. Current DB Overrides User Desired State

Không collapse current and desired state.

---

## 6. Preference = Constraint

Không.

---

## 7. No Provenance

Không.

---

## 8. No Freshness Metadata

Không.

---

## 9. Ignore Conflicting Sources

Không.

---

## 10. Retrieve Unauthorized Resources

Không.

---

## 11. Cross-User Context Leakage

Tuyệt đối không.

---

## 12. RAG Search for Every Request

Không.

---

## 13. Memory Search for Every Request

Không nếu không cần.

---

## 14. Full Calendar for Simple Query

Không.

---

## 15. Full Task DB for One Task

Không.

---

## 16. Over-Compression

Không làm mất:

```text
negation
deadline
units
hard constraints
```

---

## 17. No Context Budget

Không.

---

## 18. Stale Cache as Current Truth

Không.

---

## 19. Inference Stored as Fact

Không.

---

## 20. AI Fills Missing Context

Không hallucinate.

---

## 21. Context Builder Executes Actions

Không.

---

## 22. Duplicate Context Entries

Không.

---

## 23. Wrong Scope Memory

Không apply project-specific memory globally.

---

## 24. Entire Document Into Context

Không nếu RAG có thể retrieve precise evidence.

---

## 25. Raw Data Dump to Planner

Không.

Normalize first.

---

# Deterministic Responsibilities

Code nên xử lý:

```text
permission filtering
resource IDs
date-range filtering
freshness checks
cache version
deduplication
token counting
context schema validation
source ranking rules
```

---

# LLM Responsibilities

LLM phù hợp cho:

```text
semantic relevance
conversation summarization
context requirement refinement
semantic conflict interpretation
context compression
```

LLM không quyết định authorization.

---

# Performance

## Fetch Only Required Context

Intent Result là query plan đầu tiên.

---

# Parallel Retrieval

Nếu independent:

```text
Memory ─────┐
Tasks ──────┼→ Context Builder
Calendar ───┤
Profile ────┘
```

---

# Lazy Retrieval

Không lấy RAG chunks trước nếu chưa biết user cần hỏi document.

---

# Progressive Context

Có thể:

```text
Initial Context
→ Planner asks for additional context
→ Context Builder retrieves more
```

Thay vì tải mọi thứ từ đầu.

---

# Context Cache

Use:

```text
short TTL dynamic
longer TTL stable
```

theo domain.

---

# Context Hash

Có thể tạo:

```text
contextHash
```

để trace reasoning/execution dùng context version nào.

---

# Observability

Log:

```text
requestId
userId

intentIds

requestedSources
retrievedSources

contextItemCount
selectedItemCount

conflictCount
missingContextCount

contextTokens

cacheHits
cacheMisses

retrievalLatency
buildLatency

contextStatus
errorCode
```

Không log:

```text
password
tokens
API keys
full private raw data unnecessarily
```

---

# Testing

Phải test ít nhất:

## Simple Task Query

```text
"Hôm nay tôi có task gì?"
```

Only task context.

---

# Calendar Availability

```text
"Chiều mai tôi rảnh lúc nào?"
```

Calendar + timezone.

---

# Planner Request

```text
"Sắp lịch hoàn thành project."
```

Need:

```text
tasks
calendar
deadline
preferences
constraints
```

---

# Memory Preference

Stored:

```text
likes evening study
```

Planner context includes preference.

---

# Current Request Override Memory

Memory:

```text
study evening
```

User:

```text
"Hôm nay xếp buổi sáng."
```

Context:

```text
desired = morning
preference = evening
```

Current request wins.

---

# Task DB vs Conversation

Conversation outdated.

Task DB wins for current state.

---

# Current vs Desired State

Update event.

Must preserve both states.

---

# Missing Calendar

Planning request still returns PARTIAL, not invented free time.

---

# Optional Memory Missing

Does not block.

---

# Required Resource Missing

Returns REQUIRED_CONTEXT_MISSING.

---

# Conversation Reference

```text
"Dời nó sang 9h."
```

retrieve recent resource context.

---

# Pending Confirmation

```text
"Làm đi."
```

retrieve exact pending action.

---

# Multi-Intent

Task + calendar context fetched efficiently.

---

# Shared Context

Same calendar read reused across dependent intents.

---

# Conflicting Memory

Current explicit instruction wins.

---

# Cross-User Security

Never retrieve another user's resources.

---

# Context Budget

Large chat history compressed.

---

# Document QA

Only document scope sent to RAG, not full docs.

---

# Data Analysis

Dataset metadata only unless Data Analyst needs content.

---

# Stale Cache

Updated task invalidates cached version.

---

# Hard / Soft Constraint

Preserved correctly.

---

# Permission Denied

Resource excluded.

---

# Capability Context

Planner knows unavailable provider.

---

# Acceptance Criteria

Context Builder được xem là hoàn chỉnh khi có thể:

1. Nhận Structured Intent.
2. Xác định required context.
3. Tạo retrieval plan.
4. Retrieve conversation context.
5. Retrieve profile.
6. Retrieve memory.
7. Retrieve tasks.
8. Retrieve calendar.
9. Retrieve reminders.
10. Retrieve document metadata.
11. Route RAG context.
12. Retrieve dataset metadata.
13. Retrieve contact candidates.
14. Retrieve workflow context.
15. Retrieve capability context.
16. Check permission trước retrieval.
17. Không cross-user leakage.
18. Normalize context records.
19. Giữ provenance.
20. Đánh giá freshness.
21. Đánh giá authority.
22. Detect conflicting context.
23. Resolve conflicts.
24. Preserve current vs desired state.
25. Detect missing context.
26. Phân biệt required/optional missing.
27. Rank relevance.
28. Filter irrelevant context.
29. Deduplicate context.
30. Compress context.
31. Không mất hard constraints.
32. Tách facts/preferences/constraints.
33. Support entity-resolution candidates.
34. Support multi-intent context.
35. Reuse shared context.
36. Parallelize independent retrievals.
37. Support sequential retrieval.
38. Support caching.
39. Support cache invalidation.
40. Support resource versions.
41. Support document versions.
42. Manage context token budget.
43. Build structured AgentContext.
44. Validate context quality.
45. Return COMPLETE/PARTIAL/INSUFFICIENT.
46. Provide context to Planner.
47. Provide context to Skill Router.
48. Provide context to Task Manager.
49. Provide context to Calendar Assistant.
50. Provide context to Reminder.
51. Provide context to RAG QA.
52. Provide context to Data Analyst.
53. Provide context to Safety.
54. Avoid loading everything.
55. Avoid using stale memory as truth.
56. Avoid entire chat history injection.
57. Avoid raw database dumps into LLM.
58. Never hallucinate missing context.
59. Support progressive retrieval.
60. Support observability.

---

# Final Rule

Context Builder không chỉ phải làm:

```text
Load User Context
```

Nó phải vận hành:

```text
Structured Intent
      ↓
Determine Context Requirements
      ↓
Determine Sources
      ↓
Permission Check
      ↓
Retrieve Current Message / Conversation
      ↓
Retrieve Profile
      ↓
Retrieve Memory
      ↓
Retrieve Task / Calendar / Reminder
      ↓
Resolve Documents / Data / Contacts
      ↓
Retrieve Workflow State
      ↓
Retrieve Capability State
      ↓
Normalize
      ↓
Attach Provenance
      ↓
Assess Freshness
      ↓
Assess Authority
      ↓
Detect Conflicts
      ↓
Resolve / Preserve Conflicts
      ↓
Detect Missing Context
      ↓
Rank Relevance
      ↓
Deduplicate
      ↓
Compress
      ↓
Respect Context Budget
      ↓
Build AgentContext
      ↓
Quality Check
      ↓
Planner / Router / Domain Skills
```

Luôn tuân thủ:

```text
MORE CONTEXT
≠
BETTER CONTEXT
```

```text
RELEVANT CONTEXT
>
LARGE CONTEXT
```

```text
CURRENT USER REQUEST
>
MEMORY
```

```text
CURRENT DATABASE STATE
>
STALE CONVERSATION STATE
```

```text
PREFERENCE
≠
HARD CONSTRAINT
```

```text
CURRENT STATE
≠
DESIRED STATE
```

```text
MEMORY
≠
TASK DATABASE
```

```text
MEMORY
≠
CALENDAR DATABASE
```

```text
DOCUMENT METADATA
≠
DOCUMENT EVIDENCE
```

```text
STALE CONTEXT
≠
CURRENT TRUTH
```

```text
UNAUTHORIZED RESOURCE
→ NEVER ENTER CONTEXT
```

```text
MISSING CONTEXT
→ DO NOT HALLUCINATE
```

```text
CONFLICTING CONTEXT
→ RESOLVE OR EXPOSE
```

```text
CONTEXT BUILDER
≠
ACTION EXECUTOR
```

Mục tiêu cuối cùng:

**Context Builder Skill phải giúp TamCam AI luôn suy nghĩ dựa trên đúng dữ liệu: biết user đang nói về resource nào, biết trạng thái thật hiện tại, nhớ đúng những preference cần thiết, lấy đúng task/calendar/document liên quan, loại bỏ dữ liệu thừa và cũ, xử lý context mâu thuẫn, đồng thời tạo một AgentContext nhỏ gọn nhưng đủ mạnh để Planner và các skill phía sau đưa ra quyết định chính xác.**