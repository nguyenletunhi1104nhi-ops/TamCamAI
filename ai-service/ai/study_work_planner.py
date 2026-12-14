from datetime import datetime, timedelta
import re

from .calendar_context import calendar_busy_blocks, context_zone
from .action_validator import validate_calendar_plan
from .text import normalize_text
from .time_parser import add_minutes, iso_at, next_week_start, parse_clock


DOMAIN_KEYWORDS = {
    "study": ["hoc", "on thi", "ielts", "toeic", "mon", "bai tap", "assignment", "thi"],
    "work": ["bao cao", "kpi", "hop", "cong viec", "van phong", "nhan vien", "deadline"],
    "project": ["project", "du an", "do an", "san pham", "web", "app"],
    "routine": ["moi ngay", "hang ngay", "hang tuan", "routine", "thoi quen"],
}


def build_study_work_plan(context: dict) -> dict:
    normalized = context.get("normalizedMessage") or normalize_text(context.get("message"))
    week_start = next_week_start(datetime.now(context_zone(context)))
    domain = _detect_domain(normalized, context)
    planning_mode = _detect_planning_mode(normalized, context)
    goal = _detect_goal(normalized, domain)
    default_start_time = parse_clock(normalized) or _default_start_time(domain, context)
    base_tasks = _normalize_tasks(context, normalized, domain, goal, default_start_time)
    hard_busy_blocks = _extract_busy_blocks(normalized, week_start, context) + calendar_busy_blocks(context)
    available_minutes = _estimate_available_minutes(normalized, week_start, hard_busy_blocks)

    schedule = []
    events = []
    suggested_tasks = []
    cursor_day = 0
    for index, task in enumerate(base_tasks):
        day = (week_start + timedelta(days=cursor_day)).date()
        start_time = task.get("startTime") or default_start_time
        start = iso_at(day, start_time, context_zone(context))
        end = add_minutes(start, task["durationMinutes"])
        repeat = task.get("repeat") or "none"
        recurrence = None
        if repeat == "daily":
            recurrence = {"frequency": "DAILY", "interval": 1}
        elif repeat == "weekly":
            recurrence = {"frequency": "WEEKLY", "interval": 1}

        event = {
            "title": task["title"],
            "description": task["description"],
            "start": start,
            "end": end,
            "timezone": str(context_zone(context)),
            "recurrence": recurrence,
            "reminders": [{"method": "popup", "minutes": 30}],
            "status": "draft",
            "source": "study-work-planner",
        }
        events.append(event)
        schedule.append(
            {
                "date": str(day),
                "startTime": start_time,
                "endTime": end[11:16],
                "title": task["title"],
                "priority": task["priority"],
                "status": "draft",
            }
        )
        suggested_tasks.append(
            {
                **task,
                "deadline": str(day),
                "date": str(day),
                "endTime": end[11:16],
                "category": _category_from_domain(domain),
                "taskType": _category_from_domain(domain),
                "status": "To do",
                "source": "study-work-planner",
            }
        )
        if repeat != "daily":
            cursor_day = min(cursor_day + 1, 6)

    validation = validate_calendar_plan(events, hard_busy_blocks)
    required_minutes = sum(task["durationMinutes"] for task in base_tasks)
    feasibility = _build_feasibility(required_minutes, available_minutes, validation)

    warnings = []
    warnings.append({'type':'HEURISTIC_DRAFT', 'message':
        'Đây là lịch nháp theo heuristic, chưa tối ưu toàn cục; chưa xác minh đầy đủ deadline, phụ thuộc, giờ nghỉ và khả năng hoàn thành.'})
    if any(not task.get('durationMinutes') and not task.get('estimatedDurationMinutes') for task in context.get('relevantTasks') or []):
        warnings.append({'type':'DURATION_ASSUMPTION', 'message':
            'Có công việc chưa có thời lượng; bản nháp đang dùng thời lượng mặc định và cần bạn chỉnh trước khi xác nhận.'})
    if not hard_busy_blocks:
        warnings.append(
            {
                "type": "AVAILABILITY_ASSUMPTION",
                "message": "Chua co lich ban thuc te, ke hoach dang dua tren gia dinh gio ranh hop ly.",
            }
        )
    if feasibility["deadlineRisk"] in ["HIGH", "CRITICAL"]:
        warnings.append(
            {
                "type": "CAPACITY_RISK",
                "message": "Khoi luong viec co the vuot qua thoi gian kha dung. Nen giam scope hoac them thoi gian.",
            }
        )

    return {
        "skill": "study-work-planner",
        "domain": domain,
        "planningMode": planning_mode,
        "goal": goal,
        "weekStart": str(week_start.date()),
        "timezone": str(context_zone(context)),
        "events": events,
        "suggestedTasks": suggested_tasks,
        "schedule": schedule,
        "constraints": {
            "hardConstraints": [block["label"] for block in hard_busy_blocks],
            "softConstraints": _soft_constraints(domain),
            "hardBusyBlocks": hard_busy_blocks,
        },
        "warnings": warnings,
        "feasibility": feasibility,
        "validation": validation,
        "requiredMinutes": required_minutes,
        "availableMinutes": available_minutes,
        "requiresConfirmation": True,
    }


def _detect_domain(normalized: str, context: dict) -> str:
    if _has_any(normalized, DOMAIN_KEYWORDS["routine"]):
        return "routine"
    for domain in ["study", "work", "project"]:
        if _has_any(normalized, DOMAIN_KEYWORDS[domain]):
            return domain
    tasks = context.get("relevantTasks") or []
    if any("study" in normalize_text(task.get("category") or "") for task in tasks):
        return "study"
    return "work"


def _detect_planning_mode(normalized: str, context: dict) -> str:
    if _has_any(normalized, ["moi ngay", "hang ngay", "hang tuan"]):
        return "routine"
    if _has_any(normalized, ["tre", "chua lam", "doi lich", "sap lai"]):
        return "recovery"
    if context.get("relevantTasks"):
        return "task_scheduling"
    if _has_any(normalized, ["deadline", "truoc", "nop", "thi sau"]):
        return "deadline"
    if _has_any(normalized, ["gio ranh", "thoi gian ranh", "tim gio"]):
        return "free_time"
    return "goal"


def _detect_goal(normalized: str, domain: str) -> str:
    if "ielts" in normalized:
        return "On IELTS"
    if "bao cao" in normalized:
        return "Hoan thanh bao cao"
    if "kpi" in normalized:
        return "Xu ly KPI"
    if "project" in normalized or "du an" in normalized:
        return "Hoan thanh project"
    if domain == "routine":
        return "Xay dung routine"
    if domain == "study":
        return "Sap xep lich hoc"
    return "Sap xep cong viec"


def _normalize_tasks(context: dict, normalized: str, domain: str, goal: str, start_time: str) -> list[dict]:
    relevant_tasks = context.get("relevantTasks") or []
    if relevant_tasks:
        return [_task_from_existing(task, domain, start_time) for task in relevant_tasks[:8]]

    if domain == "routine":
        return [
            _task(
                "Duy tri routine hang ngay",
                "Thuc hien viec lap lai theo lich da chon, co nhac truoc de tranh quen.",
                ["Kiem tra khung gio phu hop.", "Dat nhac nho lap lai.", "Theo doi 3 ngay dau de dieu chinh."],
                30,
                "Trung binh",
                start_time,
                "daily",
            )
        ]

    subjects = _extract_subjects(normalized)
    if subjects:
        return [
            _task(
                f"Hoc {subject}",
                f"Phien hoc tap trung cho {subject}, chia thanh noi dung chinh, bai tap va on lai.",
                ["Xac dinh muc tieu cua phien hoc.", "Hoc noi dung chinh.", "Lam bai tap/on lai va ghi loi sai."],
                60,
                "Cao" if index < 2 else "Trung binh",
                start_time,
                "weekly",
            )
            for index, subject in enumerate(subjects[:6])
        ]

    if domain == "work":
        return [
            _task(
                goal,
                "Chia cong viec thanh cac buoc co the lam duoc va dua vao lich nhap de xac nhan.",
                ["Lam ro dau ra can nop.", "Thu thap du lieu/tai lieu lien quan.", "Xu ly phan quan trong nhat.", "Review va gui ket qua."],
                90,
                "Cao",
                start_time,
                "none",
            )
        ]

    return [
        _task(
            goal,
            "Lap ke hoach nhap cho muc tieu nay, co the chinh lai truoc khi tao task/calendar.",
            ["Xac dinh muc tieu cu the.", "Chia thanh cac buoc nho.", "Lam buoc uu tien cao truoc.", "Review tien do."],
            60,
            "Trung binh",
            start_time,
            "none",
        )
    ]


def _task_from_existing(task: dict, domain: str, start_time: str) -> dict:
    title = str(task.get("title") or "Cong viec").strip()[:80]
    description = str(task.get("description") or "Task dang active trong TamCam AI.").strip()
    priority = task.get("priority") or task.get("necessity") or "Trung binh"
    return _task(
        title,
        description,
        task.get("checklist") or ["Xac dinh viec can lam.", "Thuc hien phan quan trong.", "Review ket qua."],
        int(task.get("durationMinutes") or task.get("estimatedDurationMinutes") or 60),
        priority,
        task.get("startTime") or start_time,
        task.get("repeat") or "none",
    )


def _task(title: str, description: str, checklist: list[str], duration: int, priority: str, start_time: str, repeat: str) -> dict:
    return {
        "title": title,
        "description": description,
        "checklist": checklist,
        "durationMinutes": max(15, min(int(duration or 60), 180)),
        "priority": priority,
        "startTime": start_time,
        "repeat": repeat,
    }


def _extract_subjects(normalized: str) -> list[str]:
    aliases = {
        "toan": "Toan",
        "anh": "Tieng Anh",
        "python": "Python",
        "sql": "SQL",
        "database": "Database",
        "machine learning": "Machine Learning",
        "ielts": "IELTS",
    }
    subjects = []
    for token, label in aliases.items():
        if token in normalized and label not in subjects:
            subjects.append(label)
    match = re.search(r"hoc\s+(.+?)(?:\s+trong|\s+tu|\s+vao|$)", normalized)
    if match:
        raw = re.split(r",| va | voi |/", match.group(1))
        for item in raw:
            item = item.strip()
            if 2 <= len(item) <= 30:
                label = item.title()
                if label not in subjects:
                    subjects.append(label)
    return subjects


def _extract_busy_blocks(normalized: str, week_start, context: dict | None = None) -> list[dict]:
    blocks = []
    if "di lam" in normalized or "gio lam" in normalized:
        for weekday in range(0, 5):
            day = (week_start + timedelta(days=weekday)).date()
            blocks.append({"label": "Gio lam viec", "start": iso_at(day, "08:00"), "end": iso_at(day, "17:00")})
    for memory in _memory_items(context or {}, "routine", "work_schedule"):
        value = memory.get("value") or {}
        days = value.get("days") or []
        start_time = value.get("startTime") or "08:00"
        end_time = value.get("endTime") or "17:00"
        for weekday in _weekday_indexes(days):
            day = (week_start + timedelta(days=weekday)).date()
            block = {
                "label": "Gio lam viec da ghi nho",
                "start": iso_at(day, start_time),
                "end": iso_at(day, end_time),
            }
            if block not in blocks:
                blocks.append(block)
    return blocks


def _estimate_available_minutes(normalized: str, week_start, hard_busy_blocks: list[dict]) -> int:
    if "moi toi" in normalized or "buoi toi" in normalized:
        return 7 * 120
    if hard_busy_blocks:
        return 5 * 180 + 2 * 240
    return 7 * 120


def _build_feasibility(required_minutes: int, available_minutes: int, validation: dict) -> dict:
    if available_minutes <= 0:
        score = 0.0
    else:
        capacity_score = min(1.0, available_minutes / max(required_minutes, 1))
        conflict_penalty = 0.35 if not validation.get("valid") else 0
        score = max(0.0, min(0.95, capacity_score - conflict_penalty))
    if score >= 0.85:
        risk = "LOW"
    elif score >= 0.7:
        risk = "MEDIUM"
    elif score >= 0.45:
        risk = "HIGH"
    else:
        risk = "CRITICAL"
    return {
        "feasibilityScore": round(score, 2),
        "deadlineRisk": risk,
        "requiredMinutes": required_minutes,
        "availableMinutes": available_minutes,
        "conflictCount": validation.get("conflictCount", 0),
        "hardConstraintViolations": validation.get("hardConstraintViolations") or [],
        "evaluationMethod": "heuristic-capacity-with-assumed-availability; not calibrated probability",
        "workloadBalanceScore": None,
        "restQualityScore": None,
    }


def _default_start_time(domain: str, context: dict | None = None) -> str:
    for memory in _memory_items(context or {}, "preference", "study_time_preference"):
        preferred_time = (memory.get("value") or {}).get("preferredTime")
        if preferred_time == "morning":
            return "08:00"
        if preferred_time == "afternoon":
            return "14:00"
        if preferred_time == "evening":
            return "20:00"
    return "20:00" if domain in ["study", "project"] else "09:00"


def _category_from_domain(domain: str) -> str:
    if domain == "study":
        return "Study"
    if domain == "routine":
        return "Personal"
    return "Work"


def _soft_constraints(domain: str) -> list[str]:
    if domain == "study":
        return ["Xen ke hoc ly thuyet va thuc hanh.", "Giu block hoc vua du de khong qua tai."]
    if domain == "work":
        return ["Uu tien dau ra co deadline gan.", "Gom viec nho vao mot block de giam doi ngu canh."]
    return ["Giu buffer cho viec phat sinh.", "Khong lap day 100% thoi gian trong."]


def _has_any(text: str, tokens: list[str]) -> bool:
    return any(token in text for token in tokens)


def _memory_items(context: dict, memory_type: str, key: str | None = None) -> list[dict]:
    memory_context = context.get("userMemoryContext") or {}
    memories = memory_context.get("memories") or context.get("persistentMemory") or []
    return [
        memory
        for memory in memories
        if memory.get("type") == memory_type and (key is None or memory.get("key") == key)
    ]


def _weekday_indexes(days: list[str]) -> list[int]:
    mapping = {
        "monday": 0,
        "tuesday": 1,
        "wednesday": 2,
        "thursday": 3,
        "friday": 4,
        "saturday": 5,
        "sunday": 6,
    }
    return [mapping[day] for day in days if day in mapping]
