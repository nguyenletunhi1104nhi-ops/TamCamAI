from .text import normalize_text


def detect_intents(context: dict) -> dict:
    normalized = context.get("normalizedMessage") or normalize_text(context.get("message"))
    intents = []
    verification_question = any(
        token in normalized
        for token in [
            "da tao",
            "da them",
            "da luu",
            "da cap nhat",
            "thanh cong chua",
            "kiem tra lai",
        ]
    )

    if any(token in normalized for token in ["xem lich", "kiem tra lich", "lich tuan"]):
        intents.append("LIST_CALENDAR_EVENTS")
    if verification_question:
        intents.append("VERIFY_EXECUTION")
    if any(
        token in normalized
        for token in [
            "tao task",
            "tao nhiem vu",
            "tao cong viec",
            "them task",
            "them cong viec",
        ]
    ) and not verification_question:
        intents.append("CREATE_TASK_DRAFT")
    if any(
        token in normalized
        for token in [
            "checklist",
            "chia nho",
            "phan ra",
            "cac buoc",
            "subtask",
        ]
    ):
        intents.append("GENERATE_CHECKLIST")
    if any(
        token in normalized
        for token in [
            "task nao",
            "viec nao",
            "cong viec nao",
            "uu tien",
            "quan trong nhat",
            "lam gi truoc",
            "nen lam gi",
        ]
    ):
        intents.append("TASK_OVERVIEW")
    if any(token in normalized for token in ["tien do", "lam toi dau", "xong bao nhieu"]):
        intents.append("TASK_PROGRESS")
    if any(token in normalized for token in ["hoan thanh", "lam xong", "da xong"]):
        intents.append("COMPLETE_TASK")
    if any(token in normalized for token in ["xoa task", "xoa cong viec", "huy task"]):
        intents.append("DELETE_TASK")
    if any(token in normalized for token in ["sua task", "cap nhat task", "doi deadline"]):
        intents.append("UPDATE_TASK")
    if any(token in normalized for token in ["gio ranh", "thoi gian ranh", "sap xep", "phan bo"]):
        intents.append("FIND_FREE_TIME")
    if "ielts" in normalized and any(
        token in normalized
        for token in ["sap xep", "lich", "hoc", "on", "4 ky nang", "reading", "writing"]
    ):
        intents.append("CREATE_STUDY_PLAN")
    if any(
        token in normalized
        for token in [
            "sap xep lich",
            "lap ke hoach",
            "ke hoach",
            "phan bo thoi gian",
            "chia lich",
            "sap lich",
            "toi nen lam gi",
            "qua nhieu deadline",
        ]
    ):
        intents.append("CREATE_STUDY_WORK_PLAN")
    if any(token in normalized for token in ["tao lich", "them vao calendar", "dat lich", "nhac nho"]):
        intents.append("CREATE_CALENDAR_EVENTS")
    if any(token in normalized for token in ["doi no", "doi lich", "dời", "sang thu", "sang 2 gio"]):
        intents.append("UPDATE_CALENDAR_EVENT")
    if any(token in normalized for token in ["xoa het", "xoa lich", "xoa no"]):
        intents.append("DELETE_CALENDAR_EVENTS")

    if not intents:
        intents.append("GENERAL_CONVERSATION")

    if "CREATE_STUDY_PLAN" in intents:
        primary = "CREATE_STUDY_PLAN"
    elif "CREATE_STUDY_WORK_PLAN" in intents:
        primary = "CREATE_STUDY_WORK_PLAN"
    elif "CREATE_TASK_DRAFT" in intents:
        primary = "CREATE_TASK_DRAFT"
    else:
        primary = intents[0]
    if primary == "CREATE_STUDY_PLAN" and "ielts" in normalized:
        confidence = 0.94
    elif primary == "CREATE_STUDY_WORK_PLAN":
        confidence = 0.86
    elif primary in {"CREATE_TASK_DRAFT", "GENERATE_CHECKLIST", "TASK_OVERVIEW"}:
        confidence = 0.82
    else:
        confidence = 0.72

    return {
        "primaryIntent": primary,
        "secondaryIntents": [intent for intent in intents if intent != primary],
        "confidence": confidence,
        "language": "vi",
    }
