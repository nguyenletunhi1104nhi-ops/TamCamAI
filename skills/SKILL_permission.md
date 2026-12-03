---
name: permission
description: "Kiểm tra quyền truy cập và quyền thao tác của user, workflow hoặc AI Agent trước khi TamCam AI đọc, tạo, sửa, xóa, chia sẻ hoặc thực hiện hành động trên resource. Skill xác định actor, resource, owner, workspace, role, requested operation và effective permissions; hỗ trợ RBAC/ABAC/resource ownership, shared resources, delegated workflow execution, least privilege, permission inheritance, permission re-check tại runtime và deny-by-default khi không đủ bằng chứng. Permission Skill không tự thực hiện business action, không thay thế Safety/Confirmation và không cho phép user confirmation vượt qua authorization."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: authorization-governance
  type: governance-skill
---

# Permission Skill

## Purpose

Permission Skill là **Authorization & Resource Access Control Layer** của TamCam AI.

Nó trả lời:

```text id="perm001"
AI đang hành động thay ai?
Resource thuộc về ai?
Resource nằm trong workspace nào?
Actor có quyền đọc không?
Có quyền sửa không?
Có quyền xóa không?
Có quyền share/send không?
Workflow có được phép thực hiện action này không?
```

Pipeline:

```text id="perm002"
Proposed Action
      ↓
Identify Actor
      ↓
Identify Resource
      ↓
Identify Workspace / Owner
      ↓
Resolve Required Permission
      ↓
Load Role / Policy / Grants
      ↓
Evaluate Authorization
      ↓
ALLOW / DENY / CONDITIONAL
      ↓
Safety / Confirmation
      ↓
Execution
```

Mục tiêu:

**Không có action nào được phép chạm vào dữ liệu thật nếu hệ thống chưa chứng minh actor có đúng quyền đối với đúng resource và đúng operation.**

---

# Position in Agent Architecture

Recommended:

```text id="perm003"
USER
 ↓
Intent Understanding
 ↓
Context Builder
 ↓
Entity Resolution
 ↓
Planner / Domain Skill
 ↓
Permission
 ↓
Safety / Confirmation
 ↓
Tool Executor
 ↓
Verification
 ↓
Audit
```

Permission cũng phải được dùng:

```text id="perm004"
BEFORE RESOURCE READ
```

khi dữ liệu có access control.

---

# Core Principle

```text id="perm005"
NO VERIFIED PERMISSION
→ NO ACTION
```

---

# Second Core Principle

```text id="perm006"
USER CONFIRMED
≠
USER AUTHORIZED
```

Ví dụ user nói:

```text id="perm007"
"Xóa file của nhân viên B."
```

và sau đó:

```text id="perm008"
"Đúng, xóa đi."
```

Nếu user không có DELETE permission:

```text id="perm009"
DENY
```

Confirmation không tạo thêm quyền.

---

# Third Core Principle

**DENY BY DEFAULT.**

Nếu hệ thống không xác định được permission:

```text id="perm010"
UNKNOWN
```

không được interpret thành:

```text id="perm011"
ALLOW
```

---

# Fourth Core Principle

```text id="perm012"
READ
≠
WRITE
≠
DELETE
≠
SHARE
```

User có quyền xem resource không có nghĩa có quyền sửa/xóa/share.

---

# Fifth Core Principle

**PERMISSION PHẢI GẮN VỚI RESOURCE VÀ OPERATION CỤ THỂ.**

Không:

```text id="perm013"
"user is admin somewhere"
→ can do everything everywhere
```

Phải biết:

```text id="perm014"
actor
resource
workspace
operation
scope
```

---

# Sixth Core Principle

```text id="perm015"
PERMISSION AT PLAN TIME
≠
PERMISSION AT EXECUTION TIME
```

Permission có thể thay đổi.

Workflow chạy ngày mai phải re-check quyền ngày mai.

---

# When to Use This Skill

Use Permission Skill trước:

- read private resource
- search restricted data
- create resource trong workspace
- update task
- delete task
- update/delete calendar
- shared calendar mutation
- create/send notification tới người khác
- send email
- read employee data
- modify employee data
- read KPI restricted data
- modify office workflow
- delete document
- share document
- access dataset
- edit dataset
- workflow automation execution
- workflow acting on behalf of user
- bulk actions
- cross-workspace actions
- admin operations

---

# Permission Operations

Recommended canonical actions:

```text id="perm016"
READ
LIST
SEARCH

CREATE
UPDATE
DELETE

EXECUTE
CANCEL

SHARE
INVITE
SEND

EXPORT
IMPORT

MANAGE
ADMIN
```

---

# Resource Types

```text id="perm017"
USER_PROFILE

TASK
PROJECT

CALENDAR
CALENDAR_EVENT

REMINDER

DOCUMENT
FILE
FOLDER

DATASET
SHEET

WORKFLOW
AUTOMATION

NOTIFICATION

CONTACT

EMPLOYEE
SELLER
CUSTOMER
ORDER
TICKET

OFFICE_CASE
REPORT

MEMORY

WORKSPACE
```

---

# Permission Decision

Canonical statuses:

```text id="perm018"
ALLOW
DENY
CONDITIONAL
UNKNOWN
```

---

# ALLOW

Actor has required permission.

---

# DENY

Actor explicitly lacks permission or policy blocks operation.

---

# CONDITIONAL

Permission may be allowed only under constraints.

Example:

```text id="perm019"
can update own tasks
but not tasks assigned to another department
```

---

# UNKNOWN

System cannot resolve policy/resource/identity.

Safe default:

```text id="perm020"
DENY EXECUTION
```

until resolved.

---

# Permission Model

```ts id="perm021"
interface PermissionDecision {
  actorId: string;

  actorType: ActorType;

  resourceType: string;

  resourceId?: string;

  operation: PermissionOperation;

  decision:
    | "ALLOW"
    | "DENY"
    | "CONDITIONAL"
    | "UNKNOWN";

  scope?: PermissionScope;

  reasonCodes: string[];

  policyIds?: string[];

  constraints?: PermissionConstraint[];

  evaluatedAt: DateTime;
}
```

---

# Actor Types

```text id="perm022"
USER
AI_AGENT
WORKFLOW
SYSTEM
ADMIN
SERVICE
```

---

# Important Actor Principle

AI Agent usually acts:

```text id="perm023"
ON BEHALF OF USER
```

not as globally privileged system.

---

# Delegated Actor Model

```ts id="perm024"
interface PermissionActor {
  type:
    | "USER"
    | "AI_AGENT"
    | "WORKFLOW"
    | "SYSTEM"
    | "ADMIN";

  id: string;

  delegatedBy?: string;

  workspaceId?: string;
}
```

---

# Example

```json id="perm025"
{
  "type": "AI_AGENT",
  "id": "tamcam-agent",
  "delegatedBy": "user_123"
}
```

Effective authorization should usually be constrained by:

```text id="perm026"
user_123 permissions
```

---

# Phase 1: Receive Structured Action

Input:

```json id="perm027"
{
  "actor": {},
  "action": {
    "type": "task.delete",
    "targetId": "task_123"
  }
}
```

Do not authorize based only on:

```text id="perm028"
raw user text
```

---

# Phase 2: Resolve Actor

Need exact:

```text id="perm029"
userId
workflowId
agent delegation
workspace context
```

---

# GATE

Unknown actor:

```text id="perm030"
ACTOR_UNKNOWN
→ DENY
```

---

# Phase 3: Resolve Resource

Need:

```text id="perm031"
resourceType
resourceId
workspaceId
ownerId
```

Entity Resolution should normally supply target.

---

# GATE

Mutation + unknown target:

```text id="perm032"
NO PERMISSION EVALUATION AS ALLOW
```

Return:

```text id="perm033"
RESOURCE_UNRESOLVED
```

---

# Phase 4: Determine Requested Operation

Map domain action:

```text id="perm034"
task.create
→ CREATE TASK
```

```text id="perm035"
task.update
→ UPDATE TASK
```

```text id="perm036"
calendar.delete
→ DELETE CALENDAR_EVENT
```

---

# Important Rule

Permission checks canonical operation.

Do not let arbitrary tool method names define authorization.

---

# Phase 5: Load Resource Metadata

Read minimal metadata:

```text id="perm037"
ownerId
workspaceId
visibility
resource status
permission inheritance parent
```

Do not retrieve full sensitive payload just to check permission.

---

# Phase 6: Ownership Check

Possible:

```text id="perm038"
OWNER
NON_OWNER
SHARED
SYSTEM_RESOURCE
UNKNOWN
```

---

# Ownership Is Not The Whole Permission Model

Owner often has broad access, but:

```text id="perm039"
ownership
≠
automatic unrestricted permission
```

Product policy may still restrict certain actions.

---

# Phase 7: Workspace Scope

Check:

```text id="perm040"
actor workspace
resource workspace
shared workspace
```

---

# GATE

Private workspace mismatch:

```text id="perm041"
WORKSPACE_SCOPE_VIOLATION
→ DENY
```

---

# Phase 8: Role Resolution

Possible roles:

```text id="perm042"
OWNER
ADMIN
MANAGER
EDITOR
MEMBER
VIEWER
GUEST
```

Do not hard-code these as universal; product may define own roles.

---

# Role Assignment Model

```ts id="perm043"
interface RoleAssignment {
  userId: string;

  workspaceId: string;

  roleId: string;

  active: boolean;
}
```

---

# Phase 9: RBAC Evaluation

RBAC:

```text id="perm044"
Role
→ Permissions
```

Example:

```text id="perm045"
VIEWER
→ READ
```

```text id="perm046"
EDITOR
→ READ + CREATE + UPDATE
```

```text id="perm047"
ADMIN
→ broader management operations
```

Policy must be product-defined.

---

# Phase 10: ABAC Evaluation

Some permissions depend on attributes:

```text id="perm048"
actor.department
resource.department

actor.id == resource.ownerId

task.status

resource.sensitivity

time
workspace
```

---

# Example

Policy:

```text id="perm049"
User can edit tasks
IF task.ownerId == userId
```

---

# ABAC Condition

```ts id="perm050"
interface PermissionCondition {
  subjectAttribute: string;

  operator:
    | "EQ"
    | "NEQ"
    | "IN"
    | "CONTAINS";

  resourceAttribute?: string;

  value?: unknown;
}
```

---

# Phase 11: Resource-Level Grants

Resource may have direct shares:

```text id="perm051"
user_123 → EDIT
user_456 → VIEW
```

These may override/default inherited policy according to product rules.

---

# Phase 12: Permission Inheritance

Example:

```text id="perm052"
Workspace
  ↓
Project
  ↓
Task
```

Task may inherit project permission.

---

# Inheritance Must Be Explicit

Do not assume all resources inherit.

---

# Phase 13: Parent Resource Permission

Example document in folder.

Permission may derive from:

```text id="perm053"
folder
workspace
document-specific grant
```

---

# Phase 14: Deny Rules

If architecture supports explicit DENY:

```text id="perm054"
DENY
>
ALLOW
```

where product policy defines.

Important for restricted resources.

---

# Phase 15: Least Privilege

Agent should request only needed permission.

Example:

Need:

```text id="perm055"
READ calendar
```

Do not require:

```text id="perm056"
MANAGE calendar
```

---

# Core Principle

```text id="perm057"
MINIMUM REQUIRED PERMISSION
```

---

# Phase 16: Create Permission

CREATE differs because resource may not exist yet.

Check target container:

```text id="perm058"
Can user CREATE task in project X?
Can user CREATE event in calendar Y?
Can user CREATE document in folder Z?
```

---

# Phase 17: Update Permission

Check:

```text id="perm059"
can update resource?
```

Maybe field-level restrictions.

---

# Phase 18: Field-Level Permission

Example:

Employee manager can update:

```text id="perm060"
notes
status
```

but not:

```text id="perm061"
salary
role
permissions
```

---

# Field-Level Permission Model

```ts id="perm062"
interface FieldPermission {
  field: string;

  read: boolean;

  write: boolean;
}
```

---

# Phase 19: Delete Permission

DELETE should usually require distinct permission.

```text id="perm063"
UPDATE
≠
DELETE
```

---

# Phase 20: Share Permission

User may own resource but still not have:

```text id="perm064"
SHARE
```

if organization policy blocks sharing.

---

# Phase 21: Send / Invite Permission

External side effect operations:

```text id="perm065"
SEND
INVITE
```

may require:

```text id="perm066"
recipient permission
resource access
communication capability
```

---

# Phase 22: Export Permission

Data export may need stricter permission than READ.

```text id="perm067"
READ DATASET
≠
EXPORT DATASET
```

---

# Phase 23: Bulk Permission

For bulk actions:

permission must be evaluated for exact resource set.

Example:

```text id="perm068"
100 tasks
```

Could result:

```text id="perm069"
90 allowed
10 denied
```

---

# Bulk Permission Result

```ts id="perm070"
interface BulkPermissionResult {
  requested: number;

  allowed: number;

  denied: number;

  unknown: number;

  resources: ResourcePermissionResult[];
}
```

---

# Important Rule

```text id="perm071"
90/100 allowed
≠
permission for all 100
```

---

# Phase 24: Mixed Permission Handling

Default:

```text id="perm072"
PARTIAL_AUTHORIZATION
```

Then planner/safety decides whether:

```text id="perm073"
execute allowed subset
```

or stop based on user intent/policy.

---

# Phase 25: Workflow Permission

Workflow executes later.

At workflow creation:

check:

```text id="perm074"
user is allowed to configure workflow
```

At runtime:

check again:

```text id="perm075"
user still has required permission
```

---

# Important Rule

```text id="perm076"
WORKFLOW CREATED
≠
PERMANENT PERMISSION GRANT
```

---

# Phase 26: Delegation

Workflow may act:

```text id="perm077"
delegatedBy user_123
```

Effective permissions should not silently exceed delegator's authorized scope.

---

# Phase 27: Permission Revocation

If user's role changes:

future workflow actions must respect new permissions.

Do not cache old authorization forever.

---

# Phase 28: Permission Expiry

Some grants may expire:

```text id="perm078"
temporary editor access until Friday
```

Check:

```text id="perm079"
validFrom
validUntil
```

---

# Phase 29: Shared Resources

Calendar/file/project may be shared.

Need distinguish:

```text id="perm080"
owner
editor
viewer
guest
```

---

# Example

Shared calendar:

User can:

```text id="perm081"
READ
```

but cannot:

```text id="perm082"
DELETE_EVENT
```

---

# Phase 30: Resource Sensitivity

Resource may have:

```text id="perm083"
NORMAL
RESTRICTED
CONFIDENTIAL
```

Permissions may depend on classification.

---

# Phase 31: Sensitive Fields

Even if resource readable:

some fields may be masked.

Example:

```text id="perm084"
employee profile readable
salary not readable
```

Context Builder should receive only permitted fields.

---

# Phase 32: Permission Filtering Before Context

Very important:

```text id="perm085"
Permission
→ Context Retrieval
```

not:

```text id="perm086"
Retrieve private data
→ then decide user cannot see it
```

---

# Phase 33: Search Permission

Search itself must be scoped.

User without access should not see unauthorized resource titles in search candidates.

---

# Entity Resolution Integration

Entity Resolution candidate query must filter unauthorized resources.

```text id="perm087"
Unauthorized entity
→ never candidate
```

---

# Phase 34: RAG Permission

RAG retrieval must filter:

```text id="perm088"
userId
workspace
document permissions
```

before returning chunks.

---

# Critical Rule

```text id="perm089"
UNAUTHORIZED DOCUMENT
→ NEVER ENTER RAG CONTEXT
```

---

# Phase 35: Memory Permission

Memory is user-scoped.

```text id="perm090"
user A
→ cannot read/write user B memory
```

---

# Phase 36: Task Permission

Check:

```text id="perm091"
owner
assignee
project
workspace
operation
```

---

# Phase 37: Calendar Permission

Check:

```text id="perm092"
calendar access
event ownership
shared permissions
attendee role
```

Being attendee does not necessarily mean edit rights.

---

# Phase 38: Reminder Permission

Private reminder generally user-scoped.

Linked resource permission still matters if reminder exposes restricted content.

---

# Phase 39: Document Permission

Operations:

```text id="perm093"
READ
EDIT
DELETE
SHARE
EXPORT
```

must be independent.

---

# Phase 40: Dataset Permission

Support:

```text id="perm094"
READ
ANALYZE
EDIT
DELETE
EXPORT
```

---

# Phase 41: Notification Permission

Current user in-app notification:

usually user-scoped.

External recipient send may require:

```text id="perm095"
SEND
```

and recipient resolution.

---

# Phase 42: Office Admin Permission

Important for:

```text id="perm096"
employee
KPI
ticket
approval
HR
business records
```

Use organization policies.

---

# Phase 43: Admin Permission

Admin does not necessarily bypass every security boundary.

Use exact admin scopes.

Example:

```text id="perm097"
WORKSPACE_ADMIN
```

doesn't automatically mean:

```text id="perm098"
GLOBAL_SYSTEM_ADMIN
```

---

# Phase 44: Service / System Actor

Background services may have technical permissions.

But Workflow should still carry user/business authorization context where required.

---

# Phase 45: Technical Permission vs Business Permission

Distinguish:

```text id="perm099"
OAuth token allows API write
```

from:

```text id="perm100"
user/business policy authorizes write
```

Both may be needed.

---

# Critical Principle

```text id="perm101"
PROVIDER TOKEN ACCESS
≠
BUSINESS AUTHORIZATION
```

---

# Phase 46: Capability Permission

Tool may be connected but user not permitted to perform certain actions.

```text id="perm102"
TOOL_AVAILABLE
≠
ACTION_AUTHORIZED
```

---

# Phase 47: Decision Reasons

Permission result should provide reason codes.

Examples:

```text id="perm103"
OWNER_ALLOWED
ROLE_ALLOWED
RESOURCE_SHARED_EDITOR

READ_ONLY_ROLE

RESOURCE_NOT_OWNED
WORKSPACE_SCOPE_VIOLATION

EXPLICIT_DENY
FIELD_WRITE_DENIED

GRANT_EXPIRED

PROVIDER_PERMISSION_MISSING

POLICY_NOT_FOUND
```

---

# Phase 48: User-Facing Explanation

Do not expose internal sensitive permission structure unnecessarily.

Good:

```text id="perm104"
Bạn hiện chỉ có quyền xem lịch này nên tôi không thể xóa sự kiện.
```

Not:

```text id="perm105"
ACL row 4832 denied DELETE bit.
```

---

# Phase 49: Safety Integration

Pipeline:

```text id="perm106"
Permission
      ↓
Safety
```

Permission answers:

```text id="perm107"
Can this actor do this action?
```

Safety answers:

```text id="perm108"
Should this permitted action execute now, and does it require confirmation?
```

---

# Important Separation

```text id="perm109"
AUTHORIZED
≠
SAFE
```

Example:

User owns all tasks and can delete them.

But:

```text id="perm110"
delete 500 tasks
```

still Safety HIGH/CRITICAL.

---

# Phase 50: Confirmation Integration

Safety asks user:

```text id="perm111"
"Xóa 500 task?"
```

User confirms.

Still execute only if Permission result remains ALLOW.

---

# Phase 51: Verification Integration

After mutation:

Verification can also verify:

```text id="perm112"
correct owner
correct workspace
correct destination
```

---

# Phase 52: Audit Integration

Audit:

```text id="perm113"
actor
resource
operation
permission decision
reason
policy ID
timestamp
```

for important actions.

---

# Phase 53: Permission Caching

Stable role assignments can be cached carefully.

But dynamic resource permissions should use bounded freshness.

---

# Cache Key

Include:

```text id="perm114"
actorId
resourceId
operation
policyVersion
```

---

# Phase 54: Cache Invalidation

Invalidate on:

```text id="perm115"
role change
resource share change
workspace membership change
ownership change
permission policy update
```

---

# Phase 55: Policy Versioning

Permission decisions should optionally include:

```text id="perm116"
policyVersion
```

for auditability.

---

# Phase 56: Policy Engine

Recommended architecture:

```text id="perm117"
PermissionSkill
      ↓
ActorResolver
      ↓
ResourceResolver
      ↓
RoleResolver
      ↓
GrantResolver
      ↓
Policy Engine
      ↓
Decision
```

---

# Policy Interface

```ts id="perm118"
interface PermissionPolicyEngine {
  evaluate(
    request: PermissionRequest
  ): Promise<PermissionDecision>;
}
```

---

# Permission Request

```ts id="perm119"
interface PermissionRequest {
  actor: PermissionActor;

  resource: {
    type: string;
    id?: string;
    parentId?: string;
    workspaceId?: string;
  };

  operation: PermissionOperation;

  fields?: string[];

  context?: Record<string, unknown>;
}
```

---

# Phase 57: Permission Check Output

```json id="perm120"
{
  "skill": "permission",

  "actor": {
    "type": "USER",
    "id": "user_123"
  },

  "resource": {
    "type": "TASK",
    "id": "task_456"
  },

  "operation": "DELETE",

  "decision": "ALLOW",

  "scope": "RESOURCE",

  "reasonCodes": [
    "OWNER_ALLOWED"
  ],

  "evaluatedAt": ""
}
```

---

# Input Schema

```json id="perm121"
{
  "actor": {
    "type": "USER",
    "id": "",
    "delegatedBy": null,
    "workspaceId": null
  },

  "action": {
    "type": "",
    "resourceType": "",
    "resourceId": null,
    "operation": "",
    "fields": []
  },

  "context": {
    "workspaceId": null,
    "resourceMetadata": null
  }
}
```

---

# Output Schema

```json id="perm122"
{
  "skill": "permission",

  "decision": "ALLOW",

  "actorId": "",

  "resourceType": "",

  "resourceId": null,

  "operation": "",

  "scope": "",

  "reasonCodes": [],

  "constraints": [],

  "policyIds": [],

  "requiresRuntimeRecheck": false,

  "warnings": []
}
```

---

# Permission Scope

```text id="perm123"
RESOURCE
PROJECT
WORKSPACE
OWNED_RESOURCES
ASSIGNED_RESOURCES
SHARED_RESOURCES
GLOBAL
FIELD_LEVEL
```

---

# Phase 58: Conditional Permission

Example:

```text id="perm124"
ALLOW UPDATE
IF resource.ownerId == actorId
AND status != LOCKED
```

Result:

```json id="perm125"
{
  "decision": "CONDITIONAL",
  "constraints": [
    "RESOURCE_OWNER_ONLY",
    "RESOURCE_NOT_LOCKED"
  ]
}
```

At execution:

conditions must still hold.

---

# Phase 59: Locked Resource

Resources may be:

```text id="perm126"
LOCKED
READ_ONLY
ARCHIVED
```

Even user with general update permission may not update according to policy.

---

# Phase 60: State-Dependent Permission

Example:

```text id="perm127"
Approved report
```

may be immutable except admins.

Permission can depend on current state.

---

# Phase 61: Delegated Permission

User may explicitly delegate limited permission to workflow.

Example:

```text id="perm128"
Workflow may read tasks and send daily brief
```

It should not automatically gain:

```text id="perm129"
delete task
```

---

# Delegation Scope

```ts id="perm130"
interface DelegatedPermission {
  delegatorId: string;

  delegateId: string;

  operations: PermissionOperation[];

  resourceScope: PermissionScope;

  expiresAt?: DateTime;
}
```

---

# Phase 62: Least-Privilege Workflow

Workflow should request:

```text id="perm131"
READ_TASK
READ_CALENDAR
SEND_NOTIFICATION
```

not generic:

```text id="perm132"
FULL_ACCESS
```

---

# Phase 63: Permission Escalation Detection

If workflow or skill suddenly requests broader permission than original intent:

flag:

```text id="perm133"
PERMISSION_SCOPE_ESCALATION
```

---

# Example

Workflow configured:

```text id="perm134"
read tasks
```

later step tries:

```text id="perm135"
delete tasks
```

→ DENY unless separately authorized.

---

# Phase 64: Resource Creation Ownership

After create:

Verification should ensure new resource is created under intended:

```text id="perm136"
user
workspace
calendar
project
```

---

# Phase 65: Cross-Tenant Isolation

Hard boundary:

```text id="perm137"
tenant A private data
≠
tenant B access
```

Never rely only on LLM instructions for tenant isolation.

---

# GATE

Cross-tenant access:

```text id="perm138"
DENY
```

unless explicit shared access model authorizes it.

---

# Phase 66: Read Filtering

For list/search:

permission engine may return allowed filter.

Example:

```text id="perm139"
WHERE workspaceId = X
AND user can access resource
```

Prefer filtering at query layer.

---

# Important Rule

```text id="perm140"
FILTER BEFORE RETURN
```

not after exposing unauthorized data to LLM.

---

# Phase 67: Partial Field Redaction

If user has partial READ:

return only allowed fields.

Example:

```json id="perm141"
{
  "employeeId": "E123",
  "name": "A",
  "salary": "[REDACTED]"
}
```

---

# Phase 68: Provider Permission

External API may return:

```text id="perm142"
403
```

Map to:

```text id="perm143"
PROVIDER_PERMISSION_DENIED
```

Do not retry blindly.

---

# Phase 69: Permission Reconciliation

Business policy says ALLOW.

Provider says DENY.

Effective result:

```text id="perm144"
DENY / UNAVAILABLE
```

because technical action cannot proceed.

---

# Effective Authorization

Conceptually:

```text id="perm145"
EffectivePermission
=
BusinessAuthorization
AND
TechnicalCapability
```

---

# Phase 70: Permission Deliver

Permission is normally internal.

Example internal output:

```json id="perm146"
{
  "decision": "DENY",
  "operation": "DELETE",
  "resourceId": "event_123",
  "reasonCodes": [
    "READ_ONLY_ROLE"
  ]
}
```

Response Composer may convert to:

```text id="perm147"
Bạn có quyền xem sự kiện này nhưng không có quyền xóa.
```

---

# Error Types

```text id="perm148"
ACTOR_UNKNOWN

RESOURCE_NOT_FOUND
RESOURCE_UNRESOLVED

PERMISSION_POLICY_NOT_FOUND
POLICY_ENGINE_UNAVAILABLE

ROLE_NOT_FOUND

PERMISSION_DENIED
PERMISSION_UNKNOWN

WORKSPACE_SCOPE_VIOLATION
CROSS_USER_ACCESS_DENIED
CROSS_TENANT_ACCESS_DENIED

FIELD_PERMISSION_DENIED

GRANT_EXPIRED
DELEGATION_EXPIRED

PERMISSION_SCOPE_ESCALATION

PROVIDER_PERMISSION_DENIED

PARTIAL_AUTHORIZATION

INVALID_PERMISSION_REQUEST
```

---

# Recovery

## Actor Unknown

Do not guess actor.

Return:

```text id="perm149"
ACTOR_UNKNOWN
```

---

# Resource Not Found

Do not authorize a mutation against guessed resource.

---

# Policy Engine Unavailable

For write/destructive:

```text id="perm150"
FAIL CLOSED
```

unless explicit product policy defines otherwise.

---

# Permission Unknown

Do not convert UNKNOWN → ALLOW.

---

# Role Missing

Check direct grant/ownership/policy.

If still unresolved:

DENY/UNKNOWN.

---

# Permission Denied

Do not ask:

```text id="perm151"
"Bạn có chắc không?"
```

Confirmation is irrelevant.

Explain permission issue.

---

# Provider 403

Do not retry unless credentials/permission materially change.

---

# Partial Bulk Authorization

Return exact allowed/denied resources.

---

# Anti-Patterns

## 1. Logged In = Authorized

Không.

---

## 2. Owner = Can Do Everything

Không mặc định.

---

## 3. Read = Write

Không.

---

## 4. Update = Delete

Không.

---

## 5. User Confirmation Grants Permission

Không.

---

## 6. Tool Connected = Permission Granted

Không.

---

## 7. OAuth Token = Business Authorization

Không.

---

## 8. Workflow Creation = Permanent Permission

Không.

---

## 9. Workflow Uses System Admin Rights Automatically

Không.

---

## 10. Check Permission After Reading Sensitive Data

Không.

---

## 11. Unauthorized Resource Appears in Entity Candidates

Không.

---

## 12. Unauthorized RAG Chunk Retrieved Then Hidden

Không.

---

## 13. Cross-User Memory Access

Không.

---

## 14. Admin Role Without Scope

Không.

---

## 15. Cache Permission Forever

Không.

---

## 16. Unknown = Allow

Tuyệt đối không.

---

## 17. Permission by Display Name

Không.

Use stable identity.

---

## 18. Bulk Permission by Checking One Resource

Không.

---

## 19. External Send Without SEND Permission

Không.

---

## 20. Export = Read

Không.

---

## 21. Field-Level Restrictions Ignored

Không.

---

## 22. Deleted/Archived Resource Permission Assumed

Không.

---

## 23. LLM Decides Authorization From Text Alone

Không.

Authorization phải deterministic/policy-backed.

---

# Deterministic Responsibilities

Code/policy engine phải xử lý:

```text id="perm152"
authentication identity
role lookup
ownership
workspace membership
resource grants
RBAC
ABAC
field permissions
tenant boundaries
permission inheritance
grant expiry
delegation scope
policy versions
```

---

# LLM Responsibilities

LLM phù hợp cho:

```text id="perm153"
understand requested operation
map natural-language action to permission operation
human-readable permission explanation
```

LLM không được quyết định cuối:

```text id="perm154"
ALLOW / DENY
```

nếu quyết định phụ thuộc system authorization data.

---

# Performance

## Filter Early

Recommended:

```text id="perm155"
Actor
→ Workspace
→ Resource Scope
→ Permission
→ Retrieval
```

---

# Batch Authorization

For lists/bulk resources:

use:

```text id="perm156"
batch permission evaluation
```

if supported.

---

# Cache Stable Roles

Short-lived caching can reduce repeated role lookup.

Invalidate appropriately.

---

# Avoid LLM Calls for Exact RBAC

If policy says:

```text id="perm157"
VIEWER cannot DELETE
```

no LLM needed.

---

# Observability

Log:

```text id="perm158"
requestId
userId
actorType

resourceType
resourceId
workspaceId

operation

roleId
policyVersion

decision
reasonCodes

delegated
runtimeRecheck

latency
errorCode
```

Do not log private resource payload unnecessarily.

---

# Audit

Important permission events:

```text id="perm159"
PERMISSION_GRANTED
PERMISSION_DENIED
CROSS_USER_BLOCKED
PERMISSION_SCOPE_ESCALATION
DELEGATION_EXPIRED
```

should be auditable.

---

# Testing

Phải test ít nhất:

## Own Task Read

ALLOW.

---

## Own Task Update

ALLOW if policy permits.

---

## Own Task Delete

Separate DELETE check.

---

## Another User's Private Task

DENY.

---

## Shared Task Viewer

READ allowed.

UPDATE denied.

---

## Shared Task Editor

UPDATE according to policy.

---

## Workspace Admin

Correct workspace only.

---

## Cross Workspace

Denied.

---

## Cross Tenant

Denied.

---

## Calendar Viewer

Cannot delete event.

---

## Calendar Owner

Correct permission.

---

## Event Attendee

Not automatically editor.

---

## RAG Unauthorized Document

Never retrieved.

---

## Entity Search

Unauthorized resource never candidate.

---

## Memory User Isolation

Correct.

---

## Dataset READ

Allowed.

---

## Dataset EXPORT

Separate check.

---

## Employee Sensitive Field

Redacted.

---

## Field-Level Update

Denied field preserved.

---

## Create In Workspace

Container permission checked.

---

## Share Document

SHARE permission checked.

---

## External Send

SEND permission checked.

---

## Confirmation After Denial

Still DENY.

---

## Workflow Runtime

Permission rechecked.

---

## User Role Revoked

Workflow no longer writes.

---

## Expired Delegation

DENY.

---

## Scope Escalation

Detected.

---

## Provider 403

Correctly mapped.

---

## Unknown Policy

No allow.

---

## Permission Cache Invalidated

Role changes respected.

---

## Bulk 90/100

Returns partial authorization.

---

## Resource Owner Changes

Old owner access recalculated.

---

## Archived Resource

State-dependent policy correct.

---

## System Actor

Correct service scope.

---

# Acceptance Criteria

Permission Skill hoàn chỉnh khi có thể:

1. Resolve actor.
2. Resolve delegated actor.
3. Resolve resource.
4. Resolve workspace.
5. Resolve owner.
6. Resolve requested operation.
7. Support READ.
8. Support CREATE.
9. Support UPDATE.
10. Support DELETE.
11. Support EXECUTE.
12. Support SHARE.
13. Support SEND.
14. Support EXPORT.
15. Support MANAGE.
16. Support RBAC.
17. Support ABAC.
18. Support resource-level grants.
19. Support ownership rules.
20. Support workspace scope.
21. Support cross-user isolation.
22. Support cross-tenant isolation.
23. Support permission inheritance.
24. Support explicit deny.
25. Enforce least privilege.
26. Check create container permission.
27. Support field-level permissions.
28. Distinguish UPDATE and DELETE.
29. Distinguish READ and EXPORT.
30. Support bulk authorization.
31. Return partial authorization.
32. Recheck permission at workflow runtime.
33. Support delegated workflow permission.
34. Support permission expiry.
35. Support temporary grants.
36. Support shared resources.
37. Support resource sensitivity.
38. Filter context before retrieval.
39. Filter entity candidates.
40. Filter RAG retrieval.
41. Isolate Memory.
42. Integrate Task Manager.
43. Integrate Calendar Assistant.
44. Integrate Reminder.
45. Integrate Document Analyst.
46. Integrate Data Analyst.
47. Integrate Notification.
48. Integrate Office Admin.
49. Integrate Workflow Automation.
50. Integrate Context Builder.
51. Integrate Entity Resolution.
52. Integrate Safety/Confirmation.
53. Integrate Verification.
54. Integrate Audit.
55. Distinguish business authorization from provider capability.
56. Handle provider permission errors.
57. Never allow confirmation to override authorization.
58. Never map UNKNOWN to ALLOW.
59. Support policy versioning.
60. Support permission cache invalidation.
61. Detect permission escalation.
62. Provide machine-readable decision.
63. Provide safe human-readable explanation.
64. Support observability.
65. Use deterministic policy enforcement.

---

# Final Rule

Permission Skill không chỉ phải làm:

```text id="perm160"
Is user logged in?
→ yes
→ allow
```

Nó phải vận hành:

```text id="perm161"
Proposed Action
      ↓
Resolve Actor
      ↓
Resolve Delegation
      ↓
Resolve Resource
      ↓
Resolve Workspace
      ↓
Resolve Owner
      ↓
Map Required Operation
      ↓
Load Role
      ↓
Load Grants
      ↓
Load Policy
      ↓
Check Resource Scope
      ↓
Check Tenant Boundary
      ↓
Check Field-Level Access
      ↓
Evaluate RBAC / ABAC
      ↓
Check Expiry / Delegation
      ↓
Check Technical Provider Capability
      ↓
ALLOW / DENY / CONDITIONAL / UNKNOWN
      ↓
Safety / Confirmation
      ↓
Execution
      ↓
Verification
      ↓
Audit
```

Luôn tuân thủ:

```text id="perm162"
AUTHENTICATED
≠
AUTHORIZED
```

```text id="perm163"
READ
≠
WRITE
```

```text id="perm164"
UPDATE
≠
DELETE
```

```text id="perm165"
READ
≠
EXPORT
```

```text id="perm166"
OWNER
≠
UNLIMITED PERMISSION
```

```text id="perm167"
TOOL CONNECTED
≠
ACTION AUTHORIZED
```

```text id="perm168"
PROVIDER TOKEN
≠
BUSINESS AUTHORIZATION
```

```text id="perm169"
USER CONFIRMATION
≠
PERMISSION
```

```text id="perm170"
UNKNOWN PERMISSION
→ DO NOT ALLOW
```

```text id="perm171"
UNAUTHORIZED RESOURCE
→ NEVER ENTER CONTEXT
```

```text id="perm172"
UNAUTHORIZED DOCUMENT
→ NEVER ENTER RAG
```

```text id="perm173"
UNAUTHORIZED ENTITY
→ NEVER BECOME CANDIDATE
```

```text id="perm174"
WORKFLOW CREATED
≠
PERMISSION FOREVER
```

```text id="perm175"
PERMISSION
→ RECHECK AT EXECUTION TIME
```

```text id="perm176"
WORKFLOW DELEGATION
→ LEAST PRIVILEGE
```

```text id="perm177"
90 / 100 AUTHORIZED
≠
100 / 100 AUTHORIZED
```

```text id="perm178"
AUTHORIZED
≠
SAFE
```

Mục tiêu cuối cùng:

**Permission Skill phải giúp TamCam AI luôn biết chính xác mình đang hành động thay ai, trên resource nào và với quyền gì. Agent chỉ được đọc hoặc thay đổi dữ liệu khi quyền đó được chứng minh bằng ownership, role, grant hoặc policy hợp lệ; không được dựa vào lời nói của LLM, không cho confirmation vượt quyền và không bao giờ để workflow hoặc tool connection trở thành con đường bypass authorization.**