---
name: forecasting
description: "Thực hiện dự báo chuỗi thời gian và các đại lượng tương lai cho TamCam AI dựa trên dữ liệu lịch sử có cấu trúc. Skill kiểm tra dữ liệu có đủ điều kiện dự báo hay không, xác định target, horizon, frequency, seasonality và exogenous variables; xây baseline trước, chọn model phù hợp, chia train/validation theo thời gian, đánh giá bằng metric thích hợp, tạo forecast kèm uncertainty interval, phát hiện leakage, structural break và drift, đồng thời trả confidence, assumptions và limitations rõ ràng. Forecasting Skill không được tạo dự báo giả khi lịch sử không đủ, không coi prediction là certainty và không dùng LLM để thực hiện phép tính hoặc huấn luyện model thay cho deterministic statistical/ML engine."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: predictive-analytics
  type: analytical-skill
---

# Forecasting Skill

## Purpose

Forecasting Skill là **Time-Series Forecasting & Future Estimation Engine** của TamCam AI.

Skill này xử lý các câu như:

```text id="fc001"
"Dự báo doanh thu 3 tháng tới."
```

```text id="fc002"
"Tuần sau dự kiến có bao nhiêu ticket?"
```

```text id="fc003"
"Dự đoán GMV tháng sau."
```

```text id="fc004"
"Dựa vào dữ liệu lịch sử, tồn kho này có đủ cho 4 tuần tới không?"
```

```text id="fc005"
"Dự báo workload tháng sau để tôi lên lịch nhân sự."
```

Nó KHÔNG vận hành kiểu:

```text id="fc006"
Historical Data
→ LLM nhìn bảng
→ đoán số tiếp theo
```

Mà phải:

```text id="fc007"
Forecast Request
      ↓
Understand Forecast Objective
      ↓
Identify Target
      ↓
Identify Time Index
      ↓
Determine Forecast Horizon
      ↓
Determine Frequency
      ↓
Validate Historical Data
      ↓
Detect Missing Periods
      ↓
Detect Outliers / Structural Breaks
      ↓
Check Leakage
      ↓
Build Baseline
      ↓
Select Candidate Models
      ↓
Time-Based Validation
      ↓
Compare Models
      ↓
Generate Forecast
      ↓
Generate Uncertainty
      ↓
Validate Forecast
      ↓
Interpret
      ↓
Return Forecast + Confidence + Assumptions
```

Mục tiêu:

**Tạo dự báo có căn cứ, có benchmark, có uncertainty và biết từ chối dự báo khi dữ liệu không đủ đáng tin cậy.**

---

# Position in Agent Architecture

Recommended:

```text id="fc008"
USER
 ↓
Intent Understanding
 ↓
Context Builder
 ↓
Entity Resolution
 ↓
Data Analyst
 ↓
Forecasting Skill
 ↓
Forecast Engine
 ↓
Result Validator
 ↓
Response Composer
```

Nếu forecast dẫn đến hành động:

```text id="fc009"
Forecast
 ↓
Decision Support / Planner
 ↓
Task / Calendar / Workflow
 ↓
Safety / Confirmation
```

Forecasting Skill không trực tiếp mutation business resources.

---

# Core Principle

```text id="fc010"
NO SUFFICIENT HISTORY
→ NO FAKE FORECAST
```

---

# Second Core Principle

```text id="fc011"
BASELINE FIRST
```

Không dùng model phức tạp trước khi so với baseline đơn giản.

---

# Third Core Principle

```text id="fc012"
TIME SERIES
→ TIME-ORDERED VALIDATION
```

Không random shuffle như classification thông thường.

---

# Fourth Core Principle

```text id="fc013"
FORECAST
≠
CERTAINTY
```

Dự báo phải thể hiện uncertainty khi khả thi.

---

# Fifth Core Principle

```text id="fc014"
GOOD TRAINING FIT
≠
GOOD FUTURE FORECAST
```

Model khớp dữ liệu quá khứ tốt chưa chắc dự báo tương lai tốt.

---

# Sixth Core Principle

```text id="fc015"
LLM
≠
FORECAST ENGINE
```

LLM dùng để:

```text id="fc016"
understand objective
interpret result
explain assumptions
```

Không dùng để:

```text id="fc017"
train model
calculate forecast
calculate metrics
```

---

# Seventh Core Principle

```text id="fc018"
PREDICTION INTERVAL
≠
GUARANTEED RANGE
```

Interval chỉ thể hiện uncertainty theo model/assumptions.

---

# When to Use This Skill

Use Forecasting Skill khi user muốn:

- forecast theo ngày/tuần/tháng/quý
- dự báo doanh thu
- dự báo GMV
- dự báo order
- dự báo ticket volume
- dự báo inventory demand
- dự báo workload
- dự báo logistics volume
- dự báo sales
- dự báo KPI
- dự báo customer demand
- dự báo traffic
- dự báo staffing need
- scenario forecast
- compare forecast models
- evaluate historical forecast accuracy
- detect forecast drift

---

# DO NOT Use This Skill As Primary Skill When

## User chỉ hỏi lịch sử

```text id="fc019"
"Doanh thu tháng trước bao nhiêu?"
```

→ Data Analyst.

---

## User chỉ hỏi trend

```text id="fc020"
"Doanh thu đang tăng hay giảm?"
```

→ Data Analyst.

---

## User muốn causal explanation

```text id="fc021"
"Tại sao doanh thu giảm?"
```

→ Data Analyst / causal investigation.

Forecasting có thể hỗ trợ, nhưng không phải primary.

---

## User muốn phân loại

```text id="fc022"
"Khách này có churn không?"
```

→ Prediction/Classification skill khác nếu tách riêng.

---

# Forecast Types

```text id="fc023"
UNIVARIATE
MULTIVARIATE
HIERARCHICAL
GROUPED
PROBABILISTIC
SCENARIO
```

---

# UNIVARIATE

Target phụ thuộc chủ yếu vào chính lịch sử của target.

Example:

```text id="fc024"
daily orders
```

---

# MULTIVARIATE

Có exogenous variables.

Example:

```text id="fc025"
sales
+
promotion
+
holiday
+
price
```

---

# HIERARCHICAL

Example:

```text id="fc026"
Total Sales
 ├ Region A
 ├ Region B
 └ Region C
```

Need reconciliation if implemented.

---

# SCENARIO

Example:

```text id="fc027"
Base case
Optimistic
Pessimistic
```

Scenario phải dựa trên assumptions rõ ràng.

---

# Forecast Lifecycle

```text id="fc028"
REQUESTED
      ↓
DATA_VALIDATED
      ↓
BASELINE_BUILT
      ↓
MODELS_EVALUATED
      ↓
FORECAST_GENERATED
      ↓
VALIDATED
      ↓
PUBLISHED
```

Alternative:

```text id="fc029"
INSUFFICIENT_DATA
MODEL_FAILED
LOW_CONFIDENCE
OUTDATED
DRIFTED
```

---

# Forecast Request Model

```ts id="fc030"
interface ForecastRequest {
  datasetId: string;

  targetColumn: string;

  timeColumn: string;

  horizon: number;

  frequency?: ForecastFrequency;

  groupBy?: string[];

  exogenousColumns?: string[];

  confidenceLevel?: number;

  scenario?: ForecastScenario;

  options?: ForecastOptions;
}
```

---

# Forecast Frequency

```text id="fc031"
HOURLY
DAILY
WEEKLY
MONTHLY
QUARTERLY
YEARLY
CUSTOM
```

---

# Phase 1: Understand Forecast Objective

Extract:

```text id="fc032"
what to forecast?
how far?
what frequency?
for which segment?
why is forecast needed?
```

Example:

```text id="fc033"
"Dự báo doanh thu 3 tháng tới."
```

Resolve:

```json id="fc034"
{
  "target": "revenue",
  "horizon": 3,
  "frequency": "MONTHLY"
}
```

---

# GATE

Không forecast nếu không biết target.

Return:

```text id="fc035"
FORECAST_TARGET_UNCLEAR
```

---

# Phase 2: Resolve Forecast Horizon

Horizon có thể:

```text id="fc036"
7 days
4 weeks
3 months
12 periods
```

Normalize deterministic.

---

# Important Rule

```text id="fc037"
LONGER HORIZON
→ GENERALLY HIGHER UNCERTAINTY
```

---

# Phase 3: Resolve Time Index

Dataset phải có time ordering.

Need:

```text id="fc038"
date
datetime
period
```

---

# GATE

No usable time column:

```text id="fc039"
TIME_INDEX_NOT_FOUND
```

No normal time-series forecast.

---

# Phase 4: Determine Frequency

Infer or accept explicit:

```text id="fc040"
daily
weekly
monthly
```

Check consistency.

---

# Frequency Detection

Could use:

```text id="fc041"
difference between sorted timestamps
```

deterministically.

---

# GATE

Irregular time series:

flag:

```text id="fc042"
IRREGULAR_FREQUENCY
```

May require aggregation/resampling.

---

# Phase 5: Sort Chronologically

Always:

```text id="fc043"
sort by time ascending
```

Never assume input row order is chronological.

---

# Phase 6: Detect Duplicate Timestamps

Example:

```text id="fc044"
2026-01-01 appears 4 times
```

Need understand:

```text id="fc045"
multiple entities?
duplicate records?
aggregation required?
```

---

# GATE

Do not arbitrarily sum duplicate rows without semantic reason.

---

# Phase 7: Detect Missing Periods

For daily data:

```text id="fc046"
Jan 1
Jan 2
Jan 4
```

Jan 3 missing.

Need distinguish:

```text id="fc047"
zero activity
missing observation
business closed
data loss
```

Do not default missing period to zero.

---

# Phase 8: Validate Target Type

Forecast target generally numeric.

Examples:

```text id="fc048"
revenue
orders
ticket_count
volume
```

---

# GATE

Identifier columns:

```text id="fc049"
order_id
seller_id
```

must not be forecast target as raw identifiers.

---

# Phase 9: Unit Validation

Need know:

```text id="fc050"
VND
USD
orders
kg
containers
hours
```

Forecast without units can be misleading.

---

# Phase 10: Historical Length Check

Forecast readiness depends on:

```text id="fc051"
frequency
horizon
seasonality
model complexity
```

Do not use one universal minimum.

---

# Example

12 monthly observations may be weak for:

```text id="fc052"
12-month seasonal forecasting
```

especially if annual seasonality is expected.

---

# Historical Coverage

Track:

```text id="fc053"
nObservations
historyStart
historyEnd
coverageDuration
```

---

# Phase 11: Forecast Readiness Assessment

```ts id="fc054"
interface ForecastReadiness {
  ready: boolean;

  targetValid: boolean;

  timeIndexValid: boolean;

  frequencyResolved: boolean;

  sufficientHistory: boolean;

  missingPeriodsAcceptable: boolean;

  dataQualityAcceptable: boolean;

  structuralBreakRisk: boolean;

  leakageRisk: boolean;

  warnings: string[];
}
```

---

# Readiness Levels

```text id="fc055"
READY
READY_WITH_WARNINGS
WEAK
NOT_READY
```

---

# GATE

```text id="fc056"
NOT_READY
→ NO MODEL FORECAST
```

Can return:

```text id="fc057"
what data is missing
```

---

# Phase 12: Detect Outliers

Outliers may be:

```text id="fc058"
data error
valid extreme
promotion spike
holiday spike
system outage
```

Do not remove automatically.

---

# Important Principle

```text id="fc059"
OUTLIER
≠
BAD DATA
```

---

# Phase 13: Detect Structural Breaks

Examples:

```text id="fc060"
new pricing policy
COVID-like event
business expansion
tracking methodology change
platform migration
```

A structural break means old history may not represent future regime.

---

# Structural Break Result

```text id="fc061"
NONE
POSSIBLE
LIKELY
CONFIRMED
```

---

# Phase 14: Detect Trend

Possible:

```text id="fc062"
UPWARD
DOWNWARD
FLAT
NONLINEAR
UNKNOWN
```

Trend detection should use deterministic/statistical methods.

---

# Phase 15: Detect Seasonality

Possible cycles:

```text id="fc063"
day of week
week
month
quarter
year
```

Need enough repeated cycles.

---

# Important Rule

Do not claim:

```text id="fc064"
annual seasonality
```

from less than one year of data.

---

# Phase 16: Detect Calendar Effects

Potential:

```text id="fc065"
weekends
holidays
month-end
payday
shopping campaigns
```

Only use if data/context supports.

---

# Phase 17: Exogenous Variables

Examples:

```text id="fc066"
promotion
price
ad spend
holiday
weather
working days
inventory
```

Need future values for future forecast.

---

# Critical Rule

```text id="fc067"
EXOGENOUS FEATURE
WITHOUT FUTURE VALUE
→ CANNOT DIRECTLY USE FOR FUTURE PREDICTION
```

unless separately forecast/scenario-provided.

---

# Phase 18: Leakage Detection

Forecast leakage can occur from:

```text id="fc068"
future data
post-outcome fields
future aggregates
target-derived features
random train/test split
```

---

# Examples

Bad feature:

```text id="fc069"
monthly_total_sales
```

used to predict daily sales inside same month if total includes future days.

---

# GATE

Critical leakage:

```text id="fc070"
MODEL INVALID
```

---

# Phase 19: Feature Engineering

Deterministic features may include:

```text id="fc071"
lag_1
lag_7
lag_30

rolling_mean
rolling_std

day_of_week
month
quarter

trend index
holiday flag
```

Must avoid leakage.

---

# Lag Safety

For prediction at time `t`:

only data available before `t` may be used.

---

# Phase 20: Split Train / Validation

Never random shuffle time-series data.

Use:

```text id="fc072"
Past
→ Train

Later
→ Validation
```

---

# Example

```text id="fc073"
Jan–Oct → train
Nov–Dec → validation
```

---

# Phase 21: Rolling Validation

Strongly recommended when enough data.

```text id="fc074"
Train → Validate
Expand → Validate
Expand → Validate
```

Also called:

```text id="fc075"
walk-forward validation
rolling-origin evaluation
```

---

# Phase 22: Match Validation Horizon

Validation should reflect production horizon.

If forecasting:

```text id="fc076"
4 weeks ahead
```

evaluate model on similar multi-step horizon.

---

# Phase 23: Baseline Models

Must build at least one reasonable baseline.

Possible:

```text id="fc077"
NAIVE_LAST_VALUE
SEASONAL_NAIVE
MOVING_AVERAGE
DRIFT
```

depending series.

---

# Baseline Principle

Model worth using only if it improves meaningfully or offers justified advantages over baseline.

---

# Phase 24: Candidate Models

Possible models depend on data and installed stack.

Examples:

```text id="fc078"
Exponential Smoothing
Holt
Holt-Winters
ARIMA / SARIMA
Regression with lag features
Tree-based regression
Gradient boosting
Other validated forecasting models
```

Do not claim a model exists if runtime does not support it.

---

# Important Rule

```text id="fc079"
MODEL COMPLEXITY
≠
MODEL QUALITY
```

---

# Phase 25: Model Selection

Compare candidate models using validation.

Selection may consider:

```text id="fc080"
forecast error
stability
bias
interpretability
runtime
data requirements
```

---

# Phase 26: Metrics

Possible:

```text id="fc081"
MAE
RMSE
MAPE
sMAPE
WAPE
MASE
Bias
```

Choose metric based on data.

---

# MAPE Warning

MAPE problematic when actual values near zero.

Do not blindly use it.

---

# Phase 27: Forecast Bias

Measure whether model systematically:

```text id="fc082"
over-forecasts
under-forecasts
```

Bias matters operationally.

---

# Phase 28: Model Comparison

Output example:

```json id="fc083"
{
  "models": [
    {
      "name": "Seasonal Naive",
      "MAE": 12.4
    },
    {
      "name": "Holt-Winters",
      "MAE": 9.1
    }
  ]
}
```

---

# GATE

If advanced model does not outperform baseline adequately:

prefer baseline or report no meaningful improvement.

---

# Phase 29: Refit Selected Model

After model selection:

may refit on:

```text id="fc084"
all valid historical data
```

before forecasting future.

Only after validation completed.

---

# Phase 30: Generate Point Forecast

Output:

```text id="fc085"
time
forecast
```

Example:

```json id="fc086"
[
  {
    "period": "2026-09",
    "forecast": 12500
  }
]
```

---

# Phase 31: Generate Prediction Intervals

When model supports:

```text id="fc087"
lower
point
upper
```

Example:

```json id="fc088"
{
  "forecast": 12500,
  "lower": 10800,
  "upper": 14300
}
```

---

# Important Rule

Intervals should become wider with horizon when model uncertainty grows.

---

# Phase 32: Confidence Level

Possible:

```text id="fc089"
80%
95%
```

Use proper model/statistical meaning.

Do not invent confidence level merely for presentation.

---

# Phase 33: Forecast Confidence

Separate:

```text id="fc090"
prediction interval
```

from qualitative:

```text id="fc091"
forecast confidence
```

Forecast confidence may consider:

```text id="fc092"
history quality
validation performance
stability
structural break
horizon
model agreement
```

---

# Forecast Confidence Levels

```text id="fc093"
HIGH
MEDIUM
LOW
VERY_LOW
```

---

# Phase 34: Forecast Validation

Check future outputs for impossible values.

Example:

```text id="fc094"
orders = -23
```

If target cannot be negative:

need constrain or flag.

Do not silently accept impossible forecast.

---

# Phase 35: Business Constraints

Possible:

```text id="fc095"
non-negative
integer counts
capacity limit
inventory limit
```

Should come from domain context.

Do not invent.

---

# Phase 36: Integer Count Forecast

For counts:

point forecast may be decimal internally.

Display rounding policy should be explicit.

Do not manipulate model metrics with display rounding.

---

# Phase 37: Scenario Forecast

User may ask:

```text id="fc096"
"Nếu tăng ngân sách quảng cáo 20% thì sao?"
```

Need scenario assumptions.

---

# Scenario Model

```ts id="fc097"
interface ForecastScenario {
  name: string;

  assumptions: ForecastAssumption[];

  exogenousValues?: Record<string, unknown>;
}
```

---

# Important Principle

```text id="fc098"
SCENARIO
≠
FACTUAL FUTURE
```

---

# Phase 38: Base / Optimistic / Pessimistic

Can be generated only with defined assumptions.

Bad:

```text id="fc099"
Optimistic = forecast +20%
```

without justification.

---

# Phase 39: Scenario Assumptions

Example:

```text id="fc100"
Base:
promotion unchanged

Optimistic:
campaign conversion +10%

Pessimistic:
traffic -15%
```

Must state source/user-provided/inferred.

---

# Phase 40: Forecast Aggregation

If forecasting per group:

```text id="fc101"
seller
region
category
```

may need reconciliation with total.

---

# Example

```text id="fc102"
Region A + Region B
should approximately reconcile to Total
```

if hierarchy requires.

---

# Phase 41: Hierarchical Forecasting

Optional advanced capability:

```text id="fc103"
bottom-up
top-down
middle-out
reconciliation
```

Only if implementation supports.

---

# Phase 42: Cold Start

New seller/product with little history.

Forecast may need:

```text id="fc104"
group-level analogs
category patterns
```

but must label:

```text id="fc105"
LOW CONFIDENCE
```

No fake precision.

---

# Phase 43: Sparse Series

Series with many zeros requires appropriate treatment.

Do not blindly use models designed for smooth continuous data.

---

# Phase 44: Intermittent Demand

For inventory/spare parts:

```text id="fc106"
many zero periods
occasional demand spikes
```

may require specialized forecasting if supported.

Flag when relevant.

---

# Phase 45: Missing Future Covariates

If model requires:

```text id="fc107"
future promotion plan
```

but unknown:

options:

```text id="fc108"
use baseline scenario
ask for scenario
drop feature and retrain
```

Do not use future actual values.

---

# Phase 46: Forecast vs Prediction

Distinguish:

```text id="fc109"
Forecast
= future over time
```

```text id="fc110"
Prediction
= estimate outcome for arbitrary observation
```

Forecasting Skill is primarily time-oriented.

---

# Phase 47: Forecast vs Trend Extrapolation

Trend extrapolation is only one forecasting approach.

Do not call all forecasts:

```text id="fc111"
linear trend
```

---

# Phase 48: Forecast vs Target

Business target:

```text id="fc112"
Goal = 1B revenue
```

Forecast:

```text id="fc113"
Expected = 780M
```

These are different.

---

# Phase 49: Forecast Gap

Could derive:

```text id="fc114"
Gap = Target - Forecast
```

deterministically.

Useful for planning.

---

# Phase 50: Capacity Forecast

Example:

```text id="fc115"
ticket volume forecast
→ staffing need
```

Forecasting predicts demand.

Decision Support/Planner translates to staffing plan.

---

# Phase 51: Inventory Forecast

Forecast demand.

Then downstream inventory logic may calculate:

```text id="fc116"
stock coverage
reorder requirement
```

Do not mix inventory policy into forecast without context.

---

# Phase 52: Forecast Result Model

```ts id="fc117"
interface ForecastResult {
  target: string;

  frequency: ForecastFrequency;

  horizon: number;

  model: ForecastModelSummary;

  baseline: ForecastModelSummary;

  validation: ForecastValidation;

  forecasts: ForecastPoint[];

  confidence: ForecastConfidence;

  assumptions: ForecastAssumption[];

  warnings: string[];

  limitations: string[];

  generatedAt: DateTime;
}
```

---

# Forecast Point

```ts id="fc118"
interface ForecastPoint {
  timestamp: DateTime | string;

  forecast: number;

  lower?: number;

  upper?: number;
}
```

---

# Model Summary

```ts id="fc119"
interface ForecastModelSummary {
  name: string;

  parameters?: Record<string, unknown>;

  metrics?: Record<string, number>;

  trainingStart?: DateTime;

  trainingEnd?: DateTime;
}
```

---

# Phase 53: Data Lineage

Forecast should retain:

```text id="fc120"
dataset version
target
time column
filters
transformations
model version
training range
```

---

# Example

```json id="fc121"
{
  "datasetId": "sales_123",
  "datasetVersion": 4,
  "target": "revenue",
  "timeColumn": "date",
  "trainingEnd": "2026-08-01"
}
```

---

# Phase 54: Reproducibility

Store/configure:

```text id="fc122"
random seed where relevant
model config
feature config
data version
```

if reproducibility required.

---

# Phase 55: Forecast Versioning

New data:

```text id="fc123"
forecast_v1
→ forecast_v2
```

Do not overwrite historical forecast if accuracy monitoring is needed.

---

# Phase 56: Forecast Monitoring

After actual future values arrive:

compare:

```text id="fc124"
forecast
vs
actual
```

---

# Monitoring Metrics

```text id="fc125"
error
bias
interval coverage
drift
```

---

# Phase 57: Forecast Accuracy Tracking

Example:

```text id="fc126"
Forecast generated Aug 1:
September revenue = 1.2B

Actual September:
1.05B
```

Record error for model monitoring.

---

# Phase 58: Drift Detection

Drift may include:

```text id="fc127"
target distribution drift
feature drift
forecast error drift
structural change
```

---

# Phase 59: Model Degradation

If recent performance worsens:

```text id="fc128"
MODEL_DEGRADED
```

Possible actions:

```text id="fc129"
retrain
re-evaluate
fallback baseline
```

---

# Phase 60: Retraining Policy

Possible:

```text id="fc130"
ON_NEW_DATA
SCHEDULED
PERFORMANCE_TRIGGERED
MANUAL
```

Forecasting Skill may recommend retrain.

Workflow Automation can execute schedule.

---

# Phase 61: Avoid Automatic Retrain Loops

Retrain should not recursively trigger itself indefinitely.

Workflow safety applies.

---

# Phase 62: Model Registry Integration

If architecture supports:

store:

```text id="fc131"
modelId
version
status
metrics
```

Possible statuses:

```text id="fc132"
CANDIDATE
ACTIVE
DEGRADED
RETIRED
```

---

# Phase 63: Champion / Challenger

Optional advanced pattern:

```text id="fc133"
Champion
vs
Challenger
```

New model only promoted if validation proves improvement and policy allows.

---

# Phase 64: Explain Forecast

User-facing explanation should answer:

```text id="fc134"
What is forecast?
How uncertain?
Why should I trust it?
What assumptions matter?
```

---

# Good Example

```text id="fc135"
Dựa trên 18 tháng dữ liệu, mô hình dự báo doanh thu tháng tới khoảng 1,25 tỷ đồng.

Khoảng dự báo 95%: 1,08–1,43 tỷ.

Mô hình tốt hơn seasonal-naive khoảng 14% MAE trên rolling validation.

Độ tin cậy: trung bình, vì dữ liệu gần đây có biến động mạnh sau tháng 6.
```

---

# Bad Example

```text id="fc136"
Doanh thu tháng tới chắc chắn là 1,25 tỷ.
```

---

# Phase 65: Forecast Tables

Recommended:

| Period | Forecast | Lower | Upper |
|---|---:|---:|---:|

Keep units clear.

---

# Phase 66: Forecast Visualization

Recommended:

```text id="fc137"
historical line
forecast line
uncertainty band
```

if visualization system supports.

Charts must use computed values.

---

# Phase 67: Historical vs Future Separation

Chart must clearly distinguish:

```text id="fc138"
ACTUAL
FORECAST
```

Do not draw them as indistinguishable truth.

---

# Phase 68: Backtesting Visualization

Can show:

```text id="fc139"
validation actual
vs
validation prediction
```

for model trust.

---

# Phase 69: Negative Forecast

If impossible negative due to model:

options:

```text id="fc140"
appropriate transformation
constrained model
clip only if business/statistical policy supports
```

Do not silently clip and hide.

---

# Phase 70: Transformations

Potential:

```text id="fc141"
log
Box-Cox
differencing
scaling
```

Must be inverted correctly before user-facing forecast.

---

# Phase 71: Aggregation Frequency Changes

User has daily data but asks monthly forecast.

Possible:

```text id="fc142"
aggregate daily → monthly
```

if metric aggregation semantics allow.

Revenue:

```text id="fc143"
SUM
```

Rate:

may not simply SUM.

Data semantics first.

---

# Phase 72: Granularity Mismatch

Do not forecast hourly if only monthly history exists.

Return:

```text id="fc144"
FORECAST_GRANULARITY_UNSUPPORTED
```

---

# Phase 73: Horizon vs History Ratio

Extremely long forecast horizon relative to history should lower confidence.

Example:

```text id="fc145"
3 months history
→ 3 years forecast
```

not credible without stronger external structure.

---

# Phase 74: Data Quality Integration

Use Data Analyst profiling:

```text id="fc146"
missing
duplicates
types
outliers
time gaps
```

Forecasting should not duplicate all data-analysis logic.

---

# Phase 75: Data Analyst Integration

Recommended:

```text id="fc147"
Data Analyst
      ↓
Dataset validated
      ↓
Forecasting Skill
```

---

# Phase 76: Context Builder Integration

Context provides:

```text id="fc148"
dataset
business target
time window
units
filters
user request
```

---

# Phase 77: RAG / Document Integration

If forecast needs:

```text id="fc149"
business assumptions
campaign plan
capacity limits
```

and stored in docs:

RAG may retrieve them.

But no document evidence → no invented assumption.

---

# Phase 78: Memory Integration

Memory can provide stable preferences:

```text id="fc150"
preferred report style
default confidence interval display
```

not forecast facts.

---

# Phase 79: Decision Support Integration

Forecast output can feed:

```text id="fc151"
Decision Support
```

Example:

```text id="fc152"
Forecast demand > capacity
→ recommend action
```

Forecasting itself should not decide operational policy unless requested.

---

# Phase 80: Planner Integration

Example:

```text id="fc153"
Forecast workload next week = high
```

Planner may adjust schedule.

---

# Phase 81: Workflow Automation Integration

Examples:

```text id="fc154"
Every Monday
→ update 4-week demand forecast
```

or:

```text id="fc155"
If forecast error exceeds threshold
→ trigger model review
```

---

# Phase 82: Notification Integration

Example:

```text id="fc156"
Forecast predicts inventory shortage in 7 days
```

Could trigger Notification through workflow/policy.

Do not send automatically merely because forecast exists.

---

# Phase 83: Safety

Forecasting itself is generally read/compute.

No confirmation.

But if forecast leads to:

```text id="fc157"
purchase
cancel
send
schedule
bulk change
```

downstream actions need Safety.

---

# Phase 84: Audit

Audit model changes and high-impact forecast-generated decisions where useful.

Do not audit every numeric operation.

---

# Phase 85: Forecast Engine Interface

```ts id="fc158"
interface ForecastEngine {
  evaluateReadiness(
    input: ForecastDataset
  ): Promise<ForecastReadiness>;

  trainBaseline(
    input: ForecastTrainingInput
  ): Promise<ForecastModel>;

  trainCandidates(
    input: ForecastTrainingInput
  ): Promise<ForecastModel[]>;

  validate(
    models: ForecastModel[],
    validationConfig: ValidationConfig
  ): Promise<ForecastEvaluation[]>;

  forecast(
    model: ForecastModel,
    input: ForecastPredictionInput
  ): Promise<ForecastPoint[]>;
}
```

---

# Phase 86: Model Selection Interface

```ts id="fc159"
interface ForecastModelSelector {
  select(
    evaluations: ForecastEvaluation[],
    baseline: ForecastEvaluation
  ): ForecastSelectionResult;
}
```

---

# Phase 87: Input Schema

```json id="fc160"
{
  "userId": "",

  "dataset": {
    "datasetId": "",
    "sheet": null,
    "filters": {}
  },

  "forecast": {
    "target": "",
    "timeColumn": "",
    "horizon": 0,
    "frequency": null,
    "groupBy": [],
    "exogenousColumns": [],
    "confidenceLevel": 0.95
  },

  "options": {
    "compareBaseline": true,
    "rollingValidation": true,
    "includeIntervals": true,
    "includeScenarios": false
  }
}
```

---

# Phase 88: Output Schema

```json id="fc161"
{
  "skill": "forecasting",

  "status": "",

  "readiness": {},

  "target": "",

  "frequency": "",

  "horizon": 0,

  "baseline": {},

  "selectedModel": {},

  "validation": {},

  "forecast": [],

  "confidence": "",

  "assumptions": [],

  "warnings": [],

  "limitations": [],

  "lineage": {}
}
```

---

# Forecast Status

```text id="fc162"
READY
FORECASTED
LOW_CONFIDENCE
INSUFFICIENT_DATA
INVALID_DATA
MODEL_FAILED
```

---

# Error Types

```text id="fc163"
FORECAST_TARGET_UNCLEAR

DATASET_NOT_FOUND
DATASET_EMPTY

TIME_INDEX_NOT_FOUND
INVALID_TIME_INDEX

TARGET_NOT_NUMERIC

FREQUENCY_UNRESOLVED
IRREGULAR_FREQUENCY

DUPLICATE_TIMESTAMPS

MISSING_PERIODS

INSUFFICIENT_HISTORY

INSUFFICIENT_SEASONAL_CYCLES

FORECAST_GRANULARITY_UNSUPPORTED

EXOGENOUS_VALUE_MISSING

DATA_LEAKAGE_DETECTED

STRUCTURAL_BREAK_DETECTED

BASELINE_FAILED

MODEL_TRAINING_FAILED
MODEL_VALIDATION_FAILED

NO_MODEL_BEATS_BASELINE

FORECAST_GENERATION_FAILED

INVALID_FORECAST_OUTPUT

UNCERTAINTY_ESTIMATION_FAILED

SCENARIO_INVALID

MODEL_DEGRADED

PARTIAL_SUCCESS
```

---

# Recovery

## Target unclear

Do not infer random numeric column.

Return:

```text id="fc164"
FORECAST_TARGET_UNCLEAR
```

---

# Time index missing

Do not treat row number as time automatically.

---

# Frequency irregular

Possible:

```text id="fc165"
aggregate
resample
```

only with valid semantics.

---

# Missing periods

Investigate before filling.

Do not default missing to zero.

---

# Insufficient history

Return:

```text id="fc166"
INSUFFICIENT_HISTORY
```

Can provide:

```text id="fc167"
minimum additional data suggestion
```

without fake forecast.

---

# Insufficient seasonal cycles

Use simpler model/baseline if valid.

Do not force seasonal model.

---

# Structural break

Possible:

```text id="fc168"
train on recent regime
scenario analysis
lower confidence
```

but explain.

---

# Leakage detected

Remove leaking features and retrain.

Do not publish invalid model.

---

# No Model Beats Baseline

Use baseline if it is valid.

Do not force complex model.

---

# Model Training Failure

Fallback to validated baseline.

---

# Interval Failure

Can provide point forecast only if valid, with limitation.

Do not invent interval.

---

# Exogenous Future Missing

Use defined scenario/baseline or retrain without feature.

---

# Invalid Forecast Values

Flag before publishing.

---

# Anti-Patterns

## 1. LLM Guesses Future Values

Không.

---

## 2. No Baseline

Không.

---

## 3. Random Train/Test Split

Không.

---

## 4. Shuffle Time Series

Không.

---

## 5. Train on Future Data

Không.

---

## 6. Leakage

Không.

---

## 7. MAPE Always

Không.

---

## 8. Seasonal Model With No Seasons Observed

Không.

---

## 9. Forecast 3 Years From 3 Months Data

Không without severe warning / usually reject.

---

## 10. Missing Period = Zero

Không.

---

## 11. Outlier = Error

Không.

---

## 12. Remove Spikes Automatically

Không.

---

## 13. Forecast = Target

Không.

---

## 14. Point Forecast = Certainty

Không.

---

## 15. Prediction Interval = Guarantee

Không.

---

## 16. Complex Model Automatically Better

Không.

---

## 17. Training Accuracy = Forecast Quality

Không.

---

## 18. No Temporal Validation

Không.

---

## 19. Use Future Covariates Without Future Values

Không.

---

## 20. Model Beats Baseline Only on Training

Không đủ.

---

## 21. Ignore Forecast Bias

Không.

---

## 22. Ignore Units

Không.

---

## 23. Ignore Timezone

Không for intraday data.

---

## 24. Ignore Structural Break

Không.

---

## 25. Scenario Without Assumptions

Không.

---

## 26. Optimistic = +20% Arbitrarily

Không.

---

## 27. Negative Demand Hidden

Không.

---

## 28. Overwrite Historical Forecast

Không if monitoring needed.

---

## 29. Forecast Uses Raw ID as Feature

Không.

---

## 30. Future Data in Rolling Feature

Không.

---

## 31. Forecast Every Segment Regardless of Data

Không.

---

## 32. Silent Feature Dropping

Không.

Track transformations.

---

## 33. Forecasting Executes Business Action

Không.

---

# Deterministic Responsibilities

Code/statistical engine phải xử lý:

```text id="fc169"
sorting
date parsing
frequency detection
aggregation
lag creation
rolling features
missing periods
train/validation split
metrics
model training
forecast generation
interval computation
bias
model comparison
```

---

# LLM Responsibilities

LLM phù hợp cho:

```text id="fc170"
understanding target
understanding business objective
suggesting candidate feature meaning
interpreting forecast
explaining uncertainty
summarizing assumptions
```

Không dùng LLM cho:

```text id="fc171"
forecast arithmetic
model training
validation metrics
future number generation
```

---

# Performance

## Column Pruning

Use only:

```text id="fc172"
time
target
required groups
required covariates
```

---

# Aggregate Early

If user asks monthly forecast:

avoid processing unnecessary row-level columns after valid aggregation.

---

# Cache Feature Engineering

For repeated forecasts on same dataset version.

---

# Cache Models Carefully

Key by:

```text id="fc173"
datasetVersion
target
frequency
featureConfig
modelConfig
```

---

# Parallel Candidate Training

Candidate models can train in parallel where resources allow.

---

# Bound Model Search

Do not perform uncontrolled hyperparameter search.

---

# Time / Memory Limits

Training must use bounded resources.

---

# Large Group Forecast

If forecasting thousands of sellers:

use scalable grouped/batch approach.

Do not spawn uncontrolled model per series without capacity policy.

---

# Observability

Log:

```text id="fc174"
requestId
userId

datasetId
datasetVersion

target
frequency
horizon

observationCount
historyStart
historyEnd

missingPeriodCount
outlierCount

baselineModel
candidateModelCount
selectedModel

validationMethod
validationMetrics

forecastConfidence

trainingLatency
forecastLatency

warningCount
errorCode
```

Do not log sensitive raw dataset rows unnecessarily.

---

# Audit

Audit when forecast is used for significant automated decisions.

Store:

```text id="fc175"
forecastId
datasetVersion
modelVersion
generatedAt
```

not every raw training row.

---

# Testing

Phải test ít nhất:

## Simple Monthly Revenue

Adequate history.

Produces forecast.

---

## Daily Orders

Correct frequency.

---

## Missing Time Column

Reject.

---

## Non-Numeric Target

Reject.

---

## Unsorted Data

Sort correctly.

---

## Duplicate Dates

Handled/flagged.

---

## Missing Periods

Not silently zero-filled.

---

## Insufficient History

No fake forecast.

---

## Insufficient Seasonality

No fake seasonal model.

---

## Simple Trend

Baseline comparison.

---

## Weekly Seasonality

Correct validation.

---

## Annual Seasonality

Requires enough cycles.

---

## Outlier

Not automatically removed.

---

## Structural Break

Warning/confidence downgrade.

---

## Data Leakage

Detected.

---

## Random Split Attempt

Rejected/replaced with temporal split.

---

## Seasonal Naive Baseline

Correct.

---

## Advanced Model Worse Than Baseline

Baseline retained.

---

## MAPE With Zeros

Alternative metric used/warning.

---

## Rolling Validation

Correct sequence.

---

## Four-Step Horizon

Validation horizon matched.

---

## Negative Forecast

Constraint handling/warning.

---

## Count Forecast

Correct semantics.

---

## Prediction Interval

Lower < point < upper when applicable.

---

## No Interval Support

No fake interval.

---

## Future Covariate Missing

No leakage/fake value.

---

## Scenario Forecast

Assumptions explicit.

---

## Optimistic/Pessimistic

No arbitrary percentage.

---

## Multiple Groups

Correct group separation.

---

## Sparse Series

Warning/appropriate model.

---

## Cold Start

Low confidence / no fake precision.

---

## Forecast vs Target

Correct distinction.

---

## Forecast Gap

Calculated correctly.

---

## Model Monitoring

Forecast vs actual stored.

---

## Bias Detection

Correct.

---

## Drift

Detected.

---

## Retraining

Version updated.

---

## Old Forecast

Historical forecast preserved.

---

## Planner Integration

Forecast passed downstream without mutation.

---

## Workflow Integration

Scheduled forecast works.

---

## Data Analyst Integration

Receives cleaned structured data.

---

# Acceptance Criteria

Forecasting Skill hoàn chỉnh khi có thể:

1. Understand forecast request.
2. Resolve target.
3. Resolve horizon.
4. Resolve time index.
5. Resolve frequency.
6. Sort chronologically.
7. Detect duplicate timestamps.
8. Detect missing periods.
9. Validate target type.
10. Validate units.
11. Assess history length.
12. Assess forecast readiness.
13. Detect outliers.
14. Detect structural breaks.
15. Detect trend.
16. Detect seasonality.
17. Detect calendar effects.
18. Support exogenous variables.
19. Detect future exogenous availability.
20. Detect leakage.
21. Create lag features safely.
22. Create rolling features safely.
23. Use time-based train/validation.
24. Support rolling validation.
25. Match validation horizon.
26. Build naive baseline.
27. Build seasonal baseline.
28. Evaluate candidate models.
29. Support simple statistical models.
30. Support advanced models when runtime allows.
31. Compare candidate vs baseline.
32. Use appropriate metrics.
33. Detect forecast bias.
34. Select model based on validation.
35. Refit selected model.
36. Generate point forecast.
37. Generate prediction intervals when valid.
38. Provide confidence.
39. Validate forecast output.
40. Apply known business constraints.
41. Support count forecasts.
42. Support scenario forecasting.
43. Preserve scenario assumptions.
44. Support grouped forecast.
45. Support hierarchical forecast architecture.
46. Handle cold start.
47. Handle sparse series.
48. Handle intermittent demand warning.
49. Distinguish forecast from prediction.
50. Distinguish forecast from target.
51. Calculate target gap.
52. Support demand/capacity use cases.
53. Support inventory demand use cases.
54. Maintain data lineage.
55. Support reproducibility.
56. Version forecasts.
57. Monitor forecast accuracy.
58. Track bias.
59. Detect drift.
60. Detect model degradation.
61. Support retraining policies.
62. Support model registry architecture.
63. Support baseline fallback.
64. Explain forecast clearly.
65. Show uncertainty.
66. Support visualizations.
67. Distinguish historical vs forecast.
68. Integrate Data Analyst.
69. Integrate Context Builder.
70. Integrate RAG/Document context when needed.
71. Integrate Memory safely.
72. Integrate Decision Support.
73. Integrate Planner.
74. Integrate Workflow Automation.
75. Integrate Notification.
76. Integrate Audit.
77. Never use LLM as numeric forecast engine.
78. Never publish forecast with critical leakage.
79. Never fabricate forecast when data insufficient.
80. Provide observability.

---

# Final Rule

Forecasting Skill không chỉ phải làm:

```text id="fc176"
Historical Data
→ Model
→ Future Number
```

Nó phải vận hành:

```text id="fc177"
Forecast Request
      ↓
Resolve Target
      ↓
Resolve Time Index
      ↓
Resolve Horizon
      ↓
Resolve Frequency
      ↓
Validate Data
      ↓
Detect Gaps / Duplicates
      ↓
Assess Historical Sufficiency
      ↓
Detect Outliers
      ↓
Detect Structural Break
      ↓
Detect Trend / Seasonality
      ↓
Validate Exogenous Features
      ↓
Leakage Check
      ↓
Feature Engineering
      ↓
Time-Based Split
      ↓
Baseline
      ↓
Candidate Models
      ↓
Rolling Validation
      ↓
Metric Comparison
      ↓
Model Selection
      ↓
Refit
      ↓
Forecast
      ↓
Prediction Interval
      ↓
Output Validation
      ↓
Confidence
      ↓
Assumptions / Limitations
      ↓
Decision Support / Planner
```

Luôn tuân thủ:

```text id="fc178"
NO HISTORY
→ NO FORECAST
```

```text id="fc179"
INSUFFICIENT HISTORY
→ NO FAKE PRECISION
```

```text id="fc180"
BASELINE FIRST
```

```text id="fc181"
TIME SERIES
→ NO RANDOM SHUFFLE
```

```text id="fc182"
FUTURE INFORMATION
→ NEVER ENTER TRAINING FEATURES
```

```text id="fc183"
LEAKAGE
→ MODEL INVALID
```

```text id="fc184"
TRAINING FIT
≠
FORECAST QUALITY
```

```text id="fc185"
COMPLEX MODEL
≠
BETTER MODEL
```

```text id="fc186"
ADVANCED MODEL WORSE THAN BASELINE
→ KEEP BASELINE
```

```text id="fc187"
FORECAST
≠
TARGET
```

```text id="fc188"
FORECAST
≠
CERTAINTY
```

```text id="fc189"
PREDICTION INTERVAL
≠
GUARANTEE
```

```text id="fc190"
SCENARIO
≠
FACT
```

```text id="fc191"
OUTLIER
≠
ERROR
```

```text id="fc192"
MISSING PERIOD
≠
ZERO
```

```text id="fc193"
FUTURE EXOGENOUS VALUE UNKNOWN
→ DO NOT USE FUTURE ACTUAL
```

```text id="fc194"
STRUCTURAL BREAK
→ LOWER TRUST / REASSESS MODEL
```

```text id="fc195"
MODEL OUTPUT
→ VALIDATE BEFORE PUBLISH
```

```text id="fc196"
FORECASTING SKILL
≠
BUSINESS ACTION EXECUTOR
```

```text id="fc197"
LLM
≠
FORECAST ENGINE
```

Mục tiêu cuối cùng:

**Forecasting Skill phải giúp TamCam AI không chỉ “đoán tương lai”, mà xây một pipeline dự báo có kiểm chứng: biết khi nào dữ liệu đủ để forecast, luôn có baseline để so sánh, không để dữ liệu tương lai rò rỉ vào model, đánh giá trên thứ tự thời gian thật, đo uncertainty, kiểm tra forecast có hợp lý hay không và biết nói “dữ liệu chưa đủ để dự báo đáng tin cậy” thay vì tạo ra những con số nghe có vẻ chính xác nhưng không có cơ sở.**