---
name: anomaly-detection
description: "Phát hiện bất thường trong dữ liệu, KPI, chuỗi thời gian và hoạt động vận hành của TamCam AI bằng các phương pháp thống kê và machine learning có kiểm chứng. Skill xác định baseline bình thường, phát hiện spike/drop, outlier, level shift, trend break, seasonal anomaly, contextual anomaly và collective anomaly; đánh giá severity, confidence, business impact, possible cause và false-positive risk. Skill phải phân biệt data error với business anomaly, không coi mọi outlier là lỗi, không dùng threshold tùy ý mà không có căn cứ và không tự thực hiện action bên ngoài. Các cảnh báo có thể được delegate sang Notification, Workflow Automation, Office Admin, Task Manager hoặc Decision Support."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: anomaly-intelligence
  type: analytical-skill
---

# Anomaly Detection Skill

## Purpose

Anomaly Detection là **Abnormal Pattern & Operational Risk Detection Engine** của TamCam AI.

Skill này xử lý các câu như:

```text
"Hôm nay ticket tăng bất thường không?"
```

```text
"Tìm seller có GMV giảm mạnh."
```

```text
"Phát hiện các ngày doanh thu khác thường."
```

```text
"Task overdue tuần này có gì bất thường?"
```

```text
"Cảnh báo nếu tỷ lệ hoàn tiền tăng đột biến."
```

```text
"Kiểm tra file này có dữ liệu bất thường không."
```

Không vận hành:

```text
Data
→ nhìn thấy số lớn
→ gọi là anomaly
```

Mà phải:

```text
Data
      ↓
Understand Detection Objective
      ↓
Validate Dataset
      ↓
Identify Metric / Entity / Time
      ↓
Build Normal Baseline
      ↓
Detect Expected Patterns
      ↓
Detect Deviations
      ↓
Classify Anomaly Type
      ↓
Measure Magnitude
      ↓
Assess Confidence
      ↓
Assess Business Impact
      ↓
Check Data Quality
      ↓
Check False Positive Risk
      ↓
Generate Evidence
      ↓
Recommend / Delegate
```

Mục tiêu:

**Phát hiện đúng những điểm lệch khỏi hành vi bình thường và giải thích vì sao chúng đáng chú ý, thay vì chỉ đánh dấu mọi giá trị lớn/nhỏ là bất thường.**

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
Data Analyst
      ↓
Anomaly Detection
      ↓
Decision Support
      ↓
Workflow / Notification / Office Admin
```

Nếu phát hiện anomaly dẫn đến action:

```text
Anomaly
 ↓
Workflow / Planner / Domain Skill
 ↓
Permission
 ↓
Safety
 ↓
Execution
 ↓
Verification
```

Anomaly Detection không tự mutation resource.

---

# Core Principle

```text
OUTLIER
≠
ANOMALY
```

Một giá trị cực lớn có thể là:

```text
promotion day
holiday peak
major campaign
valid business event
```

không nhất thiết anomaly.

---

# Second Core Principle

```text
ANOMALY
≠
DATA ERROR
```

Ví dụ:

```text
Revenue = -5,000,000
```

có thể là:

```text
data error
refund accounting
business correction
```

Phải điều tra semantic trước.

---

# Third Core Principle

```text
NO BASELINE
→ NO STRONG ANOMALY CLAIM
```

Muốn biết một giá trị bất thường phải biết:

```text
normal behavior là gì?
```

---

# Fourth Core Principle

```text
STATIC THRESHOLD
≠
UNIVERSAL ANOMALY DETECTION
```

Ví dụ:

```text
ticket > 100
```

chỉ có ý nghĩa nếu business rule định nghĩa.

Không tự đặt threshold ngẫu nhiên.

---

# Fifth Core Principle

```text
SEASONAL PATTERN
≠
ANOMALY
```

Nếu thứ Hai luôn có ticket cao:

```text
Monday spike
```

có thể bình thường.

---

# Sixth Core Principle

```text
STATISTICAL ANOMALY
≠
BUSINESS CRITICAL EVENT
```

Severity phải xét:

```text
magnitude
confidence
business impact
duration
affected entities
```

---

# When to Use This Skill

Use Anomaly Detection khi cần:

- detect outlier
- detect spike
- detect sudden drop
- detect abnormal trend
- detect unexpected KPI movement
- detect unusual seller behavior
- detect abnormal order volume
- detect abnormal ticket volume
- detect unusual GMV
- detect overdue spike
- detect inventory anomaly
- detect operational anomaly
- detect abnormal employee workload
- detect unexpected time-series behavior
- monitor threshold
- anomaly alerting
- root-cause exploration
- fraud-like pattern screening if domain allows

---

# DO NOT Use This Skill As Primary Skill When

## User chỉ muốn mô tả dữ liệu

```text
"Doanh thu tháng này là bao nhiêu?"
```

→ Data Analyst.

---

## User muốn forecast

```text
"Doanh thu tháng tới là bao nhiêu?"
```

→ Forecasting.

---

## User muốn causal proof

```text
"Tại sao GMV giảm?"
```

→ Data Analyst / causal investigation.

Anomaly Detection chỉ có thể đưa:

```text
possible contributing factors
```

không chứng minh causality.

---

# Supported Anomaly Types

```text
POINT_ANOMALY
CONTEXTUAL_ANOMALY
COLLECTIVE_ANOMALY

SPIKE
DROP

LEVEL_SHIFT
TREND_BREAK

SEASONAL_ANOMALY

VARIANCE_CHANGE
VOLATILITY_SPIKE

RATE_ANOMALY
RATIO_ANOMALY

GROUP_ANOMALY
ENTITY_ANOMALY

DATA_QUALITY_ANOMALY
```

---

# POINT ANOMALY

Một observation khác đáng kể so với bình thường.

Example:

```text
Typical orders = 100–130/day

Today = 380
```

---

# CONTEXTUAL ANOMALY

Giá trị chỉ bất thường trong context cụ thể.

Example:

```text
200 orders on Singles' Day
→ normal

200 orders on normal Tuesday
→ possibly abnormal
```

---

# COLLECTIVE ANOMALY

Một sequence bất thường dù từng point riêng lẻ có vẻ bình thường.

Example:

```text
Revenue giảm nhẹ
7 ngày liên tiếp
```

---

# SPIKE

```text
sudden increase
```

---

# DROP

```text
sudden decrease
```

---

# LEVEL SHIFT

Baseline thay đổi:

```text
average 20/day
→ suddenly 50/day consistently
```

---

# TREND BREAK

Trend hiện tại đổi hướng bất thường.

---

# SEASONAL ANOMALY

Observation khác với expected seasonal behavior.

---

# RATE ANOMALY

Example:

```text
refund rate
conversion rate
late delivery rate
```

Need valid denominator.

---

# DATA QUALITY ANOMALY

Example:

```text
impossible values
duplicate explosion
missing data spike
schema change
```

---

# Anomaly Lifecycle

```text
DETECTED
      ↓
VALIDATED
      ↓
CLASSIFIED
      ↓
ASSESSED
      ↓
REPORTED
```

Optional:

```text
DISMISSED
ACKNOWLEDGED
RESOLVED
FALSE_POSITIVE
```

---

# Anomaly Model

```ts
interface Anomaly {
  id: string;

  datasetId?: string;

  entityId?: string;

  metric: string;

  anomalyType: AnomalyType;

  timestamp?: DateTime;

  actualValue: number;

  expectedValue?: number;

  expectedRange?: {
    lower?: number;
    upper?: number;
  };

  deviation?: number;

  anomalyScore: number;

  severity: AnomalySeverity;

  confidence: number;

  evidence: AnomalyEvidence[];

  possibleCauses: AnomalyHypothesis[];

  status: AnomalyStatus;
}
```

---

# Severity Levels

```text
INFO
LOW
MEDIUM
HIGH
CRITICAL
```

Do not base severity only on statistical score.

---

# Severity Concept

```text
Severity =
Magnitude
× Business Impact
× Duration
× Scope
× Confidence
```

Conceptual only.

---

# Phase 1: Understand Detection Objective

Extract:

```text
metric
entity
time range
group
expected behavior
business threshold
```

Example:

```text
"Seller nào có GMV giảm bất thường tuần này?"
```

Resolve:

```json
{
  "metric": "GMV",
  "entity": "SELLER",
  "period": "this_week",
  "direction": "DROP"
}
```

---

# Phase 2: Validate Dataset

Check:

```text
dataset exists
non-empty
schema valid
metric available
time/entity columns valid
```

---

# GATE

No target metric:

```text
ANOMALY_METRIC_UNCLEAR
```

---

# Phase 3: Identify Metric Semantics

Need distinguish:

```text
COUNT
AMOUNT
RATE
RATIO
DURATION
PERCENTAGE
SCORE
```

---

# Important Rule

Rate anomaly requires:

```text
numerator
denominator
```

not only displayed percentage when deeper validation needed.

---

# Phase 4: Resolve Time Dimension

If temporal detection:

need:

```text
date
datetime
frequency
timezone where relevant
```

---

# Phase 5: Determine Detection Granularity

Example:

```text
daily
weekly
monthly
per seller
per category
per warehouse
```

Granularity matters.

---

# Example

Daily order anomaly may disappear at monthly aggregation.

Do not mix granularities silently.

---

# Phase 6: Sort Time Series

Always chronological before temporal anomaly detection.

---

# Phase 7: Detect Missing Periods

Missing data can mimic anomaly.

Example:

```text
Monday data missing
Tuesday contains combined Monday + Tuesday volume
```

Tuesday may look like spike.

---

# GATE

Data completeness issue:

flag before strong business anomaly claim.

---

# Phase 8: Detect Duplicate Records

Duplicates may cause fake spike.

Check:

```text
primary/business keys
timestamps
entity keys
```

---

# Phase 9: Detect Schema Changes

Example:

```text
revenue column switched from VND to thousands VND
```

This may create huge apparent anomaly.

Need detect metadata/schema change if available.

---

# Phase 10: Build Baseline

Baseline may use:

```text
global historical mean
median
rolling window
same weekday
same season
peer group
forecast expected value
business-defined threshold
```

depending context.

---

# Important Principle

```text
RIGHT BASELINE
>
COMPLEX ALGORITHM
```

---

# Phase 11: Static Baseline

Simple metrics:

```text
mean
median
standard deviation
IQR
```

useful for stable non-temporal data.

---

# Phase 12: Rolling Baseline

Example:

```text
rolling 7-day mean
rolling 30-day median
```

for evolving systems.

Must use historical-only window.

---

# Critical Rule

For time t:

```text
baseline(t)
```

must not include future observations if detection is meant to simulate real-time monitoring.

---

# Phase 13: Seasonal Baseline

Example:

Compare Monday with previous Mondays.

Not Monday with all days indiscriminately.

---

# Phase 14: Peer Baseline

Example:

Seller A compared with:

```text
same category
same maturity
similar scale
```

not necessarily all sellers.

---

# Phase 15: Forecast-Based Baseline

Can use Forecasting Skill:

```text
expected = forecast
actual = observed
```

Then anomaly based on forecast residual.

---

# Forecast Integration

```text
Forecasting Skill
→ expected range
→ Anomaly Detection
```

---

# Phase 16: Business Threshold Baseline

If official rule:

```text
late delivery rate > 5%
```

then threshold-based anomaly is valid.

Provenance must show:

```text
BUSINESS_RULE
```

---

# Phase 17: Statistical Methods

Possible:

```text
Z_SCORE
ROBUST_Z_SCORE
IQR
MAD
PERCENTILE
```

for appropriate data.

---

# Z-Score

Appropriate only when distribution assumptions reasonably suitable.

Do not blindly use:

```text
|z| > 3
```

for every dataset.

---

# Robust Z-Score

Median/MAD can be more robust for skewed/outlier-heavy data.

---

# IQR

Useful for general outlier screening.

---

# Phase 18: Time-Series Methods

Possible:

```text
rolling residual
seasonal decomposition residual
forecast residual
change-point detection
control charts
```

depending implementation.

---

# Phase 19: Machine Learning Methods

Optional:

```text
Isolation Forest
Local Outlier Factor
One-Class SVM
Autoencoder
```

only if data and runtime justify.

---

# Important Rule

```text
ML ANOMALY SCORE
≠
GROUND TRUTH
```

---

# Phase 20: Method Selection

Selection depends on:

```text
data size
distribution
time-series nature
seasonality
labels availability
dimensionality
interpretability requirement
```

---

# Phase 21: Simple Before Complex

Start:

```text
business rule
robust statistics
forecast residual
```

before complex ML when sufficient.

---

# Phase 22: Directional Detection

User may specifically want:

```text
UPWARD
DOWNWARD
BOTH
```

Example:

```text
GMV drop
```

Do not report high GMV spikes unless relevant.

---

# Phase 23: Deviation Calculation

Could compute:

```text
absolute deviation
relative deviation
percentage deviation
standardized deviation
```

---

# Example

```text
Expected = 100
Actual = 160
Deviation = +60
Relative = +60%
```

---

# Phase 24: Anomaly Score

Score should be algorithm-defined.

Normalize if helpful:

```text
0–1
```

but preserve method semantics.

Do not make arbitrary score just for UI.

---

# Phase 25: Confidence

Confidence may consider:

```text
baseline quality
data quality
sample size
method agreement
seasonality coverage
business-rule evidence
```

---

# Important Separation

```text
ANOMALY SCORE
≠
CONFIDENCE
```

A high score with bad data may still have low confidence.

---

# Phase 26: Multi-Method Agreement

Could combine:

```text
robust z-score
forecast residual
business threshold
```

If multiple independent methods agree:

confidence may increase.

---

# Phase 27: Avoid Majority-Vote Blindness

Methods may be correlated.

Do not assume:

```text
3 algorithms agree
→ definitely anomaly
```

without examining method independence.

---

# Phase 28: Classify Data Error vs Business Anomaly

Possible:

```text
DATA_ERROR
POSSIBLE_DATA_ERROR
BUSINESS_ANOMALY
VALID_EXTREME
UNKNOWN
```

---

# Data Error Signals

```text
impossible range
duplicate rows
type conversion
unit mismatch
missing key
schema shift
```

---

# Valid Extreme Example

```text
11.11 campaign
GMV +300%
```

may be legitimate.

---

# Phase 29: Contextual Validation

Check:

```text
holiday
promotion
campaign
system migration
business closure
known incident
```

if context available.

---

# Phase 30: Event Annotation

Known events can explain anomaly.

Example:

```text
Promotion started 2026-08-01
```

Anomaly result:

```text
possible explanation: promotion
```

Do not claim causality unless evidence supports.

---

# Phase 31: Root-Cause Hypotheses

Possible causes must be labeled:

```text
HYPOTHESIS
```

not:

```text
PROVEN_CAUSE
```

---

# Hypothesis Model

```ts
interface AnomalyHypothesis {
  description: string;

  evidence: string[];

  confidence:
    | "LOW"
    | "MEDIUM"
    | "HIGH";

  status:
    | "POSSIBLE"
    | "SUPPORTED"
    | "UNVERIFIED";
}
```

---

# Phase 32: Drill-Down

For aggregate anomaly:

```text
Total GMV ↓
```

Drill into:

```text
seller
category
region
traffic
conversion
orders
```

where data supports.

---

# Example

```text
GMV -30%
```

Could decompose:

```text
Traffic -5%
Conversion -22%
AOV -6%
```

if those metrics exist.

Do not invent decomposition.

---

# Phase 33: Contribution Analysis

For additive metrics:

```text
Total drop
→ contribution by group
```

Compute deterministically.

---

# Phase 34: Ratio Decomposition

Rates require care.

Example:

```text
refund rate = refunds / orders
```

Investigate numerator and denominator separately.

---

# Phase 35: Duration

Anomaly may persist:

```text
1 observation
3 days
4 weeks
```

Duration affects severity.

---

# Phase 36: Recurrence

Anomaly repeated periodically may indicate:

```text
unmodeled seasonality
systematic issue
```

not isolated anomaly.

---

# Phase 37: Collective Pattern

Example:

```text
small daily decrease
for 14 consecutive days
```

could be more important than one spike.

---

# Phase 38: Level Shift Detection

Compare pre/post windows.

Example:

```text
Before:
avg = 20

After:
avg = 45
```

Need enough observations.

---

# Phase 39: Variance Anomaly

Mean may remain same but volatility increases.

Example:

```text
Orders:
stable 100 ± 5
→ now 100 ± 40
```

Flag:

```text
VOLATILITY_SPIKE
```

---

# Phase 40: Change Point

Detect likely boundary:

```text
time when behavior changed
```

Not always exact.

Confidence required.

---

# Phase 41: Entity-Level Detection

Example:

```text
find anomalous sellers
```

Need normalize scale.

Large sellers naturally have larger absolute changes.

Possible compare:

```text
relative deviation
peer-adjusted metric
```

---

# Phase 42: Group-Level Detection

Example:

```text
category
region
warehouse
team
```

Need sufficient sample per group.

---

# Phase 43: Small Sample Warning

Entity with:

```text
2 observations
```

should not receive high-confidence anomaly label.

---

# Phase 44: Cold-Start Entities

New entity without baseline:

```text
NO_PERSONAL_BASELINE
```

May compare peer group if valid.

But label:

```text
LOWER_CONFIDENCE
```

---

# Phase 45: Multivariate Anomaly

Single point may look normal individually but abnormal jointly.

Example:

```text
high traffic
low orders
normal revenue
```

unusual combination.

Optional ML/statistical method.

---

# Phase 46: Explainability

Every important anomaly should provide:

```text
actual
expected
difference
baseline
why flagged
```

---

# Good Explanation

```text
Ticket volume hôm nay là 87, trong khi median 30 ngày gần nhất cho cùng thứ Sáu là 29.

Mức tăng: +200%.

Giá trị nằm ngoài robust expected range 17–43.

Confidence: High.
```

---

# Bad Explanation

```text
AI phát hiện bất thường vì anomaly score cao.
```

---

# Phase 47: Evidence Model

```ts
interface AnomalyEvidence {
  type:
    | "BASELINE"
    | "BUSINESS_RULE"
    | "STATISTICAL"
    | "FORECAST_RESIDUAL"
    | "PEER_COMPARISON"
    | "DATA_QUALITY"
    | "EVENT_CONTEXT";

  description: string;

  value?: unknown;
}
```

---

# Phase 48: Severity Assessment

Severity depends on:

```text
magnitude
duration
business impact
entity importance
scope
confidence
```

---

# Example

Small statistical anomaly in low-value seller:

```text
LOW
```

Moderate anomaly affecting 80% orders:

```text
HIGH
```

---

# Phase 49: Business Impact

Possible:

```text
REVENUE
SLA
CUSTOMER_EXPERIENCE
CAPACITY
INVENTORY
RISK
PRODUCTIVITY
UNKNOWN
```

Do not invent financial impact without calculation/data.

---

# Phase 50: False Positive Risk

Anomaly output should consider:

```text
known campaign
seasonality
low sample
data gap
structural break
```

---

# False Positive Risk

```text
LOW
MEDIUM
HIGH
```

---

# Phase 51: Alert Eligibility

Not every anomaly deserves notification.

Possible condition:

```text
severity >= HIGH
AND confidence >= threshold
AND falsePositiveRisk != HIGH
```

Policy-driven.

---

# Important Rule

Anomaly Detection returns:

```text
alertRecommended
```

Notification Skill decides delivery.

---

# Phase 52: Alert Deduplication

Same unresolved anomaly should not alert every run.

Need:

```text
anomalyKey
```

Example:

```text
metric
entity
anomalyType
time window
```

---

# Phase 53: Alert Cooldown

Repeated anomaly:

```text
KPI still below threshold
```

should not create endless notification.

Workflow/Notification handles cooldown.

---

# Phase 54: State Transition Alerting

Prefer:

```text
NORMAL → ANOMALOUS
```

rather than:

```text
ANOMALOUS → ANOMALOUS
```

every poll.

---

# Phase 55: Escalation

If anomaly worsens:

```text
MEDIUM → HIGH
```

new alert may be justified.

---

# Phase 56: Resolution Detection

If metric returns to normal:

```text
ANOMALOUS → NORMAL
```

can mark anomaly:

```text
RESOLVED
```

---

# Phase 57: Anomaly Tracking

Maintain:

```text
firstDetectedAt
lastDetectedAt
duration
status
```

---

# Phase 58: Anomaly Record

```ts
interface AnomalyRecord {
  id: string;

  anomalyKey: string;

  firstDetectedAt: DateTime;

  lastDetectedAt: DateTime;

  status:
    | "OPEN"
    | "ACKNOWLEDGED"
    | "RESOLVED"
    | "FALSE_POSITIVE";

  currentSeverity: AnomalySeverity;

  detectionCount: number;
}
```

---

# Phase 59: Feedback Loop

User/admin may mark:

```text
FALSE_POSITIVE
VALID_ANOMALY
EXPECTED_EVENT
```

Feedback can improve policies/models.

Do not blindly retrain from one label.

---

# Phase 60: Threshold Tuning

Threshold should balance:

```text
precision
recall
alert volume
business risk
```

If labeled history exists, evaluate.

---

# Phase 61: Precision / Recall

If anomaly labels exist:

use:

```text
precision
recall
F1
PR-AUC
```

as appropriate.

Accuracy can be misleading because anomalies are rare.

---

# Phase 62: Unsupervised Evaluation

Without labels:

use:

```text
stability
review sampling
alert rate
business validation
synthetic anomaly tests
```

Do not pretend precision is known.

---

# Phase 63: Backtesting

For time-series detector:

simulate historical monitoring.

At each t:

```text
use only past
→ detect t
```

Avoid future leakage.

---

# Phase 64: Detection Latency

Measure:

```text
event occurs
→ anomaly detected
```

Important for operational systems.

---

# Phase 65: Detector Drift

Normal behavior changes over time.

Baseline/model may become stale.

Monitor:

```text
alert rate
false positives
residual distribution
baseline drift
```

---

# Phase 66: Adaptive Baseline

Possible rolling updates.

But anomaly itself should not immediately contaminate baseline.

---

# Important Principle

```text
ANOMALOUS OBSERVATION
→ DO NOT BLINDLY TEACH BASELINE THAT IT IS NORMAL
```

---

# Phase 67: Baseline Contamination

Large anomalies in rolling window can shift mean and hide future anomalies.

Use robust statistics/exclusion strategy when justified.

---

# Phase 68: Seasonal Baseline Updating

Seasonality may evolve.

Re-estimate periodically with sufficient history.

---

# Phase 69: Threshold Versioning

Store:

```text
detectorVersion
thresholdVersion
baselineVersion
```

for reproducibility/audit.

---

# Phase 70: Detector Model Registry

Optional:

```text
detectorId
model
version
status
metrics
```

Statuses:

```text
CANDIDATE
ACTIVE
DEGRADED
RETIRED
```

---

# Phase 71: Data Analyst Integration

Recommended:

```text
Data Analyst
      ↓
Validated Dataset
      ↓
Anomaly Detection
```

Data Analyst handles:

```text
schema
quality
metrics
aggregation
```

Anomaly Detection handles:

```text
normal vs abnormal
```

---

# Phase 72: Forecasting Integration

Forecasting provides expected future baseline.

```text
forecast
+
actual
→ residual
→ anomaly detection
```

---

# Phase 73: Office Admin Integration

Examples:

```text
ticket backlog spike
SLA risk
employee workload anomaly
case volume anomaly
```

Delegate anomaly result.

---

# Phase 74: Task Manager Integration

Examples:

```text
overdue tasks suddenly increase
completion rate drops
```

Anomaly Detection should not directly create tasks unless downstream action requested.

---

# Phase 75: Workflow Automation Integration

Example:

```text
Every hour:
check order anomaly

IF HIGH severity
→ notify
```

---

# Phase 76: Notification Integration

Send:

```text
anomaly summary
severity
actual
expected
impact
```

Do not send huge raw analysis.

---

# Phase 77: Decision Support Integration

Anomaly result may feed:

```text
investigate
do nothing
monitor
escalate
```

Decision Support should weigh options.

---

# Phase 78: RAG Integration

Known explanations may exist in:

```text
incident reports
campaign calendar
policy docs
```

RAG can provide contextual evidence.

Do not use document text to fabricate metric values.

---

# Phase 79: Calendar Integration

Business/event calendar may explain:

```text
holiday
promotion
campaign
maintenance
```

if available.

---

# Phase 80: Memory Integration

Memory may supply:

```text
user alert preference
important KPIs
```

Not numerical baseline unless explicitly modeled/stored appropriately.

---

# Phase 81: Safety

Detection is read/compute.

Usually no confirmation.

But downstream:

```text
cancel orders
delete data
send external message
```

requires Safety.

---

# Phase 82: Audit

Audit important:

```text
high-severity anomaly
automated downstream decision
threshold change
detector version change
```

No need to audit every normal observation.

---

# Phase 83: Detection Engine Interface

```ts
interface AnomalyDetectionEngine {
  buildBaseline(
    input: BaselineInput
  ): Promise<BaselineModel>;

  detect(
    input: DetectionInput,
    baseline: BaselineModel
  ): Promise<AnomalyCandidate[]>;

  validate(
    candidates: AnomalyCandidate[],
    context: AnomalyValidationContext
  ): Promise<Anomaly[]>;
}
```

---

# Phase 84: Baseline Model

```ts
interface BaselineModel {
  method: string;

  period?: string;

  expected?: number;

  lowerBound?: number;

  upperBound?: number;

  parameters?: Record<string, unknown>;

  trainingStart?: DateTime;

  trainingEnd?: DateTime;

  version?: string;
}
```

---

# Phase 85: Detection Input

```json
{
  "dataset": {
    "datasetId": "",
    "sheet": null,
    "filters": {}
  },

  "detection": {
    "metric": "",
    "timeColumn": null,
    "entityColumn": null,
    "groupBy": [],
    "direction": "BOTH",
    "method": "AUTO"
  },

  "options": {
    "includeRootCauseHints": true,
    "includePeerComparison": true,
    "includeDataQualityChecks": true
  }
}
```

---

# Phase 86: Detection Output

```json
{
  "skill": "anomaly-detection",

  "status": "COMPLETED",

  "baseline": {},

  "anomalies": [],

  "summary": {
    "totalDetected": 0,
    "highSeverity": 0
  },

  "warnings": [],

  "limitations": []
}
```

---

# Result Interface

```ts
interface AnomalyDetectionResult {
  success: boolean;

  status:
    | "COMPLETED"
    | "NO_ANOMALIES"
    | "LOW_CONFIDENCE"
    | "INSUFFICIENT_DATA"
    | "FAILED";

  baseline?: BaselineModel;

  anomalies: Anomaly[];

  warnings: string[];

  limitations: string[];

  error?: AnomalyDetectionError;
}
```

---

# Phase 87: User-Facing Result

Good format:

```text
Phát hiện 3 điểm bất thường.

1. Ticket volume — HIGH
   Actual: 87
   Expected: 22–41
   Deviation: +182%
   Confidence: High

2. Refund rate — MEDIUM
   Actual: 8.2%
   Baseline: 3.1%
   Confidence: Medium
   Lưu ý: số đơn hôm nay thấp hơn bình thường.

3. Seller ABC GMV — MEDIUM
   Change: -42%
   Peer median: -5%
```

---

# Phase 88: No Anomaly Result

Do not say:

```text
Everything is definitely normal.
```

Better:

```text
Không phát hiện anomaly vượt tiêu chí hiện tại trong dữ liệu được kiểm tra.
```

---

# Phase 89: Confidence Language

Use:

```text
high confidence
medium confidence
low confidence
```

Do not imply certainty.

---

# Error Types

```text
ANOMALY_METRIC_UNCLEAR

DATASET_NOT_FOUND
DATASET_EMPTY

METRIC_NOT_FOUND
INVALID_METRIC_TYPE

TIME_COLUMN_INVALID

INSUFFICIENT_DATA
INSUFFICIENT_BASELINE

IRREGULAR_FREQUENCY

DATA_QUALITY_CRITICAL

DUPLICATE_DATA_RISK

MISSING_PERIOD_RISK

BASELINE_BUILD_FAILED

ANOMALY_DETECTION_FAILED

SEASONALITY_UNRESOLVED

PEER_GROUP_UNAVAILABLE

BUSINESS_THRESHOLD_MISSING

MODEL_UNAVAILABLE

LOW_CONFIDENCE

PARTIAL_SUCCESS
```

---

# Recovery

## Metric Unclear

Do not scan arbitrary every numeric column and overwhelm user unless request is broad.

Return:

```text
ANOMALY_METRIC_UNCLEAR
```

or perform safe broad profiling when explicitly requested.

---

# Dataset Empty

No anomaly claim.

---

# Insufficient Baseline

Return:

```text
INSUFFICIENT_BASELINE
```

Can still provide descriptive extreme values, but label them:

```text
OUTLIER CANDIDATE
```

not confirmed anomaly.

---

# Missing Period Risk

Resolve data completeness first.

---

# Duplicate Risk

Deduplicate only when duplicate semantics are known.

---

# No Business Threshold

Use statistical baseline if valid.

Do not invent business threshold.

---

# Seasonal History Insufficient

Use simpler baseline with warning.

---

# Peer Group Missing

Do not fabricate peer comparison.

---

# ML Detector Fails

Fallback to validated statistical method if possible.

---

# Low Confidence

Return anomaly candidate + limitations.

Do not send automatic high-severity alert.

---

# Anti-Patterns

## 1. Largest Value = Anomaly

Không.

---

## 2. Smallest Value = Anomaly

Không.

---

## 3. Outlier = Error

Không.

---

## 4. Outlier = Business Anomaly

Không.

---

## 5. One Threshold for Everything

Không.

---

## 6. Arbitrary 20% Threshold

Không without policy.

---

## 7. Z-Score Everywhere

Không.

---

## 8. Ignore Distribution

Không.

---

## 9. Ignore Seasonality

Không.

---

## 10. Ignore Weekday Pattern

Không.

---

## 11. Ignore Campaigns

Không if context available.

---

## 12. Ignore Missing Data

Không.

---

## 13. Missing = Zero

Không.

---

## 14. Ignore Duplicates

Không.

---

## 15. Ignore Unit Changes

Không.

---

## 16. Remove Outliers Automatically

Không.

---

## 17. Future Leakage in Baseline

Không.

---

## 18. Current Point Included in Its Own Baseline

Avoid when real-time anomaly detection semantics require prior-only baseline.

---

## 19. New Seller Compared to Mature Sellers Blindly

Không.

---

## 20. Absolute Difference Only

Không for different-scale entities.

---

## 21. Percentage Difference Only

Không when denominator near zero.

---

## 22. High Score = High Business Severity

Không.

---

## 23. Statistical Significance = Business Importance

Không.

---

## 24. Hypothesis = Cause

Không.

---

## 25. Repeated Alert Every Poll

Không.

---

## 26. Alert Without Confidence

Không for important monitoring.

---

## 27. Alert Without Actual vs Expected

Không.

---

## 28. ML Black Box Only

Không if simple explainable method suffices.

---

## 29. Accuracy Metric for Rare Anomalies

Không.

---

## 30. LLM Calculates Anomaly Scores

Không.

---

## 31. LLM Invents Baseline

Không.

---

## 32. Anomaly Detection Executes External Action

Không.

---

# Deterministic Responsibilities

Code/statistical engine nên xử lý:

```text
sorting
aggregation
rolling windows
mean
median
std
MAD
IQR
percentiles
z-score
robust z-score
rates
ratios
residuals
deviation
change-point calculations
peer comparison
alert thresholds
```

---

# LLM Responsibilities

LLM phù hợp cho:

```text
understand detection objective
interpret metric semantics
explain anomaly
generate root-cause hypotheses
summarize business impact
```

LLM không nên:

```text
calculate anomaly score manually
invent normal range
invent threshold
declare causality
```

---

# Performance

## Filter First

Use:

```text
time range
entity
metric
group
```

before full processing.

---

# Aggregate At Required Granularity

Do not analyze transaction-level data if user asks:

```text
weekly revenue anomaly
```

after valid weekly aggregation.

---

# Incremental Detection

For live systems:

```text
new data
→ update baseline
→ detect latest point
```

instead of rescanning full history every time.

---

# Cache Baselines

Key:

```text
datasetVersion
metric
entity/group
frequency
detectorVersion
```

---

# Invalidate Baseline When

```text
schema changes
data corrected
business rule changes
detector changes
```

---

# Parallel Entity Detection

For many sellers/categories:

can batch/parallel with bounded resources.

---

# Avoid One Heavy Model Per Entity

Use scalable strategy for thousands of entities.

---

# Observability

Log:

```text
requestId
userId

datasetId
datasetVersion

metric
entityDimension
frequency

detectionMethod
baselineMethod

observations
baselineSize

candidateCount
confirmedAnomalyCount

severityCounts

lowConfidenceCount
falsePositiveRiskCount

detectionLatency

detectorVersion
errorCode
```

Do not log unnecessary raw records.

---

# Evaluation

If labels available:

```text
precision
recall
F1
PR-AUC
false positive rate
detection latency
```

---

# Operational Metrics

Also track:

```text
alerts/day
alerts/entity
acknowledgement rate
false-positive feedback
resolved anomalies
```

---

# Testing

Phải test ít nhất:

## Simple High Outlier

Stable data + one spike.

Detected.

---

## Valid Campaign Spike

Context prevents false critical anomaly.

---

## Sudden Drop

Detected.

---

## Weekday Seasonality

Monday high not falsely anomalous.

---

## Seasonal Anomaly

Unusual Monday detected against Monday baseline.

---

## Missing Day

Not automatically treated as zero.

---

## Duplicate Rows

Fake spike detected as data-quality risk.

---

## Unit Change

Detected as schema/data anomaly.

---

## Level Shift

Persistent mean change detected.

---

## Trend Break

Detected.

---

## Volatility Increase

Detected.

---

## Collective Decline

Sequence detected.

---

## Ratio Anomaly

Correct numerator/denominator.

---

## Zero Denominator

No invalid percentage.

---

## Seller Peer Comparison

Scale-aware.

---

## New Seller

Low-confidence/cold-start handling.

---

## Tiny Sample

No high-confidence anomaly.

---

## Forecast Residual

Actual outside expected range detected.

---

## No Forecast Available

Fallback statistical baseline.

---

## Business Threshold

Correct official threshold.

---

## No Threshold

No invented business rule.

---

## Robust Z-Score

Correct for skewed data.

---

## Outlier Not Removed

Preserved.

---

## Data Error

Classified separately.

---

## Hypothesis

Not presented as fact.

---

## Multiple Methods Agree

Confidence handled correctly.

---

## Repeated Detection

No alert spam.

---

## Severity Escalation

New alert possible.

---

## Return to Normal

Anomaly resolved.

---

## No Anomaly

Correctly says no anomaly detected under current method.

---

## Workflow Integration

High anomaly can trigger downstream workflow.

---

## Notification Integration

One logical alert.

---

## Data Analyst Integration

Validated metrics used.

---

## Forecasting Integration

Expected range used correctly.

---

# Acceptance Criteria

Anomaly Detection Skill hoàn chỉnh khi có thể:

1. Understand anomaly request.
2. Resolve metric.
3. Resolve entity dimension.
4. Resolve time range.
5. Resolve granularity.
6. Validate dataset.
7. Validate metric semantics.
8. Sort temporal data.
9. Detect missing periods.
10. Detect duplicate rows.
11. Detect schema/unit changes.
12. Build baseline.
13. Support static baseline.
14. Support rolling baseline.
15. Support seasonal baseline.
16. Support peer baseline.
17. Support forecast-based baseline.
18. Support business thresholds.
19. Support Z-score where valid.
20. Support robust Z-score.
21. Support IQR/MAD.
22. Support rolling residual.
23. Support change-point architecture.
24. Support ML detectors where appropriate.
25. Select appropriate detector.
26. Support directional detection.
27. Calculate deviation.
28. Calculate anomaly score.
29. Separate score from confidence.
30. Assess confidence.
31. Use multiple evidence types.
32. Distinguish data error.
33. Distinguish valid extreme.
34. Detect point anomalies.
35. Detect contextual anomalies.
36. Detect collective anomalies.
37. Detect spikes.
38. Detect drops.
39. Detect level shifts.
40. Detect trend breaks.
41. Detect seasonal anomalies.
42. Detect variance changes.
43. Detect rate anomalies.
44. Support entity anomalies.
45. Support group anomalies.
46. Support multivariate anomaly architecture.
47. Handle small samples.
48. Handle cold start.
49. Generate explainable evidence.
50. Assess severity.
51. Assess business impact.
52. Assess false-positive risk.
53. Generate hypotheses.
54. Never claim unverified causality.
55. Support drill-down.
56. Support contribution analysis.
57. Track anomaly duration.
58. Track anomaly recurrence.
59. Support anomaly lifecycle.
60. Support false-positive feedback.
61. Support threshold tuning.
62. Support backtesting.
63. Avoid future leakage.
64. Monitor detector drift.
65. Protect baseline from contamination.
66. Version detector/baseline.
67. Integrate Data Analyst.
68. Integrate Forecasting.
69. Integrate Office Admin.
70. Integrate Task Manager.
71. Integrate Workflow Automation.
72. Integrate Notification.
73. Integrate Decision Support.
74. Integrate RAG context.
75. Integrate Calendar context.
76. Integrate Memory safely.
77. Integrate Safety for downstream actions.
78. Integrate Audit.
79. Never invent thresholds.
80. Never label every outlier as anomaly.
81. Never treat missing as zero automatically.
82. Never use LLM as statistical detection engine.
83. Provide machine-readable output.
84. Provide observability.

---

# Final Rule

Anomaly Detection Skill không chỉ phải làm:

```text
Data
→ Outlier
→ Alert
```

Nó phải vận hành:

```text
Detection Request
      ↓
Resolve Metric
      ↓
Resolve Entity / Time / Group
      ↓
Validate Data
      ↓
Check Missing / Duplicate / Schema
      ↓
Build Appropriate Baseline
      ↓
Model Normal Behavior
      ↓
Detect Candidate Deviations
      ↓
Classify Anomaly Type
      ↓
Measure Magnitude
      ↓
Compare Seasonal / Peer Context
      ↓
Check Data Error
      ↓
Check Known Events
      ↓
Assess Confidence
      ↓
Assess Severity
      ↓
Assess False Positive Risk
      ↓
Generate Evidence
      ↓
Generate Possible Causes
      ↓
Track State
      ↓
Decision Support / Workflow / Notification
```

Luôn tuân thủ:

```text
OUTLIER
≠
ANOMALY
```

```text
ANOMALY
≠
DATA ERROR
```

```text
STATISTICAL ANOMALY
≠
BUSINESS CRITICAL EVENT
```

```text
NO BASELINE
→ NO STRONG ANOMALY CLAIM
```

```text
MISSING DATA
≠
ZERO
```

```text
SEASONAL PATTERN
≠
ANOMALY
```

```text
KNOWN BUSINESS EVENT
→ CONSIDER BEFORE ALERT
```

```text
HIGH ANOMALY SCORE
≠
HIGH CONFIDENCE
```

```text
HIGH CONFIDENCE
≠
HIGH BUSINESS IMPACT
```

```text
HYPOTHESIS
≠
PROVEN CAUSE
```

```text
NEW ENTITY
→ LIMITED PERSONAL BASELINE
```

```text
FUTURE DATA
→ NEVER ENTER REAL-TIME BASELINE
```

```text
ANOMALOUS OBSERVATION
→ DO NOT BLINDLY NORMALIZE INTO BASELINE
```

```text
SAME OPEN ANOMALY
→ DO NOT SPAM REPEATED ALERTS
```

```text
ANOMALY DETECTED
≠
ACTION AUTHORIZED
```

```text
ANOMALY DETECTION
≠
BUSINESS ACTION EXECUTION
```

```text
LLM
≠
STATISTICAL DETECTOR
```

Mục tiêu cuối cùng:

**Anomaly Detection Skill phải giúp TamCam AI phát hiện những thay đổi thực sự đáng chú ý trong dữ liệu và vận hành: không chỉ biết số nào lớn hoặc nhỏ, mà hiểu baseline bình thường là gì, mùa vụ ra sao, peer nào phù hợp để so sánh, dữ liệu có lỗi hay không, mức lệch lớn đến đâu và ảnh hưởng kinh doanh thế nào. Khi phát hiện bất thường, Agent phải đưa ra evidence và confidence rõ ràng, sau đó mới chuyển anomaly sang Decision Support, Workflow hoặc Notification để quyết định có cần hành động hay không.**