"""Preserve a single explicit calendar slot before general study planning."""
import re
from datetime import date

from .text import normalize_text


def parse_explicit_calendar_slot(message: str):
    normalized = normalize_text(message)
    if not re.search(r"\b(?:tao|them|dat|sap) lich\b", normalized):
        return None
    if re.search(r"\b(?:moi ngay|hang ngay|moi tuan|hang tuan|lap lai)\b", normalized):
        return None
    dates = re.findall(r"\b(\d{4}-\d{2}-\d{2}|\d{1,2}/\d{1,2}/\d{4})\b", normalized)
    slot = re.search(r"\btu\s+(\d{1,2})[:h](\d{2})\s*(?:den|toi|-)\s*(\d{1,2})[:h](\d{2})\b", normalized)
    if len(dates) != 1 or not slot:
        return None
    try:
        raw_date = dates[0]
        if "/" in raw_date:
            day, month, year = map(int, raw_date.split("/"))
            day_value = date(year, month, day)
        else:
            day_value = date.fromisoformat(raw_date)
        start_hour, start_minute, end_hour, end_minute = map(int, slot.groups())
        if not (0 <= start_hour < 24 and 0 <= end_hour < 24 and 0 <= start_minute < 60 and 0 <= end_minute < 60):
            raise ValueError("Invalid clock")
        duration = (end_hour * 60 + end_minute) - (start_hour * 60 + start_minute)
        if not 5 <= duration <= 16 * 60:
            raise ValueError("Invalid duration")
    except ValueError:
        return {"error": "Ngày hoặc khung giờ chưa hợp lệ. Bạn kiểm tra lại ngày, giờ bắt đầu và giờ kết thúc giúp mình nhé."}

    title = re.sub(r"^(?:tạo|tao|thêm|them|đặt|dat|sắp|sap)\s+lịch\s+", "", message.strip(), flags=re.I)
    title = re.split(r"\s+(?:ngày|ngay)\b|\s+(?:từ|tu)\s+\d", title, maxsplit=1, flags=re.I)[0].strip()
    return {"draft": {
        "title": title[:90] or "Lịch mới",
        "description": message,
        "startDate": day_value.isoformat(), "deadline": day_value.isoformat(), "endDate": day_value.isoformat(),
        "startTime": f"{start_hour:02d}:{start_minute:02d}", "endTime": f"{end_hour:02d}:{end_minute:02d}",
        "timezone": "Asia/Ho_Chi_Minh", "category": "Calendar", "type": "Task",
        "priority": "Trung bình", "reminder": "Trước 30 phút", "status": "To do", "completed": False,
    }}
