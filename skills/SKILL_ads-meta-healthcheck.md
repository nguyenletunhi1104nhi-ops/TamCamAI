---
name: ads-meta-healthcheck
description: "Khám sức khỏe tài khoản Meta Ads và trả về điểm 0–100 kèm kế hoạch hành động đã ưu tiên. Dùng khi người dùng muốn check tài khoản quảng cáo, account health, sao ROAS tụt, creative fatigue, audience overlap, CPM cao bất thường, tần suất quá cao, hoặc gõ /ads-meta trước khi đổi ngân sách. Chạy bộ kiểm tra toàn diện (186 điểm gom thành 6 nhóm), phát hiện fatigue, overlap, bất thường CPM và vi phạm tần suất, rồi ưu tiên việc cần sửa theo tác động."
allowed-tools: Read Write Glob
metadata:
  author: hpteam
  version: "1.0"
---

# Ads Meta Health Check

## When to Use This Skill

Use this skill when you need to:
- Kiểm tra sức khỏe tài khoản Meta Ads TRƯỚC khi tăng/giảm ngân sách hay scale
- Truy nguyên vì sao ROAS/CPA đang xấu đi
- Phát hiện creative fatigue, audience overlap, CPM tăng bất thường, vi phạm tần suất
- Chạy audit định kỳ hằng tuần; hoặc khi người dùng gõ `/ads-meta`

**DO NOT** use this skill để chấm một mẫu creative (dùng `/ads-score`), để trinh sát đối thủ (dùng `/spy`), hay để sản xuất copy thay thế (dùng `/bulk-creative`). Skill này chỉ chẩn đoán và khuyến nghị — KHÔNG tự thay đổi tài khoản.

---

## Core Principle

ĐỪNG ĐỔ THÊM NGÂN SÁCH VÀO MỘT CẤU TRÚC ĐANG RÒ RỈ — CHẨN ĐOÁN TRƯỚC, SCALE SAU.

---

## Scoring Quick Reference

| Nhóm kiểm tra | Trọng số | Bắt vấn đề gì |
|---------------|----------|----------------|
| Creative fatigue | 25% | Frequency↑ + CTR↓, creative >21 ngày, chi tiêu dồn ad cũ |
| Audience overlap | 20% | Adset nhắm trùng, lookalike/interest chồng nhau |
| Frequency & delivery | 15% | Freq >3 (prospecting)/>7 (remarketing), kẹt learning |
| CPM bất thường | 15% | CPM lệch >30%, CPA/ROAS xấu khi spend tăng |
| Placement & cấu trúc | 15% | Placement ngốn tiền, quá nhiều adset nhỏ |
| Tracking & nền tảng | 10% | Pixel/CAPI, sự kiện chuyển đổi, mismatch dữ liệu |

```
Điểm tổng = Σ(điểm_nhóm × trọng_số)
90–100 Xuất sắc | 75–89 Khỏe | 60–74 Cần chú ý | 40–59 Rủi ro | 0–39 Nguy hiểm
```

---

## Phase 1: Gather Data

Cần dữ liệu campaign/adset/ad ở mức tài khoản, theo thứ tự:
1. **Meta Ads connector / Ads API** — spend, impressions, reach, frequency, CPM, CTR, ROAS/CPA, ngày bắt đầu creative, định nghĩa audience.
2. **Export thủ công** — xin CSV từ Ads Manager (mức Ad + Adset; các cột trên). Đọc bằng công cụ bảng.
3. Thiếu chỉ số cho nhóm nào → đánh dấu "không đủ dữ liệu" cho nhóm đó.

**GATE: Không sang Phase 2 nếu không có dữ liệu tối thiểu spend + frequency + CTR + CPM.**

---

## Phase 2: Run 6 Check Groups

Chấm mỗi nhóm 0–100 theo bảng Quick Reference. Với mỗi nhóm, ghi lại bằng chứng số liệu cụ thể (ví dụ: "CTR creative X giảm 34% sau 24 ngày"). Nhóm nào "không đủ dữ liệu" thì loại khỏi trọng số và nêu rõ, thay vì chấm bừa.

**GATE: Mỗi điểm nhóm phải kèm bằng chứng số liệu; suy đoán phải ghi rõ là suy đoán.**

---

## Phase 3: Score & Prioritize

Tính điểm tổng có trọng số. Sắp xếp mọi vấn đề theo **tác động × độ dễ sửa** để người dùng biết làm gì trước.

**GATE: Danh sách ưu tiên phải xếp theo tác động, không liệt kê ngẫu nhiên.**

---

## Phase 4: Deliver

```
# HEALTH CHECK TÀI KHOẢN META — <ngày>
## Điểm tổng: NN/100  (<xếp loại>)

## Điểm theo nhóm
| Nhóm | Điểm | Vấn đề chính |

## 🔴 Ưu tiên ngay (tác động cao)
1. <vấn đề> — vì sao — làm gì cụ thể

## 🟡 Nên xử lý tuần này
## 🟢 Ổn / theo dõi

## Việc KHÔNG nên làm lúc này
- (VD: đừng tăng ngân sách campaign X đang fatigue)
```

Kết thúc: gợi ý `/ads-score` (chấm creative để giải quyết fatigue) và `/bulk-creative` (thay ad đã mỏi).

---

## Anti-Patterns

- **Tự ý thay đổi tài khoản** thay người dùng — chỉ khuyến nghị, để họ bấm nút.
- **Chấm điểm khi thiếu dữ liệu** rồi trình bày như chắc chắn.
- **Đưa 50 việc phải sửa** mà không nói cái nào quan trọng nhất.

---

## Recovery

- **Không truy cập được API:** hướng dẫn export CSV mức Ad + Adset với các cột cần.
- **File export thiếu cột:** chấm các nhóm đủ dữ liệu, nêu rõ nhóm phải bỏ qua.
- **Tài khoản quá nhỏ (ít data):** hạ độ tin cậy, tập trung vào tín hiệu rõ nhất (freq, CTR).
