---
name: report-generator
description: "Tạo báo cáo có cấu trúc cho TamCam AI từ dữ liệu, task, calendar, document, KPI, workflow, office case và các nguồn đã được xác minh. Skill xác định mục tiêu báo cáo, audience, phạm vi thời gian, nguồn dữ liệu và template; thu thập evidence, tính metric bằng deterministic code, tổng hợp facts, phân tích xu hướng/rủi ro, tạo recommendation có căn cứ, xây bảng/biểu đồ khi phù hợp và kiểm tra consistency trước khi xuất. Report Generator phải phân biệt Fact, Metric, Analysis, Inference và Recommendation; không được bịa số liệu, KPI, deadline hoặc kết luận khi nguồn không hỗ trợ. Skill có thể tạo draft/report artifact nhưng mọi hành động gửi, chia sẻ hoặc ghi đè external resource phải đi qua Permission, Safety/Confirmation và Verification."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: reporting-intelligence
  type: synthesis-skill
---

# Report Generator Skill

## Purpose

Report Generator là **Evidence-Based Reporting & Business Synthesis Layer** của TamCam AI.

Skill này xử lý các yêu cầu như:

```text
"Tạo báo cáo tuần cho tôi."
```

```text
"Tổng hợp KPI tháng này."
```

```text
"Làm báo cáo tiến độ project Tấm Cám AI."
```

```text
"Tạo báo cáo ticket quá hạn theo seller."
```

```text
"Tổng hợp kết quả học IELTS tuần này."
```

```text
"Tạo executive summary từ dữ liệu này."
```

Không vận hành:

```text
Sources
→ LLM viết một đoạn văn dài
→ Report
```

Mà phải:

```text
Reporting Request
      ↓
Understand Purpose
      ↓
Identify Audience
      ↓
Resolve Reporting Period
      ↓
Resolve Scope
      ↓
Identify Required Sources
      ↓
Permission Check
      ↓
Retrieve Evidence
      ↓
Validate Freshness / Completeness
      ↓
Calculate Metrics
      ↓
Build Findings
      ↓
Analyze Trends / Variance
      ↓
Identify Risks / Issues
      ↓
Generate Recommendations
      ↓
Build Tables / Charts
      ↓
Assemble Report
      ↓
Consistency Check
      ↓
Evidence Check
      ↓
Final Draft / Export
```

Mục tiêu:

**Biến dữ liệu và hoạt động của hệ thống thành báo cáo đáng tin cậy, có cấu trúc, có số liệu kiểm chứng và có thể dùng để ra quyết định.**

---

# Position in Agent Architecture

Recommended:

```text
USER / WORKFLOW
      ↓
Intent Understanding
      ↓
Context Builder
      ↓
Entity Resolution
      ↓
Report Generator
      ↓
Data Analyst / Domain Skills
      ↓
Report Validation
      ↓
Draft Report
      ↓
Permission
      ↓
Safety / Confirmation
      ↓
Export / Send / Share
      ↓
Verification
      ↓
Audit
```

---

# Core Principle

```text
NO EVIDENCE
→ NO FACT CLAIM
```

---

# Second Core Principle

```text
FACT
≠
ANALYSIS
≠
RECOMMENDATION
```

Ví dụ:

```text
Fact:
18 ticket quá hạn.
```

```text
Analysis:
Số ticket quá hạn tăng 28% so với tuần trước.
```

```text
Recommendation:
Ưu tiên xử lý nhóm seller có ticket quá hạn trên 48 giờ.
```

Ba lớp này phải được phân biệt.

---

# Third Core Principle

```text
LLM
≠
CALCULATOR
```

Các phép tính:

```text
sum
average
percentage
variance
growth
completion rate
SLA
ranking
```

phải dùng deterministic code/Data Analyst.

---

# Fourth Core Principle

```text
REPORT
≠
DATA DUMP
```

Báo cáo phải trả lời:

```text
What happened?
How important is it?
Why might it matter?
What requires attention?
What should happen next?
```

Không chỉ copy dữ liệu thô.

---

# Fifth Core Principle

```text
REPORTING PERIOD
MUST BE EXPLICIT
```

Không được trộn:

```text
this week
last month
all-time
```

trong cùng KPI mà không ghi rõ.

---

# Sixth Core Principle

**MỘT BÁO CÁO PHẢI PHÙ HỢP VỚI AUDIENCE.**

Executive:

```text
high-level
KPI
risk
decision
```

Operational:

```text
details
owners
deadlines
actions
exceptions
```

Technical:

```text
method
evidence
system status
errors
```

---

# When to Use This Skill

Use Report Generator khi user muốn:

- weekly report
- daily report
- monthly report
- KPI report
- progress report
- operations report
- executive report
- project status report
- seller report
- logistics report
- ticket report
- study progress report
- meeting report
- incident report
- analytics summary
- workflow run report
- document-based report
- comparison report
- management report
- presentation-ready summary

---

# DO NOT Use This Skill As Primary Skill When

## User chỉ hỏi một metric

```text
"GMV tháng này bao nhiêu?"
```

→ Data Analyst.

---

## User chỉ hỏi tài liệu

```text
"File này nói gì?"
```

→ Document Analyst / RAG QA.

---

## User chỉ muốn gửi email

```text
"Gửi report này cho Nam."
```

→ Report Generator có thể tạo nội dung, nhưng send thuộc Email/Notification + Safety.

---

# Supported Report Types

```text
DAILY_BRIEF
WEEKLY_REPORT
MONTHLY_REPORT

KPI_REPORT
OPERATIONS_REPORT
PROJECT_STATUS_REPORT

EXECUTIVE_SUMMARY
MANAGEMENT_REPORT

SALES_REPORT
LOGISTICS_REPORT
SELLER_REPORT
TICKET_REPORT

STUDY_PROGRESS_REPORT

MEETING_REPORT
INCIDENT_REPORT

DATA_ANALYSIS_REPORT
FORECAST_REPORT
ANOMALY_REPORT

CUSTOM_REPORT
```

---

# Report Lifecycle

```text
REQUESTED
      ↓
DATA_COLLECTED
      ↓
ANALYZED
      ↓
DRAFT
      ↓
VALIDATED
      ↓
READY
```

Optional:

```text
EXPORTED
SENT
ARCHIVED
FAILED
PARTIAL
```

---

# Report Status

```text
DRAFT
VALIDATED
READY
PARTIAL
FAILED
```

Never call:

```text
READY
```

if critical source/metric validation failed.

---

# Report Data Model

```ts
interface Report {
  id?: string;

  userId?: string;

  type: ReportType;

  title: string;

  purpose: string;

  audience: ReportAudience;

  period?: ReportingPeriod;

  scope: ReportScope;

  sections: ReportSection[];

  metrics: ReportMetric[];

  findings: ReportFinding[];

  risks: ReportRisk[];

  recommendations: ReportRecommendation[];

  evidence: ReportEvidence[];

  limitations: string[];

  status: ReportStatus;

  generatedAt: DateTime;
}
```

---

# Phase 1: Understand Reporting Intent

Extract:

```text
report type
purpose
audience
period
scope
format
desired detail
```

Example:

```text
"Tạo báo cáo tuần về task và lịch làm việc cho tôi."
```

Resolve:

```json
{
  "type": "WEEKLY_REPORT",
  "purpose": "review weekly productivity",
  "period": "current_week",
  "sources": [
    "TASK",
    "CALENDAR"
  ]
}
```

---

# Phase 2: Resolve Audience

Audience types:

```text
SELF
TEAM
MANAGER
EXECUTIVE
CLIENT
ACADEMIC
TECHNICAL
EXTERNAL
```

---

# Audience Model

```ts
interface ReportAudience {
  type: string;

  detailLevel:
    | "SUMMARY"
    | "STANDARD"
    | "DETAILED";

  technicalLevel?:
    | "LOW"
    | "MEDIUM"
    | "HIGH";
}
```

---

# Phase 3: Resolve Reporting Period

Examples:

```text
today
this week
last week
August 2026
Q3
01/08–14/08
```

Normalize with deterministic Time Resolver.

---

# Reporting Period Model

```ts
interface ReportingPeriod {
  start: DateTime;

  end: DateTime;

  timezone: string;

  label?: string;
}
```

---

# GATE

If period materially affects metrics and cannot be resolved:

```text
REPORTING_PERIOD_UNCLEAR
```

Do not silently use all-time.

---

# Phase 4: Resolve Scope

Possible:

```text
USER
PROJECT
TEAM
SELLER
CATEGORY
DATASET
WORKSPACE
DOCUMENT_SET
TASK_SET
CALENDAR
OFFICE_CASES
```

---

# Example

```text
"Báo cáo ticket seller ABC tuần này."
```

Scope:

```text
SELLER = ABC
PERIOD = current week
RESOURCE = tickets
```

---

# Phase 5: Build Source Plan

Report Generator determines required sources.

Example weekly work report:

```text
Tasks
Calendar
Workflow
optional Notes/Documents
```

KPI report:

```text
Dataset
Business targets
Previous period
```

---

# Source Plan

```ts
interface ReportSourceRequirement {
  sourceType: string;

  required: boolean;

  scope?: unknown;

  period?: ReportingPeriod;

  reason: string;
}
```

---

# Phase 6: Permission Check

Every source retrieval must be permission-scoped.

```text
Permission
→ Retrieve
```

not:

```text
Retrieve
→ Hide Unauthorized Data
```

---

# GATE

Unauthorized source:

```text
DO NOT INCLUDE
```

If required source unavailable:

report may become:

```text
PARTIAL
```

---

# Phase 7: Retrieve Evidence

Use domain owners:

```text
Task Manager
Calendar Assistant
Document Analyst
RAG QA
Data Analyst
Forecasting
Anomaly Detection
Workflow Automation
Office Admin
```

Do not bypass domain semantics.

---

# Phase 8: Source Freshness

Classify:

```text
REALTIME
FRESH
RECENT
STALE
UNKNOWN
```

Dynamic reports should prefer current source-of-truth.

---

# Example

Task status from:

```text
Task DB today
```

beats:

```text
conversation 5 days ago
```

---

# Phase 9: Data Completeness Check

Before report generation check:

```text
required periods present?
required entities present?
metrics calculable?
missing source?
missing denominator?
```

---

# Data Completeness

```text
COMPLETE
PARTIAL
INSUFFICIENT
```

---

# GATE

Critical data absent:

do not fabricate complete report.

---

# Phase 10: Define Report Questions

Good report structure answers explicit questions.

Example weekly project report:

```text
What was completed?
What remains?
Are deadlines at risk?
What changed?
What is blocked?
What needs attention next?
```

---

# Phase 11: Define Metrics

Metrics must derive from reporting purpose.

Do not add random KPIs.

---

# Example Task Report

```text
tasks created
tasks completed
tasks overdue
completion rate
high-priority open tasks
blocked tasks
```

---

# Example Operations Report

```text
ticket volume
resolved volume
backlog
overdue count
average resolution time
SLA rate
```

only if data/business rules exist.

---

# Phase 12: Metric Definition

Every metric should have:

```text
name
formula
unit
period
source
```

---

# Metric Model

```ts
interface ReportMetric {
  id: string;

  name: string;

  value: number | string;

  unit?: string;

  formula?: string;

  period?: ReportingPeriod;

  sourceIds: string[];

  comparison?: MetricComparison;

  status?: string;
}
```

---

# Phase 13: Metric Calculation

Use:

```text
deterministic code
Data Analyst
```

not LLM mental arithmetic.

---

# Example

Completion rate:

```text
completed eligible tasks
/
total eligible tasks
× 100
```

Need define denominator.

---

# Critical Principle

```text
RATE
WITHOUT DEFINED DENOMINATOR
→ INVALID METRIC
```

---

# Phase 14: Comparison Period

Possible:

```text
previous day
previous week
previous month
same period last year
target
forecast
```

Must label explicitly.

---

# Metric Comparison

```ts
interface MetricComparison {
  baselineType:
    | "PREVIOUS_PERIOD"
    | "TARGET"
    | "FORECAST"
    | "BENCHMARK";

  baselineValue: number;

  absoluteChange?: number;

  percentageChange?: number;
}
```

---

# Phase 15: Percentage Change

Handle zero denominator safely.

Do not output:

```text
+∞%
```

without explanation.

---

# Phase 16: Target vs Actual

Keep:

```text
TARGET
ACTUAL
VARIANCE
```

separate.

Example:

```text
Target: 100
Actual: 82
Variance: -18
Achievement: 82%
```

---

# Phase 17: Forecast vs Actual

If Forecasting exists:

```text
forecast
actual
error
```

Do not call forecast target.

---

# Phase 18: Historical Trend

Can use Data Analyst:

```text
up
down
flat
volatile
```

with computed evidence.

---

# Phase 19: Detect Key Findings

Not every metric deserves report headline.

Finding should be:

```text
relevant
material
supported
actionable or decision-useful
```

---

# Finding Model

```ts
interface ReportFinding {
  id: string;

  title: string;

  description: string;

  evidenceIds: string[];

  importance:
    | "LOW"
    | "MEDIUM"
    | "HIGH";

  type:
    | "POSITIVE"
    | "NEGATIVE"
    | "NEUTRAL"
    | "RISK"
    | "OPPORTUNITY";
}
```

---

# Phase 20: Separate Observation from Interpretation

Example:

Observation:

```text
Ticket backlog tăng từ 42 lên 63.
```

Interpretation:

```text
Backlog tăng 50%, cho thấy tốc độ xử lý thấp hơn tốc độ ticket mới trong kỳ.
```

Only say second statement if data supports throughput comparison.

---

# Phase 21: Anomaly Integration

Anomaly Detection may contribute:

```text
spike
drop
unusual seller
abnormal KPI
```

Report should distinguish:

```text
Anomaly detected
```

from:

```text
cause confirmed
```

---

# Phase 22: Forecast Integration

Possible section:

```text
Outlook
```

Include:

```text
forecast
uncertainty
confidence
```

Do not mix future estimate with actual results.

---

# Phase 23: Risk Identification

Risks may include:

```text
DEADLINE
BACKLOG
QUALITY
CAPACITY
DEPENDENCY
DATA_QUALITY
KPI
RESOURCE
```

---

# Report Risk

```ts
interface ReportRisk {
  id: string;

  description: string;

  severity:
    | "LOW"
    | "MEDIUM"
    | "HIGH";

  evidenceIds: string[];

  affectedArea?: string;

  recommendedResponse?: string;
}
```

---

# Phase 24: Recommendation Generation

Recommendation must be linked to finding/risk.

Bad:

```text
Cải thiện hiệu suất.
```

Good:

```text
Ưu tiên xử lý 12 ticket quá hạn trên 48 giờ của nhóm seller A trước backlog mới vì đây là nhóm chiếm 57% ticket quá hạn.
```

if evidence supports.

---

# Recommendation Model

```ts
interface ReportRecommendation {
  id: string;

  action: string;

  rationale: string;

  evidenceIds: string[];

  priority?:
    | "HIGH"
    | "MEDIUM"
    | "LOW";

  owner?: string;

  deadline?: DateTime;

  status:
    | "SUGGESTED"
    | "APPROVED"
    | "CREATED";
}
```

---

# Important Rule

```text
RECOMMENDATION
≠
CREATED TASK
```

Task creation requires Task Manager.

---

# Phase 25: Owner Assignment

Do not invent owner.

If source provides:

```text
assignee
manager
case owner
```

can use.

Otherwise:

```text
UNASSIGNED
```

---

# Phase 26: Recommendation Deadline

Do not invent deadlines.

Can say:

```text
priority = HIGH
```

without fabricated date.

---

# Phase 27: Report Structure

Default professional structure:

```text
1. Executive Summary
2. Reporting Scope
3. KPI / Key Metrics
4. Key Findings
5. Progress / Performance
6. Issues & Risks
7. Recommendations / Next Actions
8. Appendix / Evidence
```

Adapt to report type.

---

# Phase 28: Executive Summary

Should answer:

```text
overall status?
major change?
largest risk?
next priority?
```

Keep concise.

---

# Phase 29: Reporting Scope Section

Include:

```text
period
sources
entities
filters
limitations
```

Useful for trust.

---

# Phase 30: KPI Section

Use concise table:

| KPI | Actual | Baseline/Target | Variance | Status |
|---|---:|---:|---:|---|

Only include meaningful metrics.

---

# Phase 31: Progress Section

Project/task reports may include:

```text
Completed
In Progress
Blocked
Overdue
Upcoming
```

---

# Phase 32: Calendar/Activity Section

Could include:

```text
meetings held
focus blocks
scheduled hours
conflicts
```

only if relevant.

---

# Phase 33: Risk Section

Prioritize by:

```text
severity
impact
urgency
confidence
```

---

# Phase 34: Next Actions

Good next action has:

```text
what
why
owner if known
deadline if known
```

---

# Phase 35: Tables

Use tables when:

```text
comparison
ranking
structured KPI
status overview
```

Avoid giant tables in executive report.

---

# Phase 36: Charts

Potential:

```text
line
bar
stacked bar
scatter
histogram
```

Chart selection should match data semantics.

---

# Chart Rule

```text
Chart
→ Computed Data
```

Never LLM-invent chart values.

---

# Phase 37: Chart Types

## Line

```text
time trend
```

## Bar

```text
category comparison
ranking
```

## Stacked Bar

```text
status composition
```

## Scatter

```text
relationship
```

---

# Phase 38: Pie Chart

Use sparingly.

Only:

```text
small number
part-to-whole
```

Avoid dozens of categories.

---

# Phase 39: Report Evidence

Every important claim should trace to:

```text
source
metric
document
resource
```

---

# Evidence Model

```ts
interface ReportEvidence {
  id: string;

  sourceType: string;

  sourceId?: string;

  description?: string;

  period?: ReportingPeriod;

  confidence: number;

  provenance?: Record<string, unknown>;
}
```

---

# Phase 40: Source-Derived Fact

Mark internal type:

```text
FACT
```

Example:

```text
Task DB shows 7 overdue tasks.
```

---

# Phase 41: Derived Metric

Mark:

```text
DERIVED
```

Example:

```text
Completion rate = 76%.
```

---

# Phase 42: Analytical Interpretation

Mark:

```text
ANALYSIS
```

---

# Phase 43: Inference

If not directly proven:

```text
INFERENCE
```

with confidence.

---

# Phase 44: Recommendation

Mark:

```text
RECOMMENDATION
```

---

# Evidence Classes

```text
FACT
DERIVED_METRIC
ANALYSIS
INFERENCE
FORECAST
RECOMMENDATION
```

---

# Critical Rule

Do not collapse:

```text
INFERENCE
```

into:

```text
FACT
```

during natural-language generation.

---

# Phase 45: Contradiction Detection

Multiple sources may disagree.

Example:

Task DB:

```text
deadline = Aug 20
```

Document:

```text
deadline = Aug 18
```

Do not silently choose without authority/context.

Report:

```text
Deadline conflict detected.
```

or resolve with source priority if justified.

---

# Phase 46: Missing Data

If metric unavailable:

say:

```text
Không đủ dữ liệu để tính...
```

Do not hide missing KPI.

---

# Phase 47: Data Quality Section

If relevant:

```text
missing
duplicate
stale source
partial coverage
```

should appear in limitations.

---

# Phase 48: Report Confidence

Could classify:

```text
HIGH
MEDIUM
LOW
```

based on:

```text
source completeness
freshness
metric validity
conflicts
evidence coverage
```

---

# Report Confidence

```ts
interface ReportConfidence {
  level:
    | "HIGH"
    | "MEDIUM"
    | "LOW";

  reasons: string[];
}
```

---

# Phase 49: Consistency Check

Before final:

verify:

```text
same metric same value?
same date range?
totals reconcile?
percentages correct?
statuses consistent?
names/IDs consistent?
```

---

# Example

Executive Summary says:

```text
8 overdue tasks
```

KPI table says:

```text
7 overdue tasks
```

→ REPORT_CONSISTENCY_FAILED.

---

# Phase 50: Numeric Consistency

All duplicate references to same metric should reuse calculated value.

Do not recalculate independently in prose.

---

# Phase 51: Table Total Reconciliation

If table categories should sum to total:

verify.

Example:

```text
Completed 5
In Progress 3
Blocked 2
Total 10
```

---

# Phase 52: Percentage Reconciliation

Percentages should approximately sum appropriately where expected.

Allow rounding tolerance.

---

# Phase 53: Date Consistency

Report period must remain same across sections unless explicitly noted.

---

# Phase 54: Unit Consistency

Do not mix:

```text
VND
million VND
USD
```

without normalization/labels.

---

# Phase 55: Terminology Consistency

Use same business term.

Avoid:

```text
ticket overdue
late case
pending ticket
```

interchangeably if they represent different definitions.

---

# Phase 56: Claim Verification

For each important statement:

```text
claim
→ evidence
```

If unsupported:

remove or downgrade to inference.

---

# GATE

```text
UNSUPPORTED CRITICAL CLAIM
→ REPORT NOT VALIDATED
```

---

# Phase 57: Report Templates

Possible templates:

```text
WEEKLY_OPERATIONS
EXECUTIVE_KPI
PROJECT_STATUS
SELLER_PERFORMANCE
STUDY_PROGRESS
INCIDENT
FORECAST
ANOMALY
CUSTOM
```

Templates define structure, not facts.

---

# Phase 58: Weekly Operations Template

Suggested:

```text
Executive Summary
KPI Snapshot
Completed Work
Open / Overdue Work
Operational Issues
Risks
Next Week Priorities
```

---

# Phase 59: Project Status Template

```text
Overall Status
Milestone Progress
Completed
In Progress
Blocked
Risks
Decisions Needed
Next Actions
```

---

# Phase 60: KPI Report Template

```text
Executive Summary
KPI Scorecard
Trend
Target vs Actual
Variance Analysis
Risks
Recommendations
```

---

# Phase 61: Seller Performance Template

```text
Seller Overview
Orders / GMV
Conversion
Ticket / Complaint
Returns / Refunds
Trend
Anomalies
Risks
Recommended Actions
```

only metrics available in data.

---

# Phase 62: Study Progress Template

```text
Study Time
Completed Sessions
Skill Progress
Practice Results
Weak Areas
Consistency
Next Week Focus
```

No fake score if not tracked.

---

# Phase 63: Incident Report Template

```text
Incident Summary
Impact
Timeline
Affected Resources
Evidence
Root Cause Status
Recovery
Preventive Actions
```

Root cause can be:

```text
CONFIRMED
POSSIBLE
UNKNOWN
```

---

# Phase 64: Forecast Report

Integrate Forecasting result:

```text
Historical Performance
Forecast
Uncertainty
Scenario
Risks
Implications
```

---

# Phase 65: Anomaly Report

Integrate:

```text
Detected Anomalies
Actual vs Expected
Severity
Confidence
Possible Causes
Recommended Investigation
```

---

# Phase 66: Multi-Source Reports

Example:

```text
Task + Calendar + Data + Documents
```

Need unified scope and provenance.

Do not let one source overwrite another silently.

---

# Phase 67: Multi-Period Reports

Example:

```text
Week 1 vs Week 2
```

Each period must use same metric definition.

---

# Phase 68: Metric Definition Changes

If KPI formula changed between periods:

comparison may be invalid.

Flag:

```text
METRIC_DEFINITION_CHANGED
```

---

# Phase 69: Report Versioning

Reports may have:

```text
v1
v2
v3
```

especially after source updates.

Store:

```text
sourceVersion
generatedAt
reportVersion
```

---

# Phase 70: Snapshot vs Live Report

Distinguish:

```text
SNAPSHOT
```

from:

```text
LIVE
```

Snapshot is tied to source state at generation time.

---

# Phase 71: Reproducibility

Report should retain enough metadata:

```text
source IDs
dataset version
filters
period
metric formulas
```

to reproduce when required.

---

# Phase 72: Report Update

If user says:

```text
"Cập nhật báo cáo tuần."
```

Use previous report structure + newest data.

Do not blindly regenerate unrelated format unless requested.

---

# Phase 73: Incremental Update

Possible:

```text
existing report
+
new verified data
→ updated report
```

---

# Phase 74: Report Comparison

User:

```text
"So sánh báo cáo tuần này với tuần trước."
```

Need same definitions and scope.

---

# Phase 75: Executive Compression

Detailed report may contain 50 findings.

Executive summary should surface maybe:

```text
top KPIs
top risks
top actions
```

not every row.

---

# Phase 76: Report Granularity

Modes:

```text
EXECUTIVE
STANDARD
DETAILED
```

---

# EXECUTIVE

```text
decision-focused
short
```

---

# STANDARD

```text
metrics + findings + recommendations
```

---

# DETAILED

```text
methodology + tables + evidence + appendix
```

---

# Phase 77: Language / Style

Can adapt:

```text
Vietnamese
English
academic
business
technical
```

without altering factual content.

---

# Phase 78: Export Formats

Potential:

```text
MARKDOWN
HTML
DOCX
PDF
SLIDES
JSON
```

depending system capability.

Generating report content ≠ successfully exporting file.

---

# Phase 79: Export Safety

Saving local/user-owned draft:

typically low risk.

Overwriting existing external file:

requires:

```text
Permission
Safety
Verification
```

---

# Phase 80: Send / Share Report

Report Generator prepares report.

Sending belongs to:

```text
Notification
Email Assistant
File/Drive integration
```

with Safety.

---

# Critical Rule

```text
GENERATED REPORT
≠
SENT REPORT
```

---

# Phase 81: Automatic Reporting

Workflow Automation may run:

```text
Every Friday 17:00
→ Report Generator
```

---

# Phase 82: Workflow Report Input

Workflow should provide:

```text
period
scope
sources
template
recipient policy
```

---

# Phase 83: Workflow Result Truth

If workflow was PARTIAL:

Report must say:

```text
PARTIAL
```

not complete.

---

# Phase 84: Data Analyst Integration

Data Analyst should own:

```text
calculation
aggregation
trend
statistics
```

Report Generator owns:

```text
synthesis
structure
narrative
```

---

# Phase 85: Document Analyst Integration

Documents can provide:

```text
requirements
policy
meeting notes
action items
```

Facts must preserve evidence/provenance.

---

# Phase 86: RAG QA Integration

For deep source-specific sections:

```text
RAG QA
→ evidence
→ report
```

No evidence → no source claim.

---

# Phase 87: Task Manager Integration

Report may read:

```text
status
priority
deadline
owner
progress
```

Recommendations may become task drafts only via Task Manager.

---

# Phase 88: Calendar Integration

Report can include:

```text
meeting count
scheduled work blocks
conflicts
```

if relevant.

---

# Phase 89: Reminder Integration

Usually not core reporting source except:

```text
missed reminders
delivery issues
```

if report concerns reminder system.

---

# Phase 90: Forecasting Integration

Forecast fields must be clearly marked:

```text
FORECAST
```

not actual.

---

# Phase 91: Anomaly Detection Integration

Anomaly must preserve:

```text
actual
expected
severity
confidence
```

---

# Phase 92: Office Admin Integration

Office Admin provides:

```text
cases
owners
deadlines
approvals
SLA context
```

---

# Phase 93: Goal Decomposition Integration

Project report may map:

```text
Goal
→ Milestones
→ Deliverables
→ Tasks
```

for progress reporting.

---

# Phase 94: Notification Integration

After report READY:

possible:

```text
Notification
```

but not automatic unless workflow/user requested.

---

# Phase 95: Permission Integration

Permission applies to:

```text
source reads
exports
shared files
external sends
```

---

# Phase 96: Safety Integration

Safety required for:

```text
external distribution
overwrite
bulk share
sensitive report
```

---

# Phase 97: Verification Integration

After report file/export/send:

verify:

```text
artifact exists
correct version
correct destination
correct recipients
```

---

# Phase 98: Audit Integration

Audit important:

```text
report generated
exported
shared
sent
overwritten
```

with report ID/version.

---

# Phase 99: Privacy

Report must apply:

```text
minimum necessary data
mask sensitive fields
respect audience
```

---

# Example

Executive report does not need:

```text
employee private details
```

to show aggregate productivity.

---

# Phase 100: Sensitive Reports

Examples:

```text
HR
salary
personal performance
customer PII
```

need stronger access filtering.

---

# Report Request Interface

```ts
interface ReportRequest {
  userId: string;

  type: ReportType;

  purpose?: string;

  audience?: ReportAudience;

  period?: ReportingPeriod;

  scope?: ReportScope;

  sources?: ReportSourceRequirement[];

  template?: string;

  granularity?:
    | "EXECUTIVE"
    | "STANDARD"
    | "DETAILED";

  format?: string;
}
```

---

# Report Result Interface

```ts
interface ReportGeneratorResult {
  success: boolean;

  status:
    | "DRAFT"
    | "VALIDATED"
    | "READY"
    | "PARTIAL"
    | "FAILED";

  report?: Report;

  sourceCoverage: ReportSourceCoverage[];

  confidence: ReportConfidence;

  warnings: string[];

  missingData: string[];

  error?: ReportGeneratorError;
}
```

---

# Report Section

```ts
interface ReportSection {
  id: string;

  title: string;

  type:
    | "SUMMARY"
    | "METRICS"
    | "FINDINGS"
    | "PROGRESS"
    | "RISKS"
    | "RECOMMENDATIONS"
    | "TABLE"
    | "CHART"
    | "APPENDIX";

  content: unknown;

  evidenceIds?: string[];
}
```

---

# Input Schema

```json
{
  "userId": "",

  "report": {
    "type": "WEEKLY_REPORT",
    "title": null,
    "purpose": "",
    "audience": {
      "type": "SELF",
      "detailLevel": "STANDARD"
    },
    "period": null,
    "scope": {},
    "template": null,
    "format": "MARKDOWN"
  },

  "options": {
    "includeCharts": true,
    "includeRecommendations": true,
    "includeEvidence": true,
    "validateConsistency": true
  }
}
```

---

# Output Schema

```json
{
  "skill": "report-generator",

  "status": "READY",

  "reportId": "",

  "reportVersion": 1,

  "period": {},

  "scope": {},

  "sections": [],

  "metrics": [],

  "findings": [],

  "risks": [],

  "recommendations": [],

  "evidence": [],

  "confidence": {},

  "missingData": [],

  "warnings": []
}
```

---

# Error Types

```text
REPORT_REQUEST_INVALID

REPORT_TYPE_UNCLEAR

REPORTING_PERIOD_UNCLEAR
REPORT_SCOPE_UNCLEAR

REPORT_SOURCE_NOT_FOUND
REPORT_SOURCE_UNAVAILABLE
REPORT_SOURCE_PERMISSION_DENIED

REPORT_DATA_INSUFFICIENT

METRIC_DEFINITION_MISSING
METRIC_CALCULATION_FAILED
INVALID_DENOMINATOR

METRIC_DEFINITION_CHANGED

SOURCE_CONFLICT

REPORT_CONSISTENCY_FAILED
UNSUPPORTED_CLAIM

CHART_GENERATION_FAILED

REPORT_EXPORT_FAILED

PARTIAL_REPORT

PERMISSION_DENIED
CONFIRMATION_REQUIRED

VERIFICATION_FAILED
```

---

# Recovery

## Report Period Unclear

If period essential:

do not silently use all-time.

Return:

```text
REPORTING_PERIOD_UNCLEAR
```

---

# Source Missing

If optional:

continue with limitation.

If required:

```text
PARTIAL
```

or fail depending purpose.

---

# Permission Denied

Do not include restricted source.

---

# Metric Definition Missing

Do not calculate guessed KPI.

---

# Invalid Denominator

Return metric unavailable.

Do not divide by arbitrary value.

---

# Source Conflict

Preserve conflict.

Resolve only when source authority is known.

---

# Unsupported Claim

Remove/downgrade claim.

---

# Chart Failure

Report can remain valid without chart if core data exists.

State chart limitation.

---

# Export Failure

Content may be:

```text
READY
```

but artifact status:

```text
EXPORT_FAILED
```

Do not say file created.

---

# Partial Report

Clearly list:

```text
available sections
missing sections
```

---

# Anti-Patterns

## 1. Report = Long Paragraph

Không.

---

## 2. Report = Raw Data Dump

Không.

---

## 3. No Reporting Period

Không khi time-based.

---

## 4. No Audience Awareness

Không.

---

## 5. Invent KPI

Không.

---

## 6. Invent Target

Không.

---

## 7. Invent Deadline

Không.

---

## 8. Invent Owner

Không.

---

## 9. LLM Calculates Metrics

Không.

---

## 10. Percentage Without Denominator

Không.

---

## 11. Inference Presented As Fact

Không.

---

## 12. Forecast Presented As Actual

Không.

---

## 13. Anomaly Presented As Root Cause

Không.

---

## 14. Recommendation Presented As Executed Action

Không.

---

## 15. Conflicting Sources Hidden

Không.

---

## 16. Missing Data Hidden

Không.

---

## 17. Stale Data Presented As Current

Không.

---

## 18. Unauthorized Data Included

Tuyệt đối không.

---

## 19. All Metrics Treated Equally

Không.

---

## 20. Executive Report With Hundreds of Rows

Không.

---

## 21. Pie Chart for 30 Categories

Không.

---

## 22. Chart With Invented Values

Không.

---

## 23. Different KPI Definitions Across Periods

Không.

---

## 24. Same Metric Different Values Across Sections

Không.

---

## 25. Full Sensitive Data in Executive Report

Không.

---

## 26. Report Generated = Report Sent

Không.

---

## 27. Draft = Final

Không.

---

## 28. Export Attempt = File Created

Không.

---

## 29. Report Automatically Creates Tasks

Không.

---

## 30. Report Automatically Sends External Message

Không.

---

# Deterministic Responsibilities

Code/Data Analyst nên xử lý:

```text
aggregation
sum
average
median
percentage
rates
variance
growth
ranking
time comparison
KPI calculations
table totals
chart data
consistency checks
```

---

# LLM Responsibilities

LLM phù hợp cho:

```text
understand report purpose
choose useful structure
summarize findings
interpret metrics
write executive summary
generate evidence-backed recommendations
adapt tone to audience
```

LLM không nên:

```text
invent metrics
calculate totals
invent evidence
invent business thresholds
```

---

# Performance

## Build Source Plan First

Không query mọi datasource.

---

# Parallel Reads

Independent sources:

```text
Tasks ──────┐
Calendar ───┼→ Report
Metrics ────┤
Workflow ───┘
```

can fetch in parallel.

---

# Reuse Computed Metrics

Calculate once.

Reuse:

```text
summary
table
chart
analysis
```

---

# Aggregate Before LLM

Do not send millions of raw rows to LLM.

Use:

```text
Data Engine
→ aggregate
→ relevant evidence
→ LLM synthesis
```

---

# Context Budget

Prioritize:

```text
critical metrics
major findings
risks
evidence
```

over verbose raw records.

---

# Incremental Report Update

Reuse stable sections and refresh changed metrics.

---

# Cache

Can cache report computation by:

```text
source versions
period
scope
metric definitions
```

But invalidate when underlying source changes.

---

# Observability

Log:

```text
requestId
userId

reportId
reportType
reportVersion

periodStart
periodEnd

audience
granularity

sourceCount
requiredSourceCount
missingSourceCount

metricCount
findingCount
riskCount
recommendationCount

unsupportedClaimCount
consistencyErrorCount

reportStatus
confidence

generationLatency
validationLatency

errorCode
```

Do not log unnecessary private report content.

---

# Audit

Audit:

```text
REPORT_GENERATED
REPORT_EXPORTED
REPORT_SHARED
REPORT_SENT
REPORT_OVERWRITTEN
```

when relevant.

---

# Testing

Phải test ít nhất:

## Weekly Task Report

Correct period and task metrics.

---

## Monthly KPI Report

Correct target/actual/variance.

---

## No Target Available

Does not invent target.

---

## Previous Week Comparison

Correct period.

---

## Zero Previous Value

Percentage change handled safely.

---

## Task + Calendar Report

Multi-source consistent.

---

## Missing Calendar

Report marked partial if calendar required.

---

## Stale Task Source

Fresh DB preferred.

---

## Conflicting Deadline

Conflict exposed/resolved correctly.

---

## Metric Formula

Correct deterministic result.

---

## Completion Rate

Correct denominator.

---

## SLA Metric Missing Policy

No invented SLA.

---

## Executive Summary

Only top insights.

---

## Detailed Report

Evidence included.

---

## Forecast Section

Clearly marked forecast.

---

## Anomaly Section

Actual/expected/severity included.

---

## Recommendation

Evidence-linked.

---

## Recommendation Missing Owner

No fake owner.

---

## Recommendation Missing Deadline

No fake deadline.

---

## Unsupported Claim

Removed.

---

## Same Metric Multiple Sections

Same value.

---

## Table Total

Reconciles.

---

## Percentage Totals

Correct within rounding tolerance.

---

## Unit Mismatch

Detected.

---

## Metric Definition Change

Comparison flagged.

---

## Restricted HR Source

Excluded if unauthorized.

---

## Sensitive Field

Masked.

---

## Chart

Uses computed data.

---

## Chart Failure

Report still valid if possible.

---

## Export Failure

No fake file success.

---

## Workflow Report

Partial workflow preserved as partial.

---

## Report Version Update

New version correctly generated.

---

## User-Facing Report

Clear facts vs recommendations.

---

# Acceptance Criteria

Report Generator Skill hoàn chỉnh khi có thể:

1. Understand report request.
2. Resolve report type.
3. Resolve purpose.
4. Resolve audience.
5. Resolve detail level.
6. Resolve reporting period.
7. Resolve scope.
8. Build source plan.
9. Check source permissions.
10. Retrieve relevant data.
11. Validate source freshness.
12. Assess source completeness.
13. Define report questions.
14. Define metrics.
15. Preserve metric formula.
16. Calculate metrics deterministically.
17. Handle rates.
18. Handle denominator correctly.
19. Handle target vs actual.
20. Handle previous-period comparison.
21. Handle percentage changes.
22. Handle zero baseline safely.
23. Integrate Data Analyst.
24. Identify key findings.
25. Separate observation from interpretation.
26. Integrate Anomaly Detection.
27. Integrate Forecasting.
28. Identify risks.
29. Generate evidence-backed recommendations.
30. Never invent owner.
31. Never invent deadline.
32. Generate executive summary.
33. Generate KPI section.
34. Generate progress section.
35. Generate risk section.
36. Generate next-actions section.
37. Support tables.
38. Support chart planning.
39. Ensure charts use real data.
40. Preserve evidence/provenance.
41. Classify facts.
42. Classify derived metrics.
43. Classify analysis.
44. Classify inference.
45. Classify forecast.
46. Classify recommendation.
47. Detect source conflicts.
48. Expose missing data.
49. Assess report confidence.
50. Validate internal consistency.
51. Reconcile totals.
52. Validate percentages.
53. Validate dates.
54. Validate units.
55. Validate terminology.
56. Verify claims against evidence.
57. Support templates.
58. Support weekly reports.
59. Support monthly reports.
60. Support KPI reports.
61. Support project reports.
62. Support seller reports.
63. Support study reports.
64. Support incident reports.
65. Support forecast reports.
66. Support anomaly reports.
67. Support multi-source reports.
68. Support multi-period comparisons.
69. Detect metric definition changes.
70. Support report versioning.
71. Distinguish snapshot/live reports.
72. Support reproducibility.
73. Support incremental updates.
74. Support executive/standard/detailed modes.
75. Support language/style adaptation.
76. Support export handoff.
77. Integrate Task Manager.
78. Integrate Calendar Assistant.
79. Integrate Document Analyst.
80. Integrate RAG QA.
81. Integrate Workflow Automation.
82. Integrate Office Admin.
83. Integrate Goal Decomposition.
84. Integrate Notification.
85. Integrate Permission.
86. Integrate Safety/Confirmation.
87. Integrate Verification.
88. Integrate Audit.
89. Protect sensitive data.
90. Never fabricate business facts.
91. Never use LLM as calculator.
92. Never present forecast as actual.
93. Never present inference as fact.
94. Never present suggestion as executed action.
95. Provide machine-readable output.
96. Provide observability.

---

# Final Rule

Report Generator Skill không chỉ phải làm:

```text
Data
→ Summary
```

Nó phải vận hành:

```text
Report Request
      ↓
Resolve Purpose
      ↓
Resolve Audience
      ↓
Resolve Period
      ↓
Resolve Scope
      ↓
Build Source Plan
      ↓
Permission Check
      ↓
Retrieve Evidence
      ↓
Validate Freshness
      ↓
Validate Completeness
      ↓
Define Metrics
      ↓
Deterministic Calculation
      ↓
Historical Comparison
      ↓
Identify Findings
      ↓
Integrate Anomalies
      ↓
Integrate Forecasts
      ↓
Assess Risks
      ↓
Generate Recommendations
      ↓
Build Tables / Charts
      ↓
Assemble Sections
      ↓
Check Source Conflicts
      ↓
Check Numeric Consistency
      ↓
Check Claim Grounding
      ↓
Assess Confidence
      ↓
VALIDATED REPORT
      ↓
Export / Share / Send if Requested
      ↓
Permission / Safety
      ↓
Verification
      ↓
Audit
```

Luôn tuân thủ:

```text
NO EVIDENCE
→ NO FACT CLAIM
```

```text
FACT
≠
ANALYSIS
```

```text
ANALYSIS
≠
INFERENCE
```

```text
INFERENCE
≠
FACT
```

```text
FORECAST
≠
ACTUAL
```

```text
TARGET
≠
FORECAST
```

```text
RECOMMENDATION
≠
EXECUTED ACTION
```

```text
RATE
→ MUST HAVE VALID DENOMINATOR
```

```text
LLM
≠
CALCULATOR
```

```text
MISSING DATA
→ DISCLOSE
→ DO NOT INVENT
```

```text
CONFLICTING SOURCES
→ RESOLVE OR REPORT CONFLICT
```

```text
UNAUTHORIZED DATA
→ NEVER ENTER REPORT
```

```text
STALE DATA
≠
CURRENT TRUTH
```

```text
SAME METRIC
→ SAME COMPUTED VALUE ACROSS REPORT
```

```text
CHART
→ MUST COME FROM COMPUTED DATA
```

```text
DRAFT REPORT
≠
FINAL REPORT
```

```text
GENERATED REPORT
≠
EXPORTED REPORT
```

```text
EXPORTED REPORT
≠
SENT REPORT
```

```text
PARTIAL SOURCE COVERAGE
≠
COMPLETE REPORT
```

Mục tiêu cuối cùng:

**Report Generator Skill phải giúp TamCam AI biến dữ liệu rời rạc từ Task, Calendar, Document, KPI, Workflow, Forecast và Anomaly thành một báo cáo có thể tin tưởng và sử dụng để ra quyết định. Mỗi số liệu phải có nguồn và công thức rõ ràng, mỗi kết luận phải có evidence, mỗi recommendation phải liên kết với vấn đề thực tế, và Agent phải biết nói “không đủ dữ liệu” thay vì tạo một báo cáo trông chuyên nghiệp nhưng chứa thông tin không có căn cứ.**