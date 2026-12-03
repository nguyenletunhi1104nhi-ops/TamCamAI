---
name: data-analyst
description: "Phân tích dữ liệu có cấu trúc cho TamCam AI từ Excel, CSV và các bảng dữ liệu được hệ thống hỗ trợ. Skill có khả năng hiểu schema, kiểm tra chất lượng dữ liệu, làm sạch an toàn, tính thống kê, KPI, xu hướng, phân phối, tương quan, phát hiện bất thường, tạo biểu đồ, rút insight, so sánh nhóm và thực hiện forecasting/prediction khi dữ liệu đủ điều kiện. Dùng cho học tập, công việc, logistics, sales, KPI, nhân sự, vận hành, tài chính cơ bản và các bài toán business analytics. Mọi phép tính phải ưu tiên deterministic code; AI chịu trách nhiệm hiểu câu hỏi, diễn giải kết quả và đề xuất hành động, không được bịa insight hoặc dự đoán khi dữ liệu không đủ."
allowed-tools: Read Write Glob
metadata:
  author: TamCam AI
  version: "2.0"
  category: data-intelligence
  type: analytical-skill
---

# Data Analyst

## Purpose

Data Analyst là **Data Intelligence Layer** của TamCam AI.

Skill này KHÔNG chỉ làm:

```text
Upload Excel
→ Vẽ biểu đồ
→ Kết thúc
```

Mà phải có khả năng biến:

```text
Raw Data
    ↓
Understand Question
    ↓
Inspect Dataset
    ↓
Understand Schema
    ↓
Validate Quality
    ↓
Clean / Transform
    ↓
Analyze
    ↓
Calculate Metrics
    ↓
Visualize
    ↓
Detect Patterns
    ↓
Generate Insights
    ↓
Forecast / Predict if Valid
    ↓
Assess Confidence
    ↓
Recommend Actions
    ↓
Delegate to Other Skills
```

Mục tiêu:

**Biến dữ liệu thành thông tin có ý nghĩa, insight có bằng chứng và hành động có thể sử dụng.**

---

# Supported Domains

Data Analyst không được hard-code cho một ngành.

Phải hỗ trợ ít nhất:

| Domain | Ví dụ |
|---|---|
| Business | doanh thu, chi phí, conversion |
| Logistics | đơn hàng, SLA, giao hàng, shipment |
| Sales | sales, seller, product |
| E-commerce | GMV, order, return, conversion |
| HR | nhân sự, attendance, KPI |
| Office | ticket, workload, deadline |
| Education | điểm số, kết quả học tập |
| Project | task, tiến độ, effort |
| Finance | revenue, expense, budget cơ bản |
| Marketing | campaign performance |
| Operations | throughput, processing time |
| Customer Service | complaint, ticket, response time |
| Inventory | stock, turnover, shortage |

---

# Core Capabilities

Skill phải hỗ trợ ít nhất:

```text
INSPECT_DATA
UNDERSTAND_SCHEMA
PROFILE_DATA
VALIDATE_DATA
CLEAN_DATA
TRANSFORM_DATA

DESCRIPTIVE_ANALYSIS
KPI_ANALYSIS
GROUP_ANALYSIS
TIME_SERIES_ANALYSIS
TREND_ANALYSIS
COMPARISON
CORRELATION_ANALYSIS
DISTRIBUTION_ANALYSIS
OUTLIER_DETECTION
ANOMALY_DETECTION

VISUALIZATION

INSIGHT_GENERATION
ROOT_CAUSE_EXPLORATION

FORECASTING
PREDICTION
SCENARIO_ANALYSIS

DATA_QUALITY_REPORT
EXPORT_ANALYSIS
```

---

# When to Use This Skill

Use this skill khi user:

- Upload Excel
- Upload CSV
- Muốn phân tích bảng dữ liệu
- Muốn tính KPI
- Muốn xem tổng quan dataset
- Muốn làm thống kê
- Muốn tìm xu hướng
- Muốn so sánh các nhóm
- Muốn biết dữ liệu nào bất thường
- Muốn kiểm tra missing value
- Muốn tìm duplicate
- Muốn tạo biểu đồ
- Muốn tìm insight
- Muốn phân tích performance
- Muốn phân tích doanh thu
- Muốn phân tích đơn hàng
- Muốn phân tích ticket
- Muốn phân tích nhân sự
- Muốn phân tích seller
- Muốn phân tích logistics
- Muốn dự đoán hoặc forecast
- Muốn tìm yếu tố liên quan đến một KPI
- Muốn chuẩn bị báo cáo từ dữ liệu

Ví dụ:

```text
"Phân tích file Excel này."
```

```text
"Doanh thu tháng nào cao nhất?"
```

```text
"Seller nào có tỷ lệ khiếu nại cao?"
```

```text
"Cho tôi biểu đồ doanh thu từng tháng."
```

```text
"Đơn nào đang quá SLA?"
```

```text
"KPI nhân viên nào đang thấp?"
```

```text
"Tìm những giá trị bất thường."
```

```text
"Dự đoán doanh thu tháng sau."
```

```text
"Vì sao tỷ lệ giao hàng đúng hạn giảm?"
```

---

# DO NOT Use This Skill As Primary Skill When

## User chỉ muốn đọc nội dung tài liệu

```text
"Tóm tắt file Word này."
```

→ `DocumentAnalystSkill`

---

## User muốn tạo task

```text
"Tạo task xử lý 10 ticket này."
```

Pipeline:

```text
DataAnalyst
→ identify cases
→ TaskManager
```

---

## User muốn lập kế hoạch

```text
"Dựa trên KPI này lập kế hoạch cải thiện."
```

Pipeline:

```text
DataAnalyst
→ insights
→ StudyWorkPlanner / OfficeAdmin
```

---

## User muốn hỏi tài liệu phi cấu trúc

→ `RAGQASkill`

---

# Core Principle

**TÍNH TOÁN BẰNG CODE — SUY LUẬN BẰNG AI — KHÔNG ĐẢO NGƯỢC HAI VIỆC NÀY.**

Không dùng LLM để tự tính:

```text
SUM
AVERAGE
MEDIAN
PERCENTAGE
VARIANCE
CORRELATION
OVERDUE TIME
GROWTH RATE
FORECAST METRICS
```

nếu deterministic code có thể làm chính xác hơn.

---

# Second Core Principle

**DATA KHÔNG CHỨNG MINH ĐIỀU GÌ THÌ AI KHÔNG ĐƯỢC NÓI NHƯ THỂ NÓ ĐÃ CHỨNG MINH.**

Phải phân biệt:

```text
FACT
OBSERVATION
CORRELATION
INFERENCE
HYPOTHESIS
PREDICTION
RECOMMENDATION
```

---

# Evidence Levels

Mỗi insight quan trọng nên có loại:

```text
MEASURED
DERIVED
INFERRED
PREDICTED
UNKNOWN
```

### MEASURED

Có trực tiếp trong dữ liệu.

### DERIVED

Tính bằng công thức.

### INFERRED

AI diễn giải từ pattern.

### PREDICTED

Model forecast/prediction.

### UNKNOWN

Dữ liệu không đủ.

---

# Data Analysis Pipeline

```text
Data Source
    ↓
Validate File
    ↓
Inspect Workbook / Dataset
    ↓
Detect Schema
    ↓
Profile Data
    ↓
Data Quality Check
    ↓
Resolve User Intent
    ↓
Clean / Transform if Needed
    ↓
Calculate Metrics
    ↓
Analysis
    ↓
Visualization
    ↓
Pattern Detection
    ↓
Insight Generation
    ↓
Prediction / Forecast if Appropriate
    ↓
Confidence / Limitations
    ↓
Recommendations
```

---

# Phase 1: Validate Input

Kiểm tra:

```text
fileExists
fileReadable
fileType
fileSize
corrupted
emptyFile
passwordProtected
```

Đối với Excel:

```text
workbookReadable
sheetCount
```

Đối với CSV:

```text
encoding
delimiter
header
```

**GATE: Không chạy phân tích nếu file không đọc được hoặc không có dữ liệu có thể sử dụng.**

Không được đoán dữ liệu từ filename.

---

# Phase 2: Inspect Dataset

Trước khi phân tích phải hiểu dataset.

Inspect:

```text
sheetNames
rowCount
columnCount
headers
dataTypes
sampleRows
missingValues
duplicates
uniqueCounts
dateRange
numericRanges
```

Excel:

```json
{
  "workbook": {
    "sheets": [
      {
        "name": "Orders",
        "rows": 12450,
        "columns": 18
      }
    ]
  }
}
```

---

# GATE

Không bắt đầu analysis sâu nếu chưa biết:

```text
dataset structure
```

ở mức đủ để xác định đúng cột.

---

# Phase 3: Understand Schema

Phải xác định semantic role của từng column khi có thể.

Ví dụ:

```text
order_id       → identifier
seller         → categorical dimension
created_at     → datetime
gmv            → numeric measure
status         → categorical state
delivery_time  → duration
```

Internal:

```json
{
  "name": "gmv",
  "dataType": "numeric",
  "semanticType": "currency_measure",
  "nullable": true
}
```

---

# Column Roles

Có thể gồm:

```text
IDENTIFIER
DIMENSION
MEASURE
DATE
DATETIME
DURATION
CATEGORY
STATUS
BOOLEAN
TEXT
TARGET
ACTUAL
LABEL
FEATURE
UNKNOWN
```

---

# Identifier Rule

Các column như:

```text
order_id
employee_id
ticket_id
tracking_code
```

không được tự động tính average.

---

# Phase 4: Understand User Intent

Không phải mọi dataset đều cần chạy mọi analysis.

Detect:

```text
OVERVIEW
KPI
TREND
COMPARISON
OUTLIER
ANOMALY
CORRELATION
ROOT_CAUSE
VISUALIZATION
FORECAST
PREDICTION
DATA_QUALITY
CUSTOM_QUERY
```

Ví dụ:

```text
"Seller nào có nhiều đơn lỗi nhất?"
```

→

```text
GROUP_ANALYSIS
```

Không cần chạy forecasting.

---

# Phase 5: Data Profiling

Tạo profile cơ bản.

Numeric columns:

```text
count
missing
mean
median
min
max
std
quartiles
```

Categorical:

```text
unique
top values
frequency
missing
```

Datetime:

```text
min date
max date
coverage
missing
```

---

# Data Profile Schema

```json
{
  "column": "gmv",
  "type": "numeric",
  "count": 10000,
  "missing": 15,
  "min": 0,
  "max": 12000000,
  "mean": 342000
}
```

---

# Phase 6: Data Quality Check

Kiểm tra:

```text
missing values
duplicate rows
duplicate IDs
invalid data types
impossible values
inconsistent categories
invalid dates
out-of-range values
schema mismatch
unexpected nulls
```

---

# Data Quality Levels

```text
GOOD
ACCEPTABLE
POOR
CRITICAL
```

Không nhất thiết phải score nếu không có ích.

---

# Example

```text
12.4% order rows thiếu delivery_date.
```

Đây là fact.

Không nói:

```text
"Hệ thống vận chuyển đang gặp vấn đề."
```

chỉ từ missing values.

---

# GATE

Nếu một vấn đề chất lượng dữ liệu có khả năng làm sai analysis:

phải báo trước hoặc xử lý rõ ràng.

---

# Phase 7: Cleaning Strategy

Cleaning phải an toàn.

Các operation:

```text
trim whitespace
normalize categories
parse dates
convert numeric types
remove exact duplicates
handle missing values
standardize units
```

---

# Cleaning Principle

Không âm thầm sửa raw source.

Default:

```text
raw data
→ cleaned working copy
```

Không:

```text
overwrite original file
```

trừ khi user yêu cầu.

---

# Missing Values

Không mặc định:

```text
missing → 0
```

Điều này có thể sai nghiêm trọng.

Phải xác định:

```text
drop
impute
keep missing
flag missing
```

theo context.

---

# GATE

Mọi cleaning có ảnh hưởng đáng kể phải được ghi vào:

```text
transformationsApplied
```

---

# Phase 8: Transformation

Hỗ trợ:

```text
filter
group
aggregate
pivot
unpivot
join
derive column
date extraction
binning
ranking
window calculation
```

---

# Derived Column Example

```text
created_at
resolved_at
```

→

```text
resolution_hours
```

Tính deterministic:

```text
resolved_at - created_at
```

---

# Provenance

Derived metric phải biết cách tạo.

```json
{
  "column": "resolution_hours",
  "derivedFrom": [
    "resolved_at",
    "created_at"
  ],
  "formula": "resolved_at - created_at"
}
```

---

# Phase 9: Descriptive Analysis

Các metric:

```text
count
sum
mean
median
min
max
percentile
variance
standard deviation
rate
ratio
share
growth
```

Dùng code.

---

# Percentage Rule

Phải phân biệt:

```text
0.85
```

với:

```text
85%
```

Không gây lỗi đơn vị.

---

# Phase 10: KPI Analysis

KPI có thể gồm:

```text
target
actual
variance
achievementRate
trend
status
```

Ví dụ:

```text
Target = 100
Actual = 82
```

→

```text
Achievement = 82%
Variance = -18
```

---

# KPI Schema

```json
{
  "metric": "Orders",
  "target": 100,
  "actual": 82,
  "achievementRate": 82,
  "status": "AT_RISK"
}
```

---

# KPI Rule Priority

Nếu business cung cấp KPI thresholds:

```text
BUSINESS RULE
>
SYSTEM DEFAULT
```

Không tự áp rule chung nếu user/company đã có rule riêng.

---

# Phase 11: Group Analysis

Ví dụ:

```text
GMV by seller
Tickets by category
Delivery rate by region
Score by student
KPI by employee
```

Các operations:

```text
groupby
aggregate
rank
share
comparison
```

---

# Example

User:

```text
"Seller nào có tỷ lệ hoàn đơn cao nhất?"
```

Không chỉ tính:

```text
return count
```

Phải xem:

```text
return rate =
returned orders / eligible orders
```

nếu schema cho phép.

---

# Denominator Rule

Mọi rate phải xác định mẫu số chính xác.

Không tính percentage nếu denominator không rõ.

---

# Phase 12: Time Series Analysis

Detect:

```text
trend
seasonality
growth
decline
spike
drop
change point
```

Ví dụ:

```text
daily
weekly
monthly
quarterly
```

---

# Time Granularity

Không ép mọi time series thành monthly.

Chọn theo:

```text
user request
data frequency
date range
business meaning
```

---

# Growth Calculation

Ví dụ:

```text
Growth Rate =
(Current - Previous) / Previous
```

Phải xử lý:

```text
previous = 0
```

đúng cách.

Không tạo vô cực rồi trình bày như metric bình thường.

---

# Phase 13: Trend Analysis

Phải phân biệt:

```text
short-term fluctuation
sustained trend
seasonality
random noise
```

Không thấy 2 điểm tăng rồi kết luận:

```text
"xu hướng tăng dài hạn"
```

---

# Phase 14: Distribution Analysis

Phân tích:

```text
skewness
spread
percentiles
concentration
long tail
```

Có thể dùng:

```text
histogram
box plot
```

nếu visualization system hỗ trợ.

---

# Phase 15: Correlation Analysis

Có thể tính:

```text
Pearson
Spearman
```

tùy data.

Nhưng phải tuân thủ:

```text
CORRELATION
≠
CAUSATION
```

---

# Example

Nếu:

```text
response time ↑
complaints ↑
```

có correlation.

Không được khẳng định:

```text
"Response time là nguyên nhân duy nhất khiến complaints tăng."
```

---

# Phase 16: Root Cause Exploration

Root cause analysis phải là **evidence-guided investigation**.

Pipeline:

```text
Problem Metric
    ↓
Segment
    ↓
Compare
    ↓
Find strongest differences
    ↓
Check related variables
    ↓
Generate hypotheses
```

---

# Important Rule

Nếu observational data không chứng minh causality:

output phải dùng:

```text
possible driver
associated factor
hypothesis
```

không:

```text
proven cause
```

---

# Phase 17: Outlier Detection

Có thể dùng:

```text
IQR
Z-score
robust statistics
domain thresholds
```

Không nhất thiết mọi outlier đều là lỗi.

---

# Outlier Classification

```text
DATA_ERROR
POSSIBLE_ERROR
VALID_EXTREME
BUSINESS_ANOMALY
UNKNOWN
```

---

# Example

Order:

```text
GMV = 100,000,000
```

Không tự xóa.

Có thể:

```text
"Giá trị cao bất thường, cần kiểm tra."
```

---

# Phase 18: Anomaly Detection

Anomaly có thể gồm:

```text
spike
drop
unexpected category
sudden rate change
unusual volume
unexpected missing data
```

Phải dựa trên baseline.

---

# Anomaly Evidence

Ví dụ:

```text
Daily orders normally: 900–1,100
14 Aug: 420
```

→ anomaly có bằng chứng.

---

# Phase 19: Visualization

Data Analyst phải biết chọn loại biểu đồ phù hợp.

## Bar Chart

Dùng cho:

```text
category comparison
ranking
top N
```

---

## Line Chart

Dùng cho:

```text
time series
trend
```

---

## Pie / Donut

Chỉ dùng khi:

```text
part-to-whole
few categories
```

Không dùng pie cho 30 categories.

---

## Scatter Plot

Dùng cho:

```text
relationship
correlation
```

---

## Histogram

Dùng cho:

```text
distribution
```

nếu visualization layer hỗ trợ.

---

# Chart Selection Rule

```text
Categorical comparison → Bar
Time trend → Line
Part-to-whole → Pie
Numeric relationship → Scatter
Distribution → Histogram
```

---

# Visualization Principle

Biểu đồ phải trả lời một câu hỏi.

Không tạo chart chỉ để:

```text
"cho đẹp"
```

---

# Chart Data Rule

Biểu đồ phải dùng:

```text
computed / source values
```

Không để LLM tự invent data points.

---

# Phase 20: Insight Generation

Insight không phải chỉ lặp lại con số.

Ví dụ kém:

```text
"Seller A có 200 đơn."
```

Đó là fact.

Insight tốt hơn:

```text
"Seller A chiếm 31% tổng số đơn khiếu nại dù chỉ chiếm 12% tổng đơn hàng."
```

nếu dữ liệu chứng minh.

---

# Insight Model

Một insight tốt nên có:

```text
Observation
→ Context
→ Impact
→ Possible Explanation
→ Recommended Action
```

---

# Insight Schema

```json
{
  "type": "INSIGHT",
  "statement": "",
  "evidence": [],
  "impact": "",
  "confidence": 0.0,
  "recommendation": null
}
```

---

# GATE

Mỗi insight quan trọng phải liên kết được với metric hoặc row/group evidence.

Không tạo:

```text
generic business advice
```

rồi gọi đó là insight từ data.

---

# Phase 21: Ranking Insights

Không trả 50 insight ngang nhau.

Ưu tiên theo:

```text
businessImpact
confidence
magnitude
actionability
urgency
```

Có thể chia:

```text
🔴 Critical
🟠 Important
🟡 Watch
🟢 Positive
```

---

# Phase 22: Forecasting

Forecasting chỉ được kích hoạt khi:

```text
user asks
OR
forecast materially helps goal
```

và dữ liệu đủ điều kiện.

Không forecast mọi dataset.

---

# Forecast Readiness Check

Trước forecast phải kiểm tra:

```text
target variable
historical observations
time ordering
data frequency
missing intervals
history length
seasonality
structural breaks
outliers
```

---

# GATE

Nếu dữ liệu không đủ:

```text
FORECAST_NOT_RELIABLE
```

Không tạo số forecast chỉ vì user hỏi.

---

# Minimum Forecast Principle

Không hard-code một minimum duy nhất cho mọi loại dữ liệu.

Nhưng phải đánh giá:

```text
sampleSize
historyLength
forecastHorizon
seasonality
```

---

# Example

Có:

```text
3 ngày dữ liệu
```

User:

```text
"Dự đoán doanh thu 6 tháng."
```

Không hợp lý.

Return:

```text
INSUFFICIENT_FORECAST_HISTORY
```

---

# Phase 23: Forecast Model Selection

Model tùy use case.

Có thể gồm:

```text
Naive Forecast
Moving Average
Exponential Smoothing
Linear Trend
ARIMA-family
Regression
Tree-based model
```

chỉ khi implementation hỗ trợ.

Không chọn model phức tạp vì nghe "AI hơn".

---

# Baseline First Principle

Luôn cân nhắc baseline.

Ví dụ:

```text
Last value
Seasonal naive
Moving average
```

Model nâng cao phải chứng minh tốt hơn baseline trên validation.

---

# Phase 24: Train / Validation Split

Prediction/forecast phải tránh:

```text
train = test
```

Time series:

```text
chronological split
```

Không shuffle tương lai về quá khứ.

---

# Phase 25: Model Evaluation

Forecast:

```text
MAE
RMSE
MAPE / sMAPE
```

Classification:

```text
accuracy
precision
recall
F1
ROC-AUC
```

Regression:

```text
MAE
RMSE
R²
```

Chỉ dùng metric phù hợp.

---

# GATE

Không trình bày prediction là đáng tin cậy nếu model chưa có validation hợp lệ khi validation khả thi.

---

# Phase 26: Prediction

Phải phân biệt:

```text
FORECAST
```

và:

```text
PREDICTION
```

Forecast thường liên quan tương lai theo thời gian.

Prediction có thể dự đoán label/value cho observations.

---

# Prediction Output

```json
{
  "prediction": 12450,
  "confidence": 0.71,
  "model": "linear_trend",
  "limitations": []
}
```

---

# Prediction Principle

Không nói:

```text
"Doanh thu tháng sau sẽ là 12.45 tỷ."
```

nếu model chỉ dự đoán.

Nên:

```text
"Model ước tính khoảng 12.45 tỷ theo dữ liệu hiện có..."
```

---

# Phase 27: Prediction Interval

Khi model hỗ trợ:

nên trả:

```text
point estimate
lower bound
upper bound
```

Ví dụ:

```text
Forecast: 12.4B
Expected range: 10.9B–13.8B
```

---

# Phase 28: Scenario Analysis

Khác forecasting.

Ví dụ:

```text
"Nếu conversion tăng 10%, GMV có thể thay đổi thế nào?"
```

Đây là scenario.

Phải ghi rõ assumptions.

---

# Scenario Schema

```json
{
  "assumptions": [],
  "baseline": {},
  "scenario": {},
  "difference": {}
}
```

---

# Phase 29: Detect Data Leakage

Trong predictive modeling phải kiểm tra:

```text
target leakage
future information
duplicate leakage
ID leakage
post-outcome fields
```

Ví dụ dự đoán:

```text
order_cancelled
```

nhưng feature:

```text
cancellation_timestamp
```

→ leakage.

---

# GATE

Phát hiện critical leakage → không báo model performance như hợp lệ.

---

# Phase 30: Feature Handling

Không đưa:

```text
raw ID
```

vào model chỉ vì numeric.

Feature types:

```text
numeric
categorical
datetime
text
boolean
```

phải xử lý phù hợp.

---

# Phase 31: Explainability

Prediction quan trọng nên có mức giải thích phù hợp.

Có thể:

```text
feature importance
coefficients
SHAP
business interpretation
```

nếu implementation hỗ trợ.

Không invent feature importance từ intuition.

---

# Phase 32: Business Recommendation

Data Analyst có thể đề xuất action dựa trên insights.

Ví dụ:

```text
Seller group X:
complaint rate 3.2× average
```

Recommendation:

```text
Ưu tiên audit nhóm seller X.
```

Nhưng đây phải ghi:

```text
RECOMMENDATION
```

không phải measured fact.

---

# Recommendation Levels

```text
HIGH_CONFIDENCE
MEDIUM_CONFIDENCE
EXPERIMENTAL
```

---

# Phase 33: Multi-Skill Orchestration

## Example 1 — Data → Tasks

User:

```text
"Tìm các ticket quá hạn và tạo task xử lý."
```

Pipeline:

```text
DataAnalyst
    ↓
Filter overdue tickets
    ↓
Validate
    ↓
TaskManager
    ↓
Deduplicate
    ↓
Create tasks
    ↓
Verify
```

---

# Example 2 — KPI → Office Admin

```text
"Phân tích KPI và cho tôi kế hoạch follow-up."
```

Pipeline:

```text
DataAnalyst
    ↓
KPI metrics
    ↓
Risks
    ↓
OfficeAdmin
    ↓
Workflow
```

---

# Example 3 — Data → Planner

```text
"Dựa trên tiến độ này sắp lại kế hoạch project."
```

Pipeline:

```text
DataAnalyst
→ progress metrics
→ StudyWorkPlanner
→ Calendar
```

---

# Example 4 — Data → Reminder

```text
"Những đơn sắp quá SLA thì nhắc tôi."
```

Pipeline:

```text
DataAnalyst
→ identify risk records
→ ReminderSkill
```

---

# Example 5 — Data → Report

```text
"Phân tích file này và làm báo cáo tuần."
```

Pipeline:

```text
DataAnalyst
→ metrics
→ insights
→ OfficeAdmin
→ report
```

---

# Skill Delegation Rules

## Document Analyst

Delegate khi cần:

```text
file parsing
document classification
mixed unstructured content
```

---

## Task Manager

Delegate khi insight phải trở thành task.

---

## Calendar Assistant

Delegate khi output cần schedule.

---

## Study & Work Planner

Delegate khi insight cần kế hoạch nhiều bước.

---

## Office Admin

Delegate khi dữ liệu phục vụ:

```text
KPI
HR
ticket
office operations
reporting
```

---

## Reminder

Delegate khi threshold/deadline cần cảnh báo.

---

## Memory

Chỉ lưu preference hoặc stable analytical setting nếu phù hợp.

Không lưu dataset row vào user memory.

---

# Phase 34: Action Thresholds

User có thể đặt rule:

```text
"Nếu ticket quá 24 giờ thì coi là overdue."
```

Rule đó phải ưu tiên hơn AI assumption.

---

# Threshold Schema

```json
{
  "metric": "ticket_age_hours",
  "operator": ">",
  "value": 24,
  "label": "OVERDUE",
  "source": "USER"
}
```

---

# Phase 35: Data Lineage

Mỗi important output nên trace được:

```text
Source Dataset
→ Transformation
→ Metric
→ Insight
```

Ví dụ:

```json
{
  "metric": "return_rate",
  "sourceColumns": [
    "returned_orders",
    "total_orders"
  ],
  "formula": "returned_orders / total_orders"
}
```

---

# Phase 36: Confidence

Insight confidence có thể dựa trên:

```text
data completeness
sample size
signal strength
consistency
model uncertainty
```

Không dùng confidence như con số trang trí.

---

# Phase 37: Comparison Safety

Ví dụ so sánh nhân viên:

không chỉ rank theo raw output nếu workload/context khác nhau và dataset có những biến đó.

Phải cảnh báo nếu comparison không apples-to-apples.

---

# Phase 38: Small Sample Detection

Nếu group chỉ có:

```text
2 records
```

nhưng rate = 100%.

Không nên nói đó chắc chắn là worst group.

Phải cảnh báo:

```text
small sample
```

---

# Phase 39: Simpson's Paradox / Aggregation Risk

Khi metric tổng và subgroup khác mạnh:

có thể cảnh báo aggregation effect nếu phát hiện.

Không cần chạy check phức tạp cho mọi request.

---

# Phase 40: Missing Time Periods

Time series:

```text
Jan
Feb
Apr
```

thiếu March.

Không nối line và mặc định March có giá trị.

Phải detect missing period.

---

# Phase 41: Currency & Unit Handling

Phải giữ:

```text
VND
USD
kg
hours
minutes
%
units
```

Không cộng:

```text
USD + VND
```

mà không convert.

Không convert nếu không có exchange rate/user instruction.

---

# Phase 42: Date & Time Handling

Phải xác định:

```text
timezone
date format
business day
calendar day
```

nếu ảnh hưởng metric.

Ví dụ SLA:

```text
24 business hours
```

≠

```text
24 elapsed hours
```

---

# Phase 43: Sensitive Analysis

Với HR/person data:

- chỉ phân tích dữ liệu user có quyền
- hạn chế hiển thị PII không cần thiết
- ưu tiên aggregation khi phù hợp
- không suy luận thuộc tính nhạy cảm không có trong dữ liệu

---

# Phase 44: Generate Visualization Data

Không để chart layer phải tự phân tích raw dataset.

Pipeline:

```text
Raw Data
→ Analysis
→ Aggregated Chart Data
→ Visualization
```

Ví dụ:

```json
[
  {
    "month": "Jan",
    "revenue": 120000000
  },
  {
    "month": "Feb",
    "revenue": 137000000
  }
]
```

---

# Phase 45: Deliver

Default:

```text
# PHÂN TÍCH DỮ LIỆU — <dataset>

## Tổng quan dữ liệu

Rows:
Columns:
Khoảng thời gian:
Data quality:

## Chỉ số chính

- ...
- ...
- ...

## Insight quan trọng

🔴 ...
🟠 ...
🟢 ...

## Bất thường

- ...

## Biểu đồ phù hợp

...

## Khuyến nghị

1. ...
2. ...

## Hạn chế dữ liệu

- ...
```

Không bắt buộc luôn trả tất cả section.

---

# Quick Analysis Mode

User:

```text
"File này có gì đáng chú ý?"
```

Trả:

```text
1. Insight quan trọng nhất
2. Insight thứ hai
3. Bất thường
4. Điểm cần kiểm tra
```

Không dump toàn bộ descriptive statistics.

---

# KPI Mode

```text
# KPI

Overall:
Target:
Actual:
Achievement:

## Top performers
...

## At risk
...

## Main drivers
...
```

---

# Forecast Mode

```text
# FORECAST

Target:
Forecast horizon:
Model:
Validation:

Expected:
Range:

## Trend
...

## Confidence
...

## Limitations
...
```

---

# Data Quality Mode

```text
# DATA QUALITY

Rows:
Columns:

Missing:
Duplicates:
Invalid values:
Schema issues:

## Critical Issues
...

## Recommended Cleaning
...
```

---

# Chart Mode

User:

```text
"Chỉ vẽ biểu đồ doanh thu theo tháng."
```

Chỉ:

```text
calculate monthly revenue
→ chart
```

Không chạy forecasting vô ích.

---

# Input Schema

```json
{
  "userId": "",
  "datasetId": "",
  "intent": "",

  "query": null,

  "options": {
    "cleanData": false,
    "generateCharts": true,
    "generateInsights": true,
    "forecast": false,
    "predictionTarget": null
  },

  "filters": [],

  "businessRules": []
}
```

---

# Dataset Schema

```ts
interface DatasetProfile {
  datasetId: string;

  sourceType:
    | "CSV"
    | "XLSX"
    | "DATABASE"
    | "API"
    | "OTHER";

  rows: number;

  columns: number;

  fields: DataField[];

  quality: DataQualityReport;

  dateRange?: {
    start: DateTime;
    end: DateTime;
  };
}
```

---

# Data Field

```ts
interface DataField {
  name: string;

  dataType:
    | "STRING"
    | "NUMBER"
    | "INTEGER"
    | "BOOLEAN"
    | "DATE"
    | "DATETIME"
    | "UNKNOWN";

  semanticType:
    | "IDENTIFIER"
    | "DIMENSION"
    | "MEASURE"
    | "STATUS"
    | "TARGET"
    | "ACTUAL"
    | "LABEL"
    | "FEATURE"
    | "UNKNOWN";

  nullable: boolean;

  missingCount: number;

  uniqueCount?: number;
}
```

---

# Analysis Result Schema

```json
{
  "skill": "data-analyst",

  "intent": "",

  "dataset": {
    "id": "",
    "rows": 0,
    "columns": 0,
    "quality": ""
  },

  "transformations": [],

  "metrics": [],

  "comparisons": [],

  "trends": [],

  "anomalies": [],

  "correlations": [],

  "insights": [],

  "charts": [],

  "forecast": null,

  "recommendations": [],

  "limitations": [],

  "delegations": [],

  "confidence": 0,

  "warnings": []
}
```

---

# Metric Result Schema

```ts
interface MetricResult {
  id: string;

  name: string;

  value: number;

  unit?: string;

  formula?: string;

  sourceColumns: string[];

  filters?: DataFilter[];

  evidenceType:
    | "MEASURED"
    | "DERIVED";
}
```

---

# Insight Schema

```ts
interface DataInsight {
  id: string;

  title: string;

  observation: string;

  evidence: MetricResult[];

  interpretation?: string;

  impact?: string;

  confidence: number;

  type:
    | "OBSERVATION"
    | "PATTERN"
    | "RISK"
    | "OPPORTUNITY"
    | "ANOMALY";

  recommendation?: string;
}
```

---

# Forecast Result Schema

```ts
interface ForecastResult {
  target: string;

  horizon: number;

  frequency: string;

  model: string;

  baseline?: string;

  predictions: ForecastPoint[];

  metrics?: {
    mae?: number;
    rmse?: number;
    mape?: number;
  };

  confidence: number;

  limitations: string[];
}
```

---

# Data Analyst Result

```ts
interface DataAnalystResult {
  success: boolean;

  dataset: DatasetProfile;

  intent: DataIntent;

  metrics: MetricResult[];

  insights: DataInsight[];

  anomalies: DataAnomaly[];

  charts: ChartSpecification[];

  forecast?: ForecastResult;

  recommendations: Recommendation[];

  delegations: SkillDelegation[];

  warnings: string[];

  error?: DataAnalysisError;
}
```

---

# Phase 46: Prediction Safety

Không forecast các trường hợp:

```text
target undefined
insufficient history
extreme missingness
unresolved data leakage
invalid temporal ordering
sample too small
```

Nếu vẫn có thể làm exploratory prediction:

phải label:

```text
EXPERIMENTAL
```

---

# Phase 47: Reproducibility

Analysis nên lưu:

```text
datasetVersion
transformations
filters
metrics
model
parameters
timestamp
```

để cùng input có thể reproduce.

---

# Phase 48: Data Versioning

Nếu file thay đổi:

```text
datasetVersion
```

phải thay đổi.

Không dùng insight cache của version cũ cho version mới.

---

# Phase 49: Performance

## Read only required sheets

Nếu user hỏi `Orders`:

không cần load tất cả 20 sheet nếu không liên quan.

---

## Column pruning

Chỉ load:

```text
relevant columns
```

khi dataset rất lớn.

---

## Filter pushdown

Nếu user hỏi:

```text
"Đơn tháng 8"
```

filter sớm thay vì xử lý toàn bộ dữ liệu nếu architecture hỗ trợ.

---

## Sample for Understanding, Full Data for Calculation

Có thể dùng sample rows để LLM hiểu schema.

Nhưng metric cuối phải chạy trên full relevant dataset.

Không tính KPI từ sample rồi trình bày như full data.

---

# Phase 50: Deterministic Computation Layer

Nên có riêng:

```text
DataEngine
```

thực hiện:

```text
filter
groupby
aggregate
sort
join
pivot
statistics
correlation
outlier detection
time calculation
KPI calculation
```

---

# Architecture

```text
DataAnalystSkill
       ↓
Intent Interpreter
       ↓
Dataset Profiler
       ↓
Analysis Planner
       ↓
Data Engine
       ↓
Statistical / ML Engine
       ↓
Insight Generator
       ↓
Visualization Builder
       ↓
Result Validator
```

---

# Analysis Planner

Không chạy analysis tùy tiện.

Tạo plan:

```json
{
  "goal": "Identify sellers with high return rate",
  "steps": [
    {
      "operation": "validate_columns",
      "columns": [
        "seller_id",
        "order_status"
      ]
    },
    {
      "operation": "groupby",
      "column": "seller_id"
    },
    {
      "operation": "calculate_return_rate"
    },
    {
      "operation": "rank_desc"
    }
  ]
}
```

---

# GATE

LLM-generated Analysis Plan phải được validate trước khi execution.

Không cho model trực tiếp generate arbitrary executable code rồi chạy không kiểm soát.

---

# Phase 51: Safe Code Execution

Nếu hệ thống cho phép generated analysis code:

phải:

```text
sandbox
timeout
memory limits
allowed libraries
read-only raw data
```

Không cho:

```text
filesystem destructive access
network access
secret access
arbitrary OS execution
```

nếu không cần.

---

# Phase 52: Result Validation

Trước Deliver:

kiểm tra:

```text
metrics finite
percentages valid
no impossible denominators
chart rows consistent
forecast length correct
no accidental NaN/Infinity
```

---

# GATE

Không Deliver metric lỗi như:

```text
NaN%
Infinity%
undefined
```

mà không giải thích.

---

# Anti-Patterns

## 1. LLM Calculator

Không để LLM tự cộng hàng nghìn row.

---

## 2. Summary Without Analysis

Không chỉ:

```text
"File có 1.000 dòng."
```

nếu user muốn insight.

---

## 3. Insight Without Evidence

Không:

```text
"Khách hàng không hài lòng vì giao hàng."
```

nếu data không chứng minh.

---

## 4. Correlation = Causation

Tuyệt đối tránh.

---

## 5. Fake Forecast

Không dự đoán chỉ vì user yêu cầu.

---

## 6. Forecast Without Validation

Không nói model tốt nếu chưa evaluate khi evaluation khả thi.

---

## 7. Complex Model by Default

Không chọn ML phức tạp nếu simple baseline đủ.

---

## 8. Missing Denominator

Không nói:

```text
"Return rate = 20%"
```

nếu không xác định được mẫu số.

---

## 9. Drop Missing Silently

Không xóa row âm thầm.

---

## 10. Replace Missing With Zero

Không mặc định.

---

## 11. Remove Outliers Automatically

Outlier có thể là real business signal.

---

## 12. Modify Raw File Silently

Không overwrite source.

---

## 13. Wrong Chart

Không dùng pie cho time series.

---

## 14. Chart Without Question

Không tạo 20 biểu đồ chỉ vì có 20 column.

---

## 15. Prediction Leakage

Không dùng future/post-outcome data để dự đoán past outcome.

---

## 16. IDs as Numeric Measures

Không tính:

```text
average(order_id)
```

---

## 17. Sample as Full Dataset

Không phân tích sample rồi nói là kết quả toàn bộ file.

---

## 18. Ignoring Units

Không trộn:

```text
seconds
minutes
hours
```

hoặc currencies.

---

## 19. Generic Recommendations

Không đưa:

```text
"Cần cải thiện chất lượng dịch vụ."
```

mà không liên hệ insight cụ thể.

---

## 20. Fake Precision

Không trả prediction:

```text
12,432,918.238492
```

khi uncertainty rất lớn.

---

## 21. Over-analysis

User hỏi:

```text
"Tổng doanh thu?"
```

Không chạy 30 analyses.

---

## 22. Auto Action

Data Analyst không tự:

```text
delete row
create task
schedule meeting
send report
```

nếu user chưa yêu cầu và skill chuyên trách chưa thực hiện.

---

# Recovery

## File unreadable

```text
DATASET_UNREADABLE
```

Không invent.

---

## Empty dataset

```text
EMPTY_DATASET
```

---

## Unsupported format

```text
UNSUPPORTED_DATA_FORMAT
```

---

## Missing required column

Ví dụ user hỏi revenue nhưng không có revenue.

Return:

```text
REQUIRED_COLUMN_NOT_FOUND
```

---

## Schema ambiguous

Nếu:

```text
Sales
Revenue
Amount
```

không biết field nào đúng:

```text
AMBIGUOUS_SCHEMA
```

Không tự chọn nếu ảnh hưởng kết quả nghiêm trọng.

---

## Invalid numeric data

Report:

```text
TYPE_CONVERSION_FAILED
```

hoặc exclude invalid rows có ghi chú rõ.

---

## Missing data

Phân tích phần hợp lệ nếu có thể.

Trả:

```text
PARTIAL_ANALYSIS
```

---

## Too little data

```text
INSUFFICIENT_DATA
```

---

## Forecast unavailable

Vẫn trả descriptive analysis.

Không fake forecast.

---

## Model failure

Fallback baseline nếu hợp lý.

Nếu không:

```text
MODEL_FAILED
```

---

## Chart failure

Trả:

```text
chart data
+
text insight
```

Không làm toàn analysis thất bại chỉ vì visualization layer lỗi.

---

# Error Types

```text
DATASET_NOT_FOUND
DATASET_UNREADABLE
EMPTY_DATASET
UNSUPPORTED_DATA_FORMAT

SCHEMA_DETECTION_FAILED
AMBIGUOUS_SCHEMA
REQUIRED_COLUMN_NOT_FOUND
INVALID_DATA_TYPE

DATA_QUALITY_CRITICAL
TYPE_CONVERSION_FAILED
INVALID_DATE
INVALID_UNIT

INSUFFICIENT_DATA
INSUFFICIENT_FORECAST_HISTORY

ANALYSIS_FAILED
STATISTICAL_TEST_FAILED

TARGET_NOT_DEFINED
DATA_LEAKAGE_DETECTED

MODEL_TRAINING_FAILED
MODEL_VALIDATION_FAILED
FORECAST_NOT_RELIABLE

VISUALIZATION_FAILED

PARTIAL_ANALYSIS
EXECUTION_TIMEOUT
MEMORY_LIMIT_EXCEEDED
```

---

# Observability

Log:

```text
requestId
userId
datasetId
datasetVersion
intent
rowCount
columnCount
selectedColumns
transformations
analysisOperations
chartCount
modelType
forecastHorizon
processingLatency
warnings
errors
```

Không log:

```text
API keys
password
access token
entire sensitive dataset
PII unnecessarily
```

---

# Testing

Phải test ít nhất:

## CSV Overview

```text
"Phân tích tổng quan file này."
```

---

## Multi-sheet Excel

Phải detect đúng sheet.

---

## Missing Values

Không tự đổi thành zero.

---

## Duplicate Rows

Detect chính xác.

---

## Duplicate IDs

Phân biệt duplicate row và duplicate business key.

---

## Numeric Column Stored as String

Parse đúng khi an toàn.

---

## Invalid Numeric

Không crash.

---

## Date Parsing

Hỗ trợ đúng format.

---

## Ambiguous Date

Không parse sai âm thầm.

---

## Group Analysis

Seller → GMV.

---

## Rate Calculation

Mẫu số chính xác.

---

## KPI

Target vs Actual.

---

## Trend

Time ordering đúng.

---

## Missing Period

Detect.

---

## Correlation

Tính đúng.

Không gọi causation.

---

## Outlier

Detect nhưng không auto-delete.

---

## Small Sample

Warning.

---

## Chart Selection

Time series → line.

Category ranking → bar.

---

## Insight Evidence

Mọi high-priority insight có metric hỗ trợ.

---

## Forecast With Enough Data

Train + validation + forecast.

---

## Forecast With Insufficient Data

Return:

```text
INSUFFICIENT_FORECAST_HISTORY
```

---

## Baseline Comparison

Advanced model phải compare baseline.

---

## Data Leakage

Detect feature leakage.

---

## Prediction Target Missing

Không invent target.

---

## Different Units

Không cộng trực tiếp.

---

## Partial Analysis

Một column lỗi không làm mất toàn bộ kết quả nếu phần khác dùng được.

---

## Large Dataset

Không gửi toàn bộ rows vào LLM.

---

## Sample Handling

Sample chỉ dùng understanding.

Final metric dùng full data.

---

## Task Integration

Data → identified cases → TaskManager.

---

## Planner Integration

Progress → Planner.

---

## Office Admin Integration

KPI → Office workflow.

---

## Visualization Failure

Analysis vẫn usable.

---

# Acceptance Criteria

Data Analyst hoàn chỉnh khi có thể:

1. Đọc Excel.
2. Đọc CSV.
3. Hiểu nhiều sheet.
4. Detect schema.
5. Detect data types.
6. Detect semantic column roles.
7. Profile dataset.
8. Detect missing values.
9. Detect duplicates.
10. Detect invalid values.
11. Làm sạch dữ liệu an toàn.
12. Không overwrite raw data.
13. Track transformations.
14. Filter.
15. Group.
16. Aggregate.
17. Pivot khi cần.
18. Tính descriptive statistics.
19. Tính KPI.
20. Tính rate đúng denominator.
21. Phân tích theo nhóm.
22. Phân tích time series.
23. Phát hiện trend.
24. Phân tích distribution.
25. Tính correlation.
26. Không nhầm correlation với causation.
27. Detect outlier.
28. Detect anomaly.
29. Chọn chart phù hợp.
30. Không invent chart data.
31. Tạo insight có evidence.
32. Xếp hạng insight.
33. Phân biệt fact và inference.
34. Phân biệt inference và prediction.
35. Kiểm tra forecast readiness.
36. Không forecast khi không đủ data.
37. Có baseline model.
38. Có validation.
39. Có forecast metrics.
40. Có prediction interval khi khả dụng.
41. Detect data leakage.
42. Hỗ trợ scenario analysis.
43. Giữ units/currencies.
44. Hỗ trợ timezone/date đúng.
45. Detect small sample.
46. Hỗ trợ partial analysis.
47. Delegate Task Manager.
48. Delegate Planner.
49. Delegate Calendar.
50. Delegate Reminder.
51. Delegate Office Admin.
52. Kết nối Document Analyst.
53. Dùng deterministic code cho calculation.
54. Dùng LLM cho semantic reasoning.
55. Không dùng sample thay full dataset.
56. Không tự action dựa trên insight.
57. Có reproducibility.
58. Có dataset versioning.
59. Có observability.
60. Có result validation trước Deliver.

---

# Final Rule

Data Analyst không chỉ phải làm:

```text
Excel
→ Chart
```

Nó phải hoạt động theo:

```text
User Question
      ↓
Dataset Validation
      ↓
Schema Understanding
      ↓
Data Profiling
      ↓
Quality Assessment
      ↓
Analysis Planning
      ↓
Cleaning / Transformation
      ↓
Deterministic Computation
      ↓
Statistical Analysis
      ↓
Pattern / Trend / Anomaly Detection
      ↓
Visualization
      ↓
Evidence-backed Insights
      ↓
Forecast / Prediction if Valid
      ↓
Uncertainty / Limitations
      ↓
Recommendations
      ↓
Task / Planner / Office / Calendar / Reminder
```

Và luôn tuân thủ:

```text
RAW DATA
≠
INSIGHT
```

```text
OBSERVATION
≠
CAUSATION
```

```text
CORRELATION
≠
CAUSATION
```

```text
ESTIMATE
≠
FACT
```

```text
PREDICTION
≠
CERTAINTY
```

```text
NO DATA
→ NO INSIGHT CLAIM
```

```text
INSUFFICIENT HISTORY
→ NO FAKE FORECAST
```

```text
LLM
≠
CALCULATOR
```

```text
SAMPLE
≠
FULL DATASET
```

Mục tiêu cuối cùng:

**Data Analyst phải giúp TamCam AI chuyển dữ liệu thô thành quyết định: hiểu đúng cấu trúc dữ liệu, tính toán chính xác, phát hiện vấn đề và xu hướng, tạo biểu đồ có ý nghĩa, rút insight có bằng chứng, dự đoán có kiểm chứng và kết nối kết quả phân tích với các skill khác để người dùng có thể hành động trên dữ liệu thay vì chỉ xem các con số.**