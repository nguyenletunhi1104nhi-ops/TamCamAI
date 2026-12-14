"""Defense-in-depth context limits before routing or calling a provider.

Retrieval/ranking happens in the shared JS selector. This boundary only enforces
the allowlist and size limits; it never imports arbitrary profile or DB fields.
"""
import json
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from .task_state import task_status
from .history_selection import select_history

LIMIT_BYTES = 18000


def text(value, limit):
    return str(value or "")[:limit]


def memory_value(item):
    raw = item.get("value") or {}
    value = {key: text(raw[key], 32) for key in ("startTime", "endTime", "preferredTime") if raw.get(key)}
    if isinstance(raw.get("days"), list):
        value["days"] = [text(day, 12) for day in raw["days"][:7]]
    return value


def compact_task(task):
    fields = {key: text(task.get(key), size) for key, size in {
        "id": 128, "title": 160, "description": 400, "deadline": 40, "startDate": 40,
        "endDate": 40, "startTime": 5, "endTime": 5, "priority": 32, "category": 40,
        "completedAt": 40, "taskId": 128, "timezone": 80, "repeat": 20,
    }.items()}
    fields.update(status=task_status(task), completed=task_status(task) == "completed", allDay=task.get("allDay") is True)
    checklist = task.get("checklist") or task.get("suggestedSteps") or []
    fields["checklist"] = [{"id": text(item.get("id"), 80), "title": text(item.get("title"), 120), "completed": item.get("completed") is True}
                           if isinstance(item, dict) else {"title": text(item, 120), "completed": False}
                           for item in checklist[:8]]
    fields["durationMinutes"] = max(0, min(1440, task.get("durationMinutes", 0))) if isinstance(task.get("durationMinutes"), (int, float)) else 0
    return fields


def bound_chat_request(request, user_id):
    owned = lambda item: isinstance(item, dict) and item.get("userId", user_id) == user_id
    raw_tasks = [item for item in request.tasks if owned(item)]
    request.message = text(request.message, 4000)
    request.tasks = [compact_task(item) for item in request.tasks if owned(item)][:12]
    request.documents = [{"id": text(item.get("id"), 128), "fileName": text(item.get("fileName"), 160),
                          "documentType": text(item.get("documentType"), 50)}
                         for item in request.documents if owned(item)][:3]
    request.history = [{"role": item["role"], "content": text(item.get("content"), 500)}
                       for item in select_history(request.message, request.history)]
    request.relevantContext = [{key: item[key] for key in ("fileName", "citationId", "page", "lineStart", "retrievalSource", "documentId", "chunkId", "sourceHash", "documentType", "heading") if key in item}
                              | {"text": text(item.get("text") or item.get("content"), 1000)}
                              for item in request.relevantContext[:6] if isinstance(item, dict)]
    bundle = request.contextBundle or {}
    zone = text(bundle.get("timezone") or "Asia/Ho_Chi_Minh", 80)
    try:
        ZoneInfo(zone)
    except (ValueError, ZoneInfoNotFoundError):
        zone = "Asia/Ho_Chi_Minh"
    summary = bundle.get("taskSummary") or (bundle.get("taskContext") or {}).get("summary") or {}
    safe_summary = {key: max(0, int(value)) for key, value in summary.items()
                    if key in ("total", "active", "completed", "cancelled", "overdue", "unscheduled") and isinstance(value, (int, float))}
    # Direct callers also get aggregate counts before the context cap, never count the subset as the whole account.
    if not safe_summary and raw_tasks:
        active = [item for item in raw_tasks if task_status(item) not in ("completed", "cancelled")]
        safe_summary = {"total": len(raw_tasks), "active": len(active), "completed": sum(task_status(item) == "completed" for item in raw_tasks),
                        "cancelled": sum(task_status(item) == "cancelled" for item in raw_tasks)}
    events = [compact_task(item) for item in (bundle.get("calendarContext") or {}).get("events", []) if owned(item)][:12]
    safe_query = None  # Browser business queries are answered locally; client text is not server authority.
    request.contextBundle = {"timezone": zone, "taskSummary": safe_summary, "calendarContext": {"events": events}, "businessQuery": safe_query}
    request.persistentMemory = [{"type": text(item.get("type"), 30), "key": text(item.get("key"), 80),
                                 "summary": text(item.get("summary"), 300), "source": item.get("source"), "value": memory_value(item)}
                                for item in request.persistentMemory if isinstance(item, dict)
                                and item.get("source") in ("user_explicit", "user_confirmed") and item.get("allowAiContext") is not False][:6]
    request.userProfile = {}
    request.conversationSummary = None
    request.feedbackMemory = ""
    request.qLearningPolicy = text(request.qLearningPolicy, 800)
    request.retrievalStatus = {key: (request.retrievalStatus or {}).get(key) for key in ("retrievalMode", "evidenceSufficient", "semanticAvailable")}
    def size():
        return len(json.dumps({key: getattr(request, key) for key in ("tasks", "documents", "history", "relevantContext", "persistentMemory", "contextBundle")}, ensure_ascii=False).encode("utf-8"))
    for items in (request.history, request.persistentMemory, request.documents, request.relevantContext, events, request.tasks):
        while items and size() > LIMIT_BYTES:
            if items is request.history:
                if len(items) <= 2:
                    break
                items.pop(0)
            else:
                items.pop()
    if size() > LIMIT_BYTES:
        request.contextBundle["businessQuery"] = None
    return request
