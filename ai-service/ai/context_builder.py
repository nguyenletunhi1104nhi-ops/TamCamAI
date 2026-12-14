from .task_state import is_task_active
from .text import compact_text, normalize_text


def build_context(payload: dict) -> dict:
    message = payload.get("message") or ""
    normalized_message = normalize_text(message)
    history = payload.get("history") or []
    tasks = payload.get("tasks") or []
    documents = payload.get("documents") or []
    summary = payload.get("conversationSummary") or {}
    context_bundle = payload.get("contextBundle") or {}
    memory_context = (
        context_bundle.get("userMemoryContext")
        if isinstance(context_bundle, dict)
        else {}
    ) or {}
    persistent_memory = payload.get("persistentMemory") or memory_context.get("memories") or []
    server_task_context = (
        context_bundle.get("taskContext")
        if isinstance(context_bundle, dict)
        else {}
    ) or {}
    server_calendar_context = (
        context_bundle.get("calendarContext")
        if isinstance(context_bundle, dict)
        else {}
    ) or {}

    relevant_tasks = [
        task
        for task in tasks
        if is_task_active(task) and _is_relevant_task(normalized_message, task)
    ][:20]

    relevant_documents = [
        {
            "fileName": doc.get("fileName") or doc.get("file") or "Tai lieu",
            "preview": compact_text(
                doc.get("textPreview") or doc.get("text") or doc.get("summary") or "",
                1000,
            ),
            "analysisSource": doc.get("analysisSource") or doc.get("source") or "",
        }
        for doc in documents[:5]
    ]

    return {
        "message": message,
        "normalizedMessage": normalized_message,
        "conversationId": payload.get("conversationId") or "",
        "userId": payload.get("userId") or "",
        "recentMessages": history[-8:],
        "relevantTasks": relevant_tasks,
        "relevantDocuments": relevant_documents,
        "conversationSummary": summary,
        "feedbackMemory": payload.get("feedbackMemory") or "",
        "qLearningPolicy": payload.get("qLearningPolicy") or "",
        "userProfile": payload.get("userProfile") or {},
        "contextBundle": context_bundle,
        "persistentMemory": persistent_memory[:10],
        "userMemoryContext": memory_context,
        "serverTaskContext": server_task_context,
        "serverCalendarContext": server_calendar_context,
        "currentDateTime": (
            context_bundle.get("currentDateTime")
            if isinstance(context_bundle, dict)
            else payload.get("currentDateTime")
        )
        or payload.get("currentDateTime")
        or "",
        "timezone": (
            context_bundle.get("timezone")
            if isinstance(context_bundle, dict)
            else payload.get("timezone")
        )
        or payload.get("timezone")
        or "Asia/Ho_Chi_Minh",
    }


def _is_relevant_task(normalized_message: str, task: dict) -> bool:
    title = normalize_text(task.get("title") or "")
    category = normalize_text(task.get("category") or task.get("type") or "")
    if "ielts" in normalized_message:
        return "ielts" in title or "study" in category or "hoc" in title
    return True
