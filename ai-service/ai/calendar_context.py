"""Read bounded real calendar/task context as conflict constraints, never write events."""
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from .task_state import task_status


def context_zone(context):
    try:
        return ZoneInfo(context.get("timezone") or "Asia/Ho_Chi_Minh")
    except (ValueError, ZoneInfoNotFoundError):
        return ZoneInfo("Asia/Ho_Chi_Minh")


def calendar_busy_blocks(context):
    events = (context.get("serverCalendarContext") or {}).get("events") or []
    tasks = context.get("relevantTasks") or []
    blocks = []
    for item in [*events, *tasks]:
        if task_status(item) == "cancelled":
            continue
        try:
            zone = ZoneInfo(item.get("timezone") or str(context_zone(context)))
            first = date.fromisoformat(item.get("startDate") or "")
            last = date.fromisoformat(item.get("endDate") or str(first))
            if item.get("allDay"):
                start = datetime.combine(first, time.min, zone)
                end = datetime.combine(last + timedelta(days=1), time.min, zone)
            elif item.get("startTime") and item.get("endTime"):
                start = datetime.combine(first, time.fromisoformat(item["startTime"]), zone)
                end = datetime.combine(last, time.fromisoformat(item["endTime"]), zone)
            else:
                continue  # Do not invent a busy duration.
            if end > start:
                blocks.append({"label": item.get("title") or "Lịch đã có", "start": start.isoformat(), "end": end.isoformat()})
        except (ValueError, TypeError, ZoneInfoNotFoundError):
            continue
    return blocks
