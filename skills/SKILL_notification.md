---
name: notification
description: "Quản lý việc gửi thông báo của TamCam AI tới người dùng hoặc recipient thông qua các kênh được hỗ trợ như in-app, push, email hoặc channel khác. Skill nhận notification request từ Reminder, Workflow Automation, Task Manager, Calendar Assistant, Office Admin và các Agent skills; xác định recipient, channel, priority, timing, quiet-hours policy, grouping, deduplication, retry và delivery tracking. Notification phải phân biệt QUEUED, SENT, DELIVERED, FAILED và UNKNOWN; không được coi Reminder triggered là Notification delivered, không gửi trùng cùng occurrence và không tự gửi ra bên ngoài khi recipient hoặc permission còn mơ hồ."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: communication-delivery
  type: action-skill
---

# Notification Skill

## Purpose

Notification Skill là **Message Delivery & User Attention Layer** của TamCam AI.

Skill này trả lời:

```text id="ntf01"
Gửi thông báo gì?
Cho ai?
Qua kênh nào?
Khi nào gửi?
Mức ưu tiên nào?
Có cần nhóm thông báo không?
Có gửi trùng không?
Nếu gửi lỗi thì làm gì?
Đã gửi hay đã thực sự delivered?
```

Nó KHÔNG quyết định:

```text id="ntf02"
khi nào task cần được nhắc
```

việc đó thuộc:

```text id="ntf03"
Reminder Skill
Workflow Automation
Task / Calendar / Domain Logic
```

---

# Core Architecture

```text id="ntf04"
Reminder / Workflow / Skill
          ↓
   Notification Request
          ↓
      Notification Skill
          ↓
Recipient Resolution
          ↓
Channel Selection
          ↓
Policy / Quiet Hours
          ↓
Deduplication
          ↓
Safety / Permission
          ↓
Notification Provider
          ↓
Delivery Tracking
          ↓
Verification / Status
```

---

# Core Principle

```text id="ntf05"
REMINDER
≠
NOTIFICATION
```

Reminder:

```text id="ntf06"
WHEN TO REMIND
```

Notification:

```text id="ntf07"
HOW TO DELIVER
```

---

# Second Core Principle

```text id="ntf08"
TRIGGERED
≠
SENT
```

Và:

```text id="ntf09"
SENT
≠
DELIVERED
```

Một reminder có thể trigger nhưng notification provider lỗi.

---

# Third Core Principle

**NOTIFICATION REQUEST KHÔNG ĐƯỢC TỰ ĐỘNG BIẾN THÀNH EXTERNAL MESSAGE NẾU RECIPIENT / CHANNEL / PERMISSION KHÔNG RÕ.**

---

# Fourth Core Principle

```text id="ntf10"
SAME LOGICAL NOTIFICATION
→ ONE LOGICAL DELIVERY
```

Retry không được tạo spam.

---

# Fifth Core Principle

**USER ATTENTION LÀ RESOURCE CÓ GIỚI HẠN.**

Không phải event nào cũng cần notification.

Không gửi:

```text id="ntf11"
10 alerts
```

nếu có thể group thành:

```text id="ntf12"
1 meaningful summary
```

---

# When to Use This Skill

Use Notification Skill khi:

- Reminder đến giờ
- Workflow cần báo kết quả
- Task sắp deadline
- Task overdue
- Calendar meeting sắp bắt đầu
- Meeting thay đổi
- Document processing hoàn tất
- Data Analyst phát hiện anomaly
- KPI vượt/ngưỡng
- Office case cần follow-up
- Workflow thất bại
- Agent cần thông báo kết quả async/event-driven
- User muốn chọn kênh thông báo
- User muốn bật/tắt notification
- User muốn quiet hours
- User muốn grouping
- User muốn mute một loại thông báo

---

# Example

```text id="ntf13"
"Trước deadline 1 ngày nhắc tôi."
```

Pipeline:

```text id="ntf14"
Reminder Skill
      ↓
Reminder Trigger
      ↓
Notification Skill
      ↓
Push / In-App
```

---

# Example

```text id="ntf15"
"Nếu KPI dưới 80% thì báo tôi."
```

Pipeline:

```text id="ntf16"
Workflow Automation
      ↓
Data Analyst
      ↓
Condition = true
      ↓
Notification Skill
```

---

# DO NOT Use This Skill As Primary Skill When

## User wants reminder scheduling

```text id="ntf17"
"Mỗi ngày 8 giờ nhắc tôi chấm công."
```

→ Reminder Skill first.

---

## User wants calendar event

```text id="ntf18"
"Tạo meeting ngày mai."
```

→ Calendar Assistant.

---

## User wants task

```text id="ntf19"
"Tạo task gửi báo cáo."
```

→ Task Manager.

---

# Supported Channels

Depending on product capability:

```text id="ntf20"
IN_APP
PUSH
EMAIL
SMS
WEBHOOK
OTHER
```

Important:

Skill chỉ được sử dụng channel mà system thực sự hỗ trợ.

Không giả:

```text id="ntf21"
SMS sent
```

nếu không có SMS provider.

---

# Channel Capability Model

```ts id="ntf22"
interface NotificationChannelCapability {
  channel: NotificationChannel;

  available: boolean;

  supportsDeliveryReceipt: boolean;

  supportsPriority: boolean;

  supportsActions: boolean;

  externalSideEffect: boolean;
}
```

---

# Notification Types

```text id="ntf23"
REMINDER
TASK
DEADLINE
CALENDAR
WORKFLOW
SYSTEM
KPI
ANOMALY
DOCUMENT
OFFICE
SECURITY
GENERAL
```

---

# Notification Priority

```text id="ntf24"
LOW
NORMAL
HIGH
CRITICAL
```

---

# Priority Meaning

## LOW

```text id="ntf25"
informational
non-urgent
digest suitable
```

---

## NORMAL

```text id="ntf26"
routine reminder
task update
calendar update
```

---

## HIGH

```text id="ntf27"
deadline near
workflow failure
important meeting change
```

---

## CRITICAL

Chỉ dùng khi product/domain policy thật sự định nghĩa critical.

Không tự nâng tất cả notification lên CRITICAL.

---

# Notification Lifecycle

```text id="ntf28"
DRAFT
      ↓
QUEUED
      ↓
SENDING
      ↓
SENT
      ↓
DELIVERED
```

Alternative:

```text id="ntf29"
FAILED
SUPPRESSED
CANCELLED
EXPIRED
UNKNOWN
```

---

# Important Status Rule

```text id="ntf30"
QUEUED
≠
SENT
```

```text id="ntf31"
SENT
≠
DELIVERED
```

```text id="ntf32"
FAILED
≠
NOTIFICATION NEVER CREATED
```

---

# Notification Data Model

```ts id="ntf33"
interface Notification {
  id: string;

  userId: string;

  type: NotificationType;

  title: string;

  body: string;

  priority: NotificationPriority;

  channel: NotificationChannel;

  recipient: NotificationRecipient;

  status: NotificationStatus;

  source: NotificationSource;

  scheduledAt?: DateTime;

  sentAt?: DateTime;

  deliveredAt?: DateTime;

  expiresAt?: DateTime;

  deduplicationKey?: string;

  occurrenceId?: string;

  groupKey?: string;

  metadata?: Record<string, unknown>;
}
```

---

# Notification Source

```text id="ntf34"
REMINDER
TASK
CALENDAR
WORKFLOW
DOCUMENT
DATA_ANALYST
OFFICE_ADMIN
SYSTEM
USER
```

---

# Phase 1: Receive Structured Notification Request

Input nên là:

```json id="ntf35"
{
  "source": "REMINDER",

  "recipient": {
    "userId": "user_123"
  },

  "content": {
    "title": "Chấm công",
    "body": "Đến giờ chấm công."
  },

  "priority": "NORMAL"
}
```

Không nên để provider nhận raw natural language trực tiếp.

---

# Phase 2: Validate Request

Check:

```text id="ntf36"
recipient
content
channel
source
priority
timing
```

---

# GATE

Missing recipient:

```text id="ntf37"
INVALID_RECIPIENT
```

Không gửi.

---

# Phase 3: Resolve Recipient

Recipient có thể:

```text id="ntf38"
current user
specific user
contact
workspace role
group
```

---

# Recipient Model

```ts id="ntf39"
interface NotificationRecipient {
  type:
    | "USER"
    | "CONTACT"
    | "GROUP";

  id: string;

  channelAddress?: string;
}
```

---

# Important Rule

```text id="ntf40"
DISPLAY NAME
≠
RECIPIENT IDENTITY
```

User:

```text id="ntf41"
"Gửi thông báo cho Nam."
```

nhiều Nam:

```text id="ntf42"
AMBIGUOUS_RECIPIENT
```

→ Entity Resolution.

---

# GATE

External delivery + ambiguous recipient:

```text id="ntf43"
NO SEND
```

---

# Phase 4: Resolve Channel

Channel selection priority may be:

```text id="ntf44"
explicit user request
>
workflow configuration
>
notification preference
>
product default
```

---

# Example

Memory/profile:

```text id="ntf45"
default notification = push
```

User:

```text id="ntf46"
"Gửi email cho tôi."
```

→ EMAIL.

---

# Current Request > Preference

Always.

---

# Phase 5: Check Channel Availability

Before queueing:

```text id="ntf47"
provider available?
recipient reachable?
permission available?
```

If channel unavailable:

```text id="ntf48"
CHANNEL_UNAVAILABLE
```

Do not silently switch to another external channel unless policy/user permits.

---

# Phase 6: Determine Timing

Notification can be:

```text id="ntf49"
IMMEDIATE
SCHEDULED
EVENT_TRIGGERED
```

Reminder often provides exact trigger.

Workflow may provide:

```text id="ntf50"
send now
```

after condition.

---

# Important Separation

Notification Skill does not replace Reminder scheduler.

Long-term future notification scheduling should generally use:

```text id="ntf51"
Reminder / Workflow Scheduler
```

Notification Skill handles delivery request when due.

---

# Phase 7: Validate Expiration

Some notifications become useless after time.

Example:

```text id="ntf52"
"Meeting starts in 5 minutes"
```

If provider wakes up 3 hours later:

may be expired.

---

# Notification Expiry

```ts id="ntf53"
interface NotificationExpirationPolicy {
  expiresAt?: DateTime;

  onExpired:
    | "DROP"
    | "SEND_LATE"
    | "CONVERT_TO_SUMMARY";
}
```

---

# Phase 8: Quiet Hours

User may define:

```text id="ntf54"
22:00–07:00
```

Notification policy may:

```text id="ntf55"
DEFER
SUPPRESS
ALLOW_HIGH_PRIORITY
ALLOW_CRITICAL
```

---

# Quiet Hours Model

```ts id="ntf56"
interface QuietHoursPolicy {
  enabled: boolean;

  start: string;

  end: string;

  timezone: string;

  highPriorityOverride?: boolean;

  criticalOverride?: boolean;
}
```

---

# Important Rule

Do not silently override quiet hours for NORMAL notification.

---

# Phase 9: User Notification Preferences

Possible:

```text id="ntf57"
preferred channel
muted categories
quiet hours
digest preference
priority overrides
```

Memory/Profile can provide.

But:

```text id="ntf58"
Current explicit request
>
stored preference
```

---

# Phase 10: Category Suppression

Example:

User muted:

```text id="ntf59"
marketing notifications
```

Do not send them.

But system/security alerts may use separate policy.

---

# Phase 11: Deduplication

Before send:

check:

```text id="ntf60"
recipient
source
occurrenceId
content purpose
scheduled occurrence
```

---

# Example

Reminder:

```text id="ntf61"
reminder_123
occurrence = 2026-08-15T08:00
```

Notification dedupe key:

```text id="ntf62"
reminder_123
+
occurrence
+
user_123
+
channel
```

---

# GATE

Exact logical duplicate:

```text id="ntf63"
DO NOT SEND AGAIN
```

---

# Phase 12: Idempotency

Provider retry must use:

```text id="ntf64"
idempotencyKey
```

where supported.

Same delivery request:

```text id="ntf65"
one logical send
```

---

# Phase 13: Grouping

Multiple low-priority notifications may be grouped.

Example:

```text id="ntf66"
3 overdue tasks
```

instead of:

```text id="ntf67"
Task A overdue
Task B overdue
Task C overdue
```

could send:

```text id="ntf68"
Bạn có 3 task quá hạn.
```

---

# Group Key

```text id="ntf69"
overdue_tasks
morning_brief
calendar_updates
workflow_results
```

---

# Important Rule

Do not group unrelated HIGH priority alerts if grouping hides urgency.

---

# Phase 14: Digest Mode

Notification preferences may support:

```text id="ntf70"
IMMEDIATE
HOURLY_DIGEST
DAILY_DIGEST
```

Only if product supports.

---

# Phase 15: Notification Content Construction

Content should be:

```text id="ntf71"
clear
short
actionable
source-aware
```

---

# Bad

```text id="ntf72"
Reminder triggered successfully.
```

---

# Good

```text id="ntf73"
Deadline "Machine Learning Assignment" còn 1 ngày.
```

---

# Phase 16: Preserve Critical Data

Do not lose:

```text id="ntf74"
deadline
time
task/event name
status
important condition
```

---

# Phase 17: Avoid Sensitive Data Leakage

Lock-screen push notification may expose content.

Could support:

```text id="ntf75"
FULL
REDACTED
GENERIC
```

content privacy levels.

---

# Example

Instead of:

```text id="ntf76"
"Your salary report is ready..."
```

could use:

```text id="ntf77"
"Bạn có một cập nhật mới."
```

depending policy.

---

# Phase 18: Notification Actions

If supported:

```text id="ntf78"
SNOOZE
MARK_DONE
OPEN_TASK
OPEN_EVENT
VIEW_REPORT
```

Actions should reference stable resource IDs.

---

# Action Model

```ts id="ntf79"
interface NotificationAction {
  label: string;

  actionType: string;

  resourceId?: string;

  payload?: unknown;
}
```

---

# Phase 19: Safety Assessment

In-app notification to current user:

usually LOW.

External email/message:

potentially higher risk.

Check:

```text id="ntf80"
recipient
channel
content sensitivity
external side effect
bulk scope
```

---

# Phase 20: Confirmation

Usually not needed for:

```text id="ntf81"
preconfigured reminder notification
```

But may be needed for:

```text id="ntf82"
send external notification to many recipients
```

or:

```text id="ntf83"
user did not explicitly authorize external communication
```

---

# Phase 21: Queue Notification

Recommended architecture:

```text id="ntf84"
Notification Skill
      ↓
Notification Queue
      ↓
Provider Worker
```

not:

```text id="ntf85"
LLM
→ direct provider call
```

---

# Queue Record

```ts id="ntf86"
interface NotificationQueueItem {
  notificationId: string;

  channel: NotificationChannel;

  recipientId: string;

  scheduledAt: DateTime;

  priority: NotificationPriority;

  attempt: number;
}
```

---

# Phase 22: Provider Adapter

```ts id="ntf87"
interface NotificationProvider {
  send(
    input: ProviderNotificationInput
  ): Promise<ProviderNotificationResult>;

  getDeliveryStatus?(
    providerMessageId: string
  ): Promise<ProviderDeliveryStatus>;
}
```

---

# Providers

Potential implementations:

```text id="ntf88"
InAppNotificationProvider
PushNotificationProvider
EmailNotificationProvider
```

depending product.

---

# Phase 23: Send

Provider returns:

```json id="ntf89"
{
  "providerMessageId": "...",
  "accepted": true
}
```

This means:

```text id="ntf90"
provider accepted
```

not necessarily:

```text id="ntf91"
user received
```

---

# Phase 24: SENT State

When provider accepts:

```text id="ntf92"
SENT
```

if provider semantics support.

---

# Phase 25: Delivery Tracking

If provider provides receipt:

```text id="ntf93"
SENT
→ DELIVERED
```

If no receipt support:

status may remain:

```text id="ntf94"
SENT
```

or:

```text id="ntf95"
DELIVERY_UNKNOWN
```

---

# Important Rule

Never fake:

```text id="ntf96"
DELIVERED
```

without evidence.

---

# Phase 26: Verification

Notification verification may check:

```text id="ntf97"
notification record exists
correct recipient
correct channel
provider accepted
delivery receipt if supported
```

---

# Verification Result

```text id="ntf98"
VERIFIED_SENT
VERIFIED_DELIVERED
PARTIAL
FAILED
UNVERIFIED
```

---

# Phase 27: Failure Handling

Possible failure:

```text id="ntf99"
provider timeout
invalid recipient
invalid token
rate limit
channel unavailable
permission denied
```

---

# Phase 28: Retry

Retryable:

```text id="ntf100"
PROVIDER_TIMEOUT
TEMPORARY_UNAVAILABLE
RATE_LIMITED
```

Potentially.

Non-retryable:

```text id="ntf101"
INVALID_RECIPIENT
PERMISSION_DENIED
CHANNEL_DISABLED
```

---

# Phase 29: Retry Safety

Before retry:

check:

```text id="ntf102"
did provider actually accept?
is providerMessageId available?
was logical send already completed?
```

Do not blindly resend.

---

# Phase 30: Exponential Backoff

Can use:

```text id="ntf103"
attempt 1
attempt 2
attempt 3
```

with bounded backoff.

No infinite retries.

---

# Phase 31: Max Attempts

Policy configurable by:

```text id="ntf104"
channel
priority
error
```

Do not hard-code same retry count for every provider.

---

# Phase 32: Expired During Retry

If notification becomes irrelevant:

```text id="ntf105"
expiresAt < now
```

stop retry.

Status:

```text id="ntf106"
EXPIRED
```

---

# Phase 33: Notification Suppression

Suppress when:

```text id="ntf107"
source no longer relevant
duplicate
quiet hours policy
category muted
resource completed
event cancelled
workflow resolved
```

---

# Example

Task reminder queued.

Before delivery:

```text id="ntf108"
task.status = COMPLETED
```

Depending integration policy:

```text id="ntf109"
SUPPRESS
```

---

# Phase 34: Source Revalidation

For high-value temporal notification:

check latest state before delivery.

Example:

```text id="ntf110"
Meeting reminder
```

event may have been cancelled.

---

# Phase 35: Cancellation

Queued notification may be cancellable before send.

```text id="ntf111"
QUEUED
→ CANCELLED
```

---

# Phase 36: Update Queued Notification

If source time changes before send:

Reminder/Calendar can update pending notification.

Do not send stale information.

---

# Phase 37: Reminder Integration

```text id="ntf112"
Reminder Triggered
      ↓
Notification Request
      ↓
Notification Skill
```

Reminder passes:

```text id="ntf113"
purpose
occurrenceId
priority
linked task/event
```

---

# Phase 38: Calendar Integration

Examples:

```text id="ntf114"
meeting starts soon
meeting moved
meeting cancelled
```

Calendar Assistant or workflow creates notification request.

Notification itself does not own calendar rules.

---

# Phase 39: Task Integration

Examples:

```text id="ntf115"
deadline near
overdue
assigned
completed
```

Do not automatically notify every status update unless policy says so.

---

# Phase 40: Workflow Integration

Workflow result may notify:

```text id="ntf116"
success
failure
partial
threshold event
scheduled report
```

---

# Example

```text id="ntf117"
Workflow:
Weekly Report

Result:
PARTIAL
```

Notification should not say:

```text id="ntf118"
"Weekly report completed successfully."
```

Must preserve result truth.

---

# Phase 41: Document Integration

Examples:

```text id="ntf119"
document processed
analysis completed
deadline detected
processing failed
```

---

# Phase 42: Data Analyst Integration

Example:

```text id="ntf120"
Anomaly detected
→ notification
```

Content must preserve:

```text id="ntf121"
metric
actual
threshold
context
```

if relevant.

---

# Phase 43: Office Admin Integration

Could notify:

```text id="ntf122"
approval required
ticket overdue
report due
case updated
```

---

# Phase 44: Memory Integration

Memory/Profile can provide:

```text id="ntf123"
default channel
quiet hours
notification preference
language
```

But current request/config wins.

---

# Phase 45: Entity Resolution Integration

External recipient references:

```text id="ntf124"
"Nam"
```

must resolve before send.

---

# Phase 46: Context Builder Integration

Provides:

```text id="ntf125"
current user
timezone
notification preferences
source resource
channel capabilities
```

---

# Phase 47: Safety Integration

Required before:

```text id="ntf126"
external message
bulk recipient send
sensitive notification
```

according to policy.

---

# Phase 48: Verification Integration

After provider action:

```text id="ntf127"
send
→ verify provider status
```

No fake delivery.

---

# Phase 49: Audit Integration

Audit:

```text id="ntf128"
notificationId
source
recipient ID
channel
status
provider ID
verification
```

Do not audit full sensitive content unnecessarily.

---

# Phase 50: Bulk Notifications

Example:

```text id="ntf129"
notify 100 employees
```

High impact.

Must handle:

```text id="ntf130"
recipient count
permission
rate limits
partial delivery
confirmation
```

---

# Bulk Result

```json id="ntf131"
{
  "requested": 100,
  "sent": 96,
  "failed": 3,
  "suppressed": 1
}
```

Overall:

```text id="ntf132"
PARTIAL
```

---

# Phase 51: Rate Limiting

Prevent:

```text id="ntf133"
runaway workflow
→ thousands notifications
```

Use:

```text id="ntf134"
per-user
per-workflow
per-channel
```

limits.

---

# Phase 52: Notification Flood Protection

Detect excessive notifications from same source.

Example:

```text id="ntf135"
KPI below 80%
```

should not send every minute.

Prefer:

```text id="ntf136"
threshold crossing
cooldown
grouping
```

---

# Phase 53: Cooldown

Example:

```text id="ntf137"
Do not repeat same anomaly notification for 60 minutes
```

unless severity materially changes.

---

# Phase 54: Escalation

Optional advanced policy:

```text id="ntf138"
NORMAL notification failed
→ no escalation
```

High priority may:

```text id="ntf139"
push failed
→ email fallback
```

only if user/product policy allows.

---

# Important Rule

Fallback channel must not silently violate preference/privacy.

---

# Phase 55: Multi-Channel Delivery

Possible:

```text id="ntf140"
PUSH + IN_APP
```

Notification should track each delivery separately.

---

# Channel Delivery Model

```ts id="ntf141"
interface ChannelDelivery {
  channel: NotificationChannel;

  status: NotificationStatus;

  providerMessageId?: string;

  attemptCount: number;

  sentAt?: DateTime;

  deliveredAt?: DateTime;

  errorCode?: string;
}
```

---

# Phase 56: Partial Multi-Channel

Push delivered.

Email failed.

Overall result may:

```text id="ntf142"
PARTIAL
```

unless policy defines primary/secondary semantics.

---

# Phase 57: Timezone

Quiet hours and scheduled delivery must be timezone-aware.

Use:

```text id="ntf143"
user timezone
```

or workflow-specific timezone.

---

# Phase 58: Localization

Can use:

```text id="ntf144"
language preference
locale
```

for content.

Do not translate IDs/codes/names incorrectly.

---

# Phase 59: Deep Link

In-app/push may include:

```text id="ntf145"
taskId
eventId
documentId
```

to open related UI.

Never construct unsafe arbitrary URLs from untrusted data.

---

# Phase 60: Notification Record Verification

After create queue:

```text id="ntf146"
notificationId
→ read record
→ verify recipient/channel/status
```

if persistence is important.

---

# Phase 61: Delivery Receipt

Provider may support:

```text id="ntf147"
DELIVERED
OPENED
CLICKED
```

Do not assume all providers support these.

---

# OPENED ≠ USER ACTED

```text id="ntf148"
opened notification
≠
completed task
```

---

# Phase 62: User Interaction

Notification action:

```text id="ntf149"
Mark Done
```

must route:

```text id="ntf150"
Notification Action
→ Intent/TaskManager
→ Safety if needed
→ Task update
→ Verification
```

Notification Skill should not directly mutate task silently.

---

# Phase 63: Notification Preferences Model

```ts id="ntf151"
interface NotificationPreferences {
  enabled: boolean;

  defaultChannel?: NotificationChannel;

  quietHours?: QuietHoursPolicy;

  mutedCategories?: NotificationType[];

  digestMode?: string;

  priorityRules?: Record<string, unknown>;
}
```

---

# Phase 64: Do Not Store Preferences as Notification History

Preferences belong:

```text id="ntf152"
Profile / Memory / Settings
```

Notification store contains delivery records.

---

# Phase 65: Input Schema

```json id="ntf153"
{
  "userId": "",

  "notification": {
    "type": "",
    "title": "",
    "body": "",
    "priority": "NORMAL",

    "recipient": {
      "type": "USER",
      "id": ""
    },

    "channel": null,

    "scheduledAt": null,

    "expiresAt": null,

    "source": {
      "type": "",
      "id": ""
    },

    "occurrenceId": null,

    "groupKey": null
  },

  "options": {
    "checkDuplicate": true,
    "respectQuietHours": true,
    "verifyDelivery": true
  }
}
```

---

# Phase 66: Output Schema

```json id="ntf154"
{
  "skill": "notification",

  "status": "",

  "notificationId": null,

  "recipient": {},

  "channel": "",

  "delivery": {
    "queued": false,
    "sent": false,
    "delivered": false
  },

  "suppressed": false,

  "duplicate": false,

  "verification": {},

  "warnings": []
}
```

---

# Notification Result

```ts id="ntf155"
interface NotificationResult {
  success: boolean;

  notificationId?: string;

  status: NotificationStatus;

  deliveries: ChannelDelivery[];

  duplicate: boolean;

  suppressed: boolean;

  requiresConfirmation: boolean;

  verification?: VerificationResult;

  warnings: string[];

  error?: NotificationError;
}
```

---

# Phase 67: Notification Action Model

```ts id="ntf156"
interface NotificationActionRequest {
  id: string;

  type:
    | "notification.send"
    | "notification.queue"
    | "notification.cancel"
    | "notification.update"
    | "notification.bulkSend";

  notificationId?: string;

  payload: unknown;

  risk:
    | "LOW"
    | "MEDIUM"
    | "HIGH"
    | "CRITICAL";

  requiresConfirmation: boolean;

  idempotencyKey?: string;

  deduplicationKey?: string;
}
```

---

# Error Types

```text id="ntf157"
NOTIFICATION_INVALID

RECIPIENT_NOT_FOUND
AMBIGUOUS_RECIPIENT
INVALID_RECIPIENT

CHANNEL_UNAVAILABLE
CHANNEL_DISABLED
CHANNEL_NOT_SUPPORTED

NOTIFICATION_DUPLICATE

NOTIFICATION_SUPPRESSED

QUIET_HOURS_ACTIVE

NOTIFICATION_EXPIRED

PROVIDER_UNAVAILABLE
PROVIDER_TIMEOUT
RATE_LIMITED

INVALID_PROVIDER_RESPONSE

PERMISSION_DENIED
CONFIRMATION_REQUIRED

DELIVERY_FAILED
DELIVERY_UNKNOWN

PARTIAL_SUCCESS

VERIFICATION_FAILED
```

---

# Recovery

## Recipient Not Found

Do not send.

Return:

```text id="ntf158"
RECIPIENT_NOT_FOUND
```

---

# Ambiguous Recipient

Use Entity Resolution.

No external send until resolved.

---

# Channel Unavailable

Do not silently switch unless fallback policy exists.

---

# Duplicate

Return existing notification/delivery result.

Do not send again.

---

# Quiet Hours

Depending policy:

```text id="ntf159"
DEFER
SUPPRESS
```

Do not fake delivery.

---

# Provider Timeout

Check provider/message state first if possible.

Do not blind resend.

---

# Rate Limited

Use bounded retry/backoff.

---

# Notification Expired

Do not continue retries unless policy says send late.

---

# Verification Failed

Do not say notification delivered.

---

# Partial Multi-Channel

Return:

```text id="ntf160"
PARTIAL
```

with per-channel statuses.

---

# Anti-Patterns

## 1. Reminder = Notification

Không.

---

## 2. Triggered = Delivered

Không.

---

## 3. Sent = Delivered

Không.

---

## 4. Notification = External Email Always

Không.

---

## 5. Silent Channel Fallback

Không.

---

## 6. Ambiguous Recipient Send

Không.

---

## 7. Duplicate Notifications

Không.

---

## 8. Blind Retry

Không.

---

## 9. Infinite Retry

Không.

---

## 10. Ignore Quiet Hours

Không.

---

## 11. Ignore User Preferences

Không.

---

## 12. Preference Overrides Explicit Request

Không.

---

## 13. Send Stale Notification

Không nếu source no longer relevant.

---

## 14. Meeting Cancelled but Reminder Sent

Không.

---

## 15. Task Completed but Deadline Alert Sent

Không khi source revalidation applies.

---

## 16. Notification Spam

Không.

---

## 17. Every Event Generates Push

Không.

---

## 18. Fake Delivery Receipt

Không.

---

## 19. Log Sensitive Notification Body Everywhere

Không.

---

## 20. Bulk Send Without Scope

Không.

---

## 21. External Notification Bypasses Safety

Không.

---

## 22. Notification Directly Mutates Task

Không.

---

## 23. LLM Chooses Provider Status

Không.

---

## 24. Provider Accepted = User Read

Không.

---

## 25. OPENED = TASK COMPLETED

Không.

---

# Deterministic Responsibilities

Code/policy engine nên xử lý:

```text id="ntf161"
recipient IDs
channel capability
quiet hours
timezone
deduplication
idempotency
rate limits
cooldown
retry counts
expiration
provider status mapping
grouping
delivery states
```

---

# LLM Responsibilities

LLM phù hợp cho:

```text id="ntf162"
notification title
notification body
message summarization
priority interpretation
semantic grouping suggestion
```

Không dùng LLM cho:

```text id="ntf163"
recipient authorization
dedupe identity
delivery status
provider success
time calculation
```

---

# Performance

## Queue-Based Delivery

Recommended:

```text id="ntf164"
Request
→ Queue
→ Worker
→ Provider
```

---

# Batch Low-Priority Notifications

Use grouping/digest where suitable.

---

# Avoid Repeated Provider Calls

Use delivery status cache/provider receipts appropriately.

---

# Index Notification Store

Useful fields:

```text id="ntf165"
userId
status
scheduledAt
sourceId
occurrenceId
deduplicationKey
```

---

# Rate Protection

Use:

```text id="ntf166"
per user
per source
per workflow
per channel
```

---

# Observability

Log:

```text id="ntf167"
requestId
notificationId
userId

sourceType
sourceId

recipientId
channel

priority

queuedAt
sentAt
deliveredAt

attemptCount

duplicateStatus
suppressionReason

provider
providerMessageId

deliveryStatus
verificationStatus

latency
errorCode
```

Do not log raw secrets or unnecessary sensitive content.

---

# Audit

Important notification mutations should produce audit records for:

```text id="ntf168"
external send
bulk send
failed delivery
manual notification
workflow notification
```

---

# Testing

Phải test ít nhất:

## In-App Notification

Correct queue/send status.

---

## Push Notification

Provider acceptance tracked.

---

## Delivered Receipt

Correct DELIVERED state.

---

## Provider Without Receipt

Does not fake DELIVERED.

---

## Reminder Trigger

One occurrence → one notification.

---

## Duplicate Trigger

No duplicate send.

---

## Retry Timeout

Check status before retry.

---

## Quiet Hours

NORMAL notification deferred/suppressed correctly.

---

## High Priority

Policy applied correctly.

---

## Explicit Channel

User choice overrides default preference.

---

## Unavailable Channel

No fake fallback.

---

## Ambiguous Recipient

No send.

---

## External Recipient

Safety applied.

---

## Task Completed

Stale alert suppressed where applicable.

---

## Event Cancelled

Meeting alert suppressed.

---

## Expired Notification

Not delivered late unless policy says so.

---

## Grouping

Multiple low-priority notifications grouped correctly.

---

## High Priority Grouping

Important alerts not hidden incorrectly.

---

## Digest Mode

Correct batching.

---

## Rate Limit

No runaway send.

---

## Cooldown

Repeated KPI condition does not spam.

---

## Threshold Crossing

Only meaningful transition sends notification.

---

## Bulk 100 Users

Correct counts.

---

## Partial Bulk

No full-success claim.

---

## Multi-Channel

Each channel tracked independently.

---

## Push Success + Email Failure

PARTIAL.

---

## Notification Action Button

Routes to domain skill.

---

## User Isolation

No cross-user notification.

---

## Sensitive Content

Privacy policy applied.

---

## Audit

External sends recorded.

---

# Acceptance Criteria

Notification Skill hoàn chỉnh khi có thể:

1. Nhận structured notification request.
2. Validate notification request.
3. Resolve recipient.
4. Detect ambiguous recipient.
5. Resolve channel.
6. Check channel availability.
7. Support In-App.
8. Support Push when provider exists.
9. Support Email when provider exists.
10. Support timing.
11. Support expiration.
12. Support quiet hours.
13. Support notification preferences.
14. Support muted categories.
15. Detect duplicates.
16. Support idempotent sends.
17. Support occurrence IDs.
18. Support grouping.
19. Support digest mode.
20. Generate concise content.
21. Preserve important dates/times.
22. Support content privacy.
23. Support notification actions.
24. Assess external-side-effect risk.
25. Integrate Safety.
26. Queue notifications.
27. Use provider adapters.
28. Track QUEUED.
29. Track SENT.
30. Track DELIVERED.
31. Track FAILED.
32. Track UNKNOWN.
33. Never confuse SENT and DELIVERED.
34. Verify provider result.
35. Support retry policy.
36. Distinguish retryable/non-retryable errors.
37. Prevent blind retry.
38. Stop retries after expiry.
39. Support suppression.
40. Revalidate source when needed.
41. Support cancellation.
42. Support queued notification updates.
43. Integrate Reminder.
44. Integrate Calendar Assistant.
45. Integrate Task Manager.
46. Integrate Workflow Automation.
47. Integrate Document Analyst.
48. Integrate Data Analyst.
49. Integrate Office Admin.
50. Integrate Memory/Profile.
51. Integrate Entity Resolution.
52. Integrate Context Builder.
53. Integrate Verification.
54. Integrate Audit.
55. Support bulk notifications.
56. Support rate limiting.
57. Support flood protection.
58. Support cooldown.
59. Support threshold-crossing notifications.
60. Support optional channel fallback safely.
61. Support multi-channel delivery.
62. Track per-channel result.
63. Handle partial multi-channel success.
64. Support timezone.
65. Support localization.
66. Support deep links safely.
67. Never fake recipient identity.
68. Never fake provider capability.
69. Never fake delivery.
70. Never spam same logical occurrence.
71. Provide observability.

---

# Final Rule

Notification Skill không chỉ phải làm:

```text id="ntf169"
message
→ send
```

Nó phải vận hành:

```text id="ntf170"
Notification Request
       ↓
Validate Source
       ↓
Resolve Recipient
       ↓
Resolve Channel
       ↓
Check Capability
       ↓
Check Preferences
       ↓
Check Quiet Hours
       ↓
Check Expiration
       ↓
Deduplication
       ↓
Grouping / Cooldown
       ↓
Safety / Permission
       ↓
Queue
       ↓
Provider Send
       ↓
Track Provider Result
       ↓
Retry if Safe
       ↓
Delivery Receipt
       ↓
Verification
       ↓
Audit
       ↓
Final Status
```

Luôn tuân thủ:

```text id="ntf171"
REMINDER
≠
NOTIFICATION
```

```text id="ntf172"
TRIGGERED
≠
SENT
```

```text id="ntf173"
SENT
≠
DELIVERED
```

```text id="ntf174"
PROVIDER ACCEPTED
≠
USER RECEIVED
```

```text id="ntf175"
OPENED
≠
ACTION COMPLETED
```

```text id="ntf176"
AMBIGUOUS RECIPIENT
→ NO EXTERNAL SEND
```

```text id="ntf177"
EXACT DUPLICATE
→ DO NOT SEND AGAIN
```

```text id="ntf178"
TIMEOUT
→ CHECK DELIVERY STATE FIRST
→ DO NOT BLIND RESEND
```

```text id="ntf179"
QUIET HOURS
→ RESPECT DELIVERY POLICY
```

```text id="ntf180"
SOURCE NO LONGER RELEVANT
→ SUPPRESS STALE NOTIFICATION
```

```text id="ntf181"
EXPIRED
→ STOP UNNECESSARY DELIVERY
```

```text id="ntf182"
BULK SEND
→ VERIFY SCOPE + SAFETY
```

```text id="ntf183"
NOTIFICATION
→ NEVER BYPASS SAFETY
```

```text id="ntf184"
NOTIFICATION STATUS
→ MUST COME FROM REAL DELIVERY STATE
```

```text id="ntf185"
PARTIAL DELIVERY
≠
FULL SUCCESS
```

Mục tiêu cuối cùng:

**Notification Skill phải giúp TamCam AI quản lý sự chú ý của người dùng một cách thông minh: gửi đúng người, đúng nội dung, đúng kênh, đúng thời điểm; tôn trọng quiet hours và preference; không gửi trùng hoặc spam; biết dừng khi thông báo đã hết giá trị; và luôn phân biệt rõ giữa notification được tạo, được gửi và thực sự được delivered.**