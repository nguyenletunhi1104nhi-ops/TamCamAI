from .text import normalize_text


CALENDAR_ASSISTANT = {
    "name": "calendar-assistant",
    "category": "calendar",
    "version": "2.0",
    "source": "skills/SKILL_calendar-assistant.md",
    "capabilities": [
        "READ",
        "SEARCH",
        "CREATE",
        "UPDATE",
        "DELETE",
        "FIND_FREE_TIME",
        "CHECK_CONFLICT",
        "CREATE_RECURRING",
        "VERIFY",
    ],
    "triggers": [
        "lich",
        "calendar",
        "event",
        "gio ranh",
        "trung lich",
        "sap lich",
        "tao lich",
        "dat lich",
        "nhac nho",
        "moi ngay",
        "hang ngay",
        "sinh nhat",
        "cham cong",
    ],
}

REMINDER = {
    "name": "reminder",
    "category": "temporal-automation",
    "version": "2.0",
    "source": "skills/SKILL_reminder.md",
    "capabilities": [
        "CREATE_REMINDER",
        "READ_REMINDER",
        "LIST_REMINDERS",
        "UPDATE_REMINDER",
        "CANCEL_REMINDER",
        "CREATE_ONE_TIME",
        "CREATE_RECURRING",
        "DEADLINE_REMINDER",
        "BIRTHDAY_REMINDER",
        "ATTENDANCE_REMINDER",
        "FOLLOW_UP_REMINDER",
        "VERIFY",
    ],
    "triggers": [
        "nhac",
        "nhac nho",
        "reminder",
        "thong bao",
        "moi ngay",
        "hang ngay",
        "hang tuan",
        "hang thang",
        "deadline",
        "sinh nhat",
        "cham cong",
        "check in",
        "check-in",
        "follow up",
        "truoc",
        "snooze",
    ],
}

TASK_MANAGER = {
    "name": "task-manager",
    "category": "task-management",
    "version": "2.0",
    "source": "skills/SKILL_task-manager.md",
    "capabilities": [
        "CREATE_TASK",
        "READ_TASK",
        "SEARCH_TASK",
        "LIST_TASKS",
        "UPDATE_TASK",
        "DELETE_TASK",
        "COMPLETE_TASK",
        "GENERATE_CHECKLIST",
        "PRIORITIZE",
        "SET_DEADLINE",
        "TRACK_PROGRESS",
        "DETECT_OVERDUE",
        "DETECT_BLOCKED",
        "DETECT_DUPLICATE",
        "VERIFY",
    ],
    "triggers": [
        "task",
        "cong viec",
        "viec can lam",
        "checklist",
        "subtask",
        "deadline",
        "uu tien",
        "quan trong",
        "qua han",
        "hoan thanh",
        "xoa task",
        "sua task",
        "cap nhat task",
        "tien do",
        "blocked",
        "bi chan",
        "tao task",
        "tao nhiem vu",
        "chia nho",
        "phan ra",
    ],
}

INTENT_UNDERSTANDING = {
    "name": "intent-understanding",
    "category": "core-intelligence",
    "version": "2.0",
    "source": "skills/SKILL_intent-understanding.md",
    "capabilities": [
        "DETECT_INTENT",
        "DETECT_MULTI_INTENT",
        "EXTRACT_SLOTS",
        "DETECT_AMBIGUITY",
        "BUILD_ROUTING_PLAN",
    ],
    "triggers": ["always"],
}

CONTEXT_BUILDER = {
    "name": "context-builder",
    "category": "core-intelligence",
    "version": "2.0",
    "source": "skills/SKILL_context-builder.md",
    "capabilities": [
        "BUILD_AGENT_CONTEXT",
        "READ_SCOPED_CONTEXT",
        "RANK_RELEVANCE",
        "CHECK_FRESHNESS",
        "COMPRESS_CONTEXT",
    ],
    "triggers": ["always"],
}

ENTITY_RESOLUTION = {
    "name": "entity-resolution",
    "category": "core-intelligence",
    "version": "2.0",
    "source": "skills/SKILL_entity-resolution.md",
    "capabilities": [
        "RESOLVE_REFERENCE",
        "LINK_ENTITY",
        "RANK_CANDIDATES",
        "DETECT_AMBIGUOUS_TARGET",
        "CONFIDENCE_SCORE",
    ],
    "triggers": [
        "file nay",
        "task nay",
        "lich nay",
        "deadline do",
        "nguoi do",
    ],
}

DOCUMENT_ANALYST = {
    "name": "document-analyst",
    "category": "document-intelligence",
    "version": "2.0",
    "source": "skills/SKILL_document-analyst.md",
    "capabilities": [
        "CLASSIFY_DOCUMENT",
        "SUMMARIZE_DOCUMENT",
        "EXTRACT_ACTION_ITEMS",
        "EXTRACT_DEADLINES",
        "EXTRACT_TABLES",
        "EXTRACT_RISKS",
        "KEEP_PROVENANCE",
    ],
    "triggers": [
        "file",
        "tai lieu",
        "docx",
        "pdf",
        "txt",
        "upload",
        "tom tat",
        "phan tich tai lieu",
        "noi dung trong file",
        "cong van",
        "hop dong",
        "bien ban",
    ],
}

DATA_ANALYST = {
    "name": "data-analyst",
    "category": "data-intelligence",
    "version": "2.0",
    "source": "skills/SKILL_data-analyst.md",
    "capabilities": [
        "INFER_SCHEMA",
        "VALIDATE_DATA_TYPES",
        "DESCRIPTIVE_ANALYTICS",
        "ANOMALY_DETECTION",
        "CHART_SUGGESTION",
        "FORECASTING",
        "INSIGHT_GENERATION",
    ],
    "triggers": [
        "excel",
        "csv",
        "xlsx",
        "bang",
        "du lieu",
        "kpi",
        "doanh thu",
        "so lieu",
        "bieu do",
        "du bao",
        "forecast",
        "phan tich du lieu",
    ],
}

ANOMALY_DETECTION = {
    "name": "anomaly-detection",
    "category": "anomaly-intelligence",
    "version": "2.0",
    "source": "skills/SKILL_anomaly-detection.md",
    "capabilities": [
        "BUILD_BASELINE",
        "DETECT_OUTLIERS",
        "DETECT_SPIKE_DROP",
        "DETECT_TREND_BREAK",
        "ASSESS_SEVERITY",
        "ASSESS_FALSE_POSITIVE_RISK",
        "EXPLAIN_POSSIBLE_CAUSES",
    ],
    "triggers": [
        "bat thuong",
        "outlier",
        "anomaly",
        "dot bien",
        "tang dot bien",
        "giam manh",
        "spike",
        "drop",
        "rui ro",
        "khac thuong",
        "loi du lieu",
    ],
}

FORECASTING = {
    "name": "forecasting",
    "category": "predictive-analytics",
    "version": "2.0",
    "source": "skills/SKILL_forecasting.md",
    "capabilities": [
        "VALIDATE_FORECAST_DATA",
        "IDENTIFY_TARGET",
        "IDENTIFY_TIME_INDEX",
        "BUILD_BASELINE_FORECAST",
        "TIME_BASED_VALIDATION",
        "GENERATE_FORECAST",
        "RETURN_UNCERTAINTY",
    ],
    "triggers": [
        "du bao",
        "du doan",
        "forecast",
        "predict",
        "prediction",
        "thang sau",
        "tuan sau du kien",
        "xu huong toi",
        "tuong lai",
        "uoc tinh",
    ],
}

RAG_QA = {
    "name": "rag-qa",
    "category": "retrieval-augmented-generation",
    "version": "2.0",
    "source": "skills/SKILL_rag-qa.md",
    "capabilities": [
        "RETRIEVE_CONTEXT",
        "RERANK_PASSAGES",
        "GROUNDED_QA",
        "SOURCE_CITATION",
        "MULTI_DOCUMENT_QA",
        "COMPARE_DOCUMENTS",
    ],
    "triggers": [
        "hoi ve file",
        "trong tai lieu",
        "trong file",
        "giai thich",
        "vi sao",
        "o dau",
        "noi gi",
        "co nhac den",
        "ragn",
    ],
}

OFFICE_ADMIN = {
    "name": "office-admin",
    "category": "office-operations",
    "version": "2.0",
    "source": "skills/SKILL_office-admin.md",
    "capabilities": [
        "CLASSIFY_OFFICE_CASE",
        "EXTRACT_OFFICE_ACTIONS",
        "BUILD_OFFICE_WORKFLOW",
        "KPI_WORKFLOW",
        "HR_WORKFLOW",
        "MEETING_FOLLOW_UP",
        "REPORTING_WORKFLOW",
    ],
    "triggers": [
        "hanh chinh",
        "nhan su",
        "nhan vien",
        "phong ban",
        "cham cong",
        "kpi",
        "cong van",
        "bao cao",
        "hop dong",
        "don hang",
        "ho so",
        "truong phong",
    ],
}

MEMORY = {
    "name": "memory",
    "category": "memory-context",
    "version": "2.0",
    "source": "skills/SKILL_memory.md",
    "capabilities": [
        "DETECT_MEMORY_CANDIDATE",
        "READ_RELEVANT_MEMORY",
        "MERGE_MEMORY",
        "DECAY_MEMORY",
        "DELETE_MEMORY",
        "RESPECT_CURRENT_REQUEST",
    ],
    "triggers": [
        "nho",
        "ghi nho",
        "luu lai",
        "moi ngay",
        "hang ngay",
        "thoi quen",
        "lich lam viec cua toi",
        "so thich",
    ],
}

STUDY_WORK_PLANNER = {
    "name": "study-work-planner",
    "category": "planning",
    "version": "2.0",
    "source": "skills/SKILL_study-work-planner.md",
    "capabilities": [
        "PLAN_GOAL",
        "BREAK_DOWN_GOAL",
        "ESTIMATE_WORKLOAD",
        "FIND_FEASIBLE_SCHEDULE",
        "DETECT_OVERLOAD",
        "CREATE_PLAN_DRAFT",
        "REPLAN",
    ],
    "triggers": [
        "sap xep",
        "lap ke hoach",
        "ke hoach",
        "phan bo thoi gian",
        "lich hoc",
        "lich lam viec",
        "deadline",
        "on thi",
        "project",
        "toi nen lam gi",
        "qua nhieu viec",
    ],
}

GOAL_DECOMPOSITION = {
    "name": "goal-decomposition",
    "category": "planning-reasoning",
    "version": "2.0",
    "source": "skills/SKILL_goal-decomposition.md",
    "capabilities": [
        "DEFINE_OUTCOME",
        "DEFINE_DONE",
        "BREAK_INTO_MILESTONES",
        "IDENTIFY_DELIVERABLES",
        "BUILD_DEPENDENCY_GRAPH",
        "ESTIMATE_EFFORT",
        "DEFINE_ACCEPTANCE_CRITERIA",
    ],
    "triggers": [
        "muc tieu",
        "goal",
        "hoan thanh",
        "dat duoc",
        "chia nho muc tieu",
        "milestone",
        "deliverable",
        "ke hoach dai han",
        "xong truoc",
    ],
}

SAFETY_CONFIRMATION = {
    "name": "safety-confirmation",
    "category": "safety-governance",
    "version": "2.0",
    "source": "skills/SKILL_safety-confirmation.md",
    "capabilities": [
        "ASSESS_RISK",
        "REQUIRE_CONFIRMATION",
        "PREVIEW_MUTATION",
        "DETECT_DUPLICATE_ACTION",
        "CHECK_PERMISSION",
        "VERIFY_AFTER_EXECUTION",
        "IDEMPOTENCY_GUARD",
    ],
    "triggers": [
        "tao",
        "them",
        "sua",
        "xoa",
        "huy",
        "cap nhat",
        "hoan thanh",
        "luu",
        "gui",
        "bulk",
    ],
}

PERMISSION = {
    "name": "permission",
    "category": "authorization-governance",
    "version": "2.0",
    "source": "skills/SKILL_permission.md",
    "capabilities": [
        "IDENTIFY_ACTOR",
        "IDENTIFY_RESOURCE_OWNER",
        "CHECK_READ_PERMISSION",
        "CHECK_WRITE_PERMISSION",
        "CHECK_DELETE_PERMISSION",
        "EVALUATE_RBAC",
        "DENY_BY_DEFAULT",
    ],
    "triggers": [
        "quyen",
        "permission",
        "truy cap",
        "cho phep",
        "khong du quyen",
        "insufficient permissions",
        "firebase permission",
        "share",
        "chia se",
    ],
}

VERIFICATION = {
    "name": "verification",
    "category": "execution-governance",
    "version": "2.0",
    "source": "skills/SKILL_verification.md",
    "capabilities": [
        "READ_BACK_RESULT",
        "COMPARE_EXPECTED_ACTUAL",
        "VERIFY_CREATED_RESOURCE",
        "VERIFY_UPDATED_RESOURCE",
        "VERIFY_DELETED_RESOURCE",
        "DETECT_PARTIAL_SUCCESS",
        "DETECT_MISMATCH",
    ],
    "triggers": [
        "verify",
        "xac minh",
        "kiem tra lai",
        "da tao chua",
        "da luu chua",
        "thanh cong chua",
        "ket qua thuc te",
    ],
}

AUDIT = {
    "name": "audit",
    "category": "governance-observability",
    "version": "2.0",
    "source": "skills/SKILL_audit.md",
    "capabilities": [
        "WRITE_AUDIT_TRAIL",
        "TRACE_INTENT",
        "TRACE_SKILL_ROUTING",
        "TRACE_ACTION",
        "TRACE_SAFETY_DECISION",
        "TRACE_VERIFICATION",
        "REDACT_SENSITIVE_DATA",
    ],
    "triggers": [
        "audit",
        "lich su hanh dong",
        "truy vet",
        "log",
        "trace",
        "ai da lam gi",
        "kiem toan",
    ],
}

NOTIFICATION = {
    "name": "notification",
    "category": "communication-delivery",
    "version": "2.0",
    "source": "skills/SKILL_notification.md",
    "capabilities": [
        "QUEUE_NOTIFICATION",
        "SELECT_CHANNEL",
        "RESOLVE_RECIPIENT",
        "APPLY_QUIET_HOURS",
        "DEDUP_NOTIFICATION",
        "TRACK_DELIVERY",
    ],
    "triggers": [
        "thong bao",
        "notification",
        "push",
        "email",
        "gui thong bao",
        "bao toi",
        "nhac toi",
        "delivered",
    ],
}

WORKFLOW_AUTOMATION = {
    "name": "workflow-automation",
    "category": "agent-automation",
    "version": "2.0",
    "source": "skills/SKILL_workflow-automation.md",
    "capabilities": [
        "CREATE_WORKFLOW",
        "CREATE_CONDITIONAL_WORKFLOW",
        "CREATE_RECURRING_WORKFLOW",
        "PAUSE_WORKFLOW",
        "RESUME_WORKFLOW",
        "CANCEL_WORKFLOW",
        "TRACK_WORKFLOW_HISTORY",
    ],
    "triggers": [
        "workflow",
        "tu dong",
        "automation",
        "neu",
        "khi nao",
        "moi thu sau",
        "dinh ky",
        "lap lai",
        "trigger",
        "condition",
    ],
}

REPORT_GENERATOR = {
    "name": "report-generator",
    "category": "reporting-intelligence",
    "version": "2.0",
    "source": "skills/SKILL_report-generator.md",
    "capabilities": [
        "DEFINE_REPORT_SCOPE",
        "COLLECT_EVIDENCE",
        "CALCULATE_METRICS",
        "BUILD_FINDINGS",
        "BUILD_RECOMMENDATIONS",
        "GENERATE_REPORT_DRAFT",
        "CHECK_CONSISTENCY",
    ],
    "triggers": [
        "tao bao cao",
        "bao cao",
        "report",
        "tong hop",
        "executive summary",
        "summary",
        "kpi thang",
        "bao cao tuan",
    ],
}

ADS_META_HEALTHCHECK = {
    "name": "ads-meta-healthcheck",
    "category": "ads-healthcheck",
    "version": "1.0",
    "source": "skills/SKILL_ads-meta-healthcheck.md",
    "capabilities": [
        "CHECK_META_ADS_HEALTH",
        "SCORE_ACCOUNT_HEALTH",
        "DETECT_CREATIVE_FATIGUE",
        "DETECT_AUDIENCE_OVERLAP",
        "DETECT_CPM_ANOMALY",
        "PRIORITIZE_ADS_FIXES",
    ],
    "triggers": [
        "/ads-meta",
        "meta ads",
        "facebook ads",
        "roas",
        "cpa",
        "cpm",
        "creative fatigue",
        "audience overlap",
        "ads health",
        "tai khoan quang cao",
    ],
}

SKILL_CATALOG = [
    INTENT_UNDERSTANDING,
    CONTEXT_BUILDER,
    ENTITY_RESOLUTION,
    DOCUMENT_ANALYST,
    DATA_ANALYST,
    ANOMALY_DETECTION,
    FORECASTING,
    RAG_QA,
    OFFICE_ADMIN,
    GOAL_DECOMPOSITION,
    STUDY_WORK_PLANNER,
    TASK_MANAGER,
    REMINDER,
    CALENDAR_ASSISTANT,
    MEMORY,
    WORKFLOW_AUTOMATION,
    REPORT_GENERATOR,
    NOTIFICATION,
    PERMISSION,
    SAFETY_CONFIRMATION,
    VERIFICATION,
    AUDIT,
    ADS_META_HEALTHCHECK,
]

CALENDAR_INTENTS = {
    "LIST_CALENDAR_EVENTS",
    "FIND_FREE_TIME",
    "CREATE_CALENDAR_EVENTS",
    "UPDATE_CALENDAR_EVENT",
    "DELETE_CALENDAR_EVENTS",
    "CREATE_STUDY_PLAN",
    "CREATE_STUDY_WORK_PLAN",
}

REMINDER_INTENTS = {
    "CREATE_REMINDER",
    "CREATE_CALENDAR_EVENTS",
    "UPDATE_CALENDAR_EVENT",
    "DELETE_CALENDAR_EVENTS",
}

TASK_INTENTS = {
    "CREATE_TASK",
    "CREATE_TASK_DRAFT",
    "GENERATE_CHECKLIST",
    "TASK_OVERVIEW",
    "TASK_PROGRESS",
    "UPDATE_TASK",
    "DELETE_TASK",
    "COMPLETE_TASK",
    "CREATE_STUDY_PLAN",
    "CREATE_STUDY_WORK_PLAN",
}


def get_skill_catalog() -> list[dict]:
    return [dict(skill) for skill in SKILL_CATALOG]


def get_available_skill_names() -> list[str]:
    return [skill["name"] for skill in SKILL_CATALOG]


def select_skills(context: dict, analysis: dict | None = None) -> list[dict]:
    analysis = analysis or {}
    normalized = context.get("normalizedMessage") or normalize_text(context.get("message") or "")
    primary_intent = analysis.get("primaryIntent") or ""
    secondary_intents = set(analysis.get("secondaryIntents") or [])
    intents = {primary_intent, *secondary_intents}

    selected = []

    def add_skill(skill: dict, reason: str):
        if any(item.get("name") == skill["name"] for item in selected):
            return
        selected.append(
            {
                "name": skill["name"],
                "category": skill["category"],
                "source": skill["source"],
                "reason": reason,
                "capabilities": skill["capabilities"],
            }
        )

    add_skill(INTENT_UNDERSTANDING, "All requests start with structured intent understanding.")
    add_skill(CONTEXT_BUILDER, "All requests need scoped context before routing or action.")

    if any(trigger in normalized for trigger in ENTITY_RESOLUTION["triggers"]):
        add_skill(ENTITY_RESOLUTION, "Reference or ambiguous entity trigger detected.")

    if any(trigger in normalized for trigger in DOCUMENT_ANALYST["triggers"]):
        add_skill(DOCUMENT_ANALYST, "Document upload, document analysis, or file QA trigger detected.")

    if any(trigger in normalized for trigger in DATA_ANALYST["triggers"]):
        add_skill(DATA_ANALYST, "Structured data, KPI, chart, metric, or forecasting trigger detected.")

    if any(trigger in normalized for trigger in ANOMALY_DETECTION["triggers"]):
        add_skill(ANOMALY_DETECTION, "Anomaly, abnormal pattern, outlier, risk, or data-quality trigger detected.")

    if any(trigger in normalized for trigger in FORECASTING["triggers"]):
        add_skill(FORECASTING, "Predictive analytics, forecast horizon, trend, or future-estimation trigger detected.")

    if any(trigger in normalized for trigger in RAG_QA["triggers"]):
        add_skill(RAG_QA, "Question asks for grounded answers from uploaded documents.")

    if any(trigger in normalized for trigger in OFFICE_ADMIN["triggers"]):
        add_skill(OFFICE_ADMIN, "Office, HR, KPI, meeting, report, or workflow trigger detected.")

    if any(trigger in normalized for trigger in ADS_META_HEALTHCHECK["triggers"]):
        add_skill(ADS_META_HEALTHCHECK, "Meta Ads health-check, ROAS/CPA/CPM, fatigue, or audience-overlap trigger detected.")

    if any(trigger in normalized for trigger in REPORT_GENERATOR["triggers"]):
        add_skill(REPORT_GENERATOR, "Report, KPI summary, executive summary, or evidence synthesis trigger detected.")

    if any(trigger in normalized for trigger in GOAL_DECOMPOSITION["triggers"]):
        add_skill(GOAL_DECOMPOSITION, "Large goal, milestone, deliverable, or decomposition trigger detected.")

    if intents & {"CREATE_STUDY_PLAN", "CREATE_STUDY_WORK_PLAN"} or any(
        trigger in normalized for trigger in STUDY_WORK_PLANNER["triggers"]
    ):
        add_skill(STUDY_WORK_PLANNER, "Planning, workload, schedule optimization, or goal breakdown trigger detected.")

    if intents & TASK_INTENTS or any(
        trigger in normalized for trigger in TASK_MANAGER["triggers"]
    ):
        add_skill(TASK_MANAGER, "Task lifecycle, checklist, priority, deadline, or progress trigger detected.")

    if intents & REMINDER_INTENTS or any(
        trigger in normalized for trigger in REMINDER["triggers"]
    ):
        add_skill(REMINDER, "Reminder, recurrence, birthday, attendance, or deadline trigger detected.")

    if intents & CALENDAR_INTENTS or any(
        trigger in normalized for trigger in CALENDAR_ASSISTANT["triggers"]
    ):
        add_skill(CALENDAR_ASSISTANT, "Calendar intent or time/reminder trigger detected.")

    if any(trigger in normalized for trigger in MEMORY["triggers"]):
        add_skill(MEMORY, "Stable preference, routine, or memory candidate trigger detected.")

    if any(trigger in normalized for trigger in WORKFLOW_AUTOMATION["triggers"]):
        add_skill(WORKFLOW_AUTOMATION, "Automation, recurring workflow, trigger, or conditional execution trigger detected.")

    if any(trigger in normalized for trigger in NOTIFICATION["triggers"]):
        add_skill(NOTIFICATION, "Notification delivery, channel, recipient, or reminder-delivery trigger detected.")

    if any(trigger in normalized for trigger in PERMISSION["triggers"]):
        add_skill(PERMISSION, "Permission, access-control, sharing, or authorization trigger detected.")

    if primary_intent == "VERIFY_EXECUTION":
        add_skill(VERIFICATION, "User asked to verify whether a previous action actually happened.")
        add_skill(AUDIT, "Verification can use audit trace to explain what happened.")

    mutation_intents = {
        "CREATE_TASK",
        "CREATE_TASK_DRAFT",
        "CREATE_CALENDAR_EVENTS",
        "UPDATE_CALENDAR_EVENT",
        "DELETE_CALENDAR_EVENTS",
        "UPDATE_TASK",
        "DELETE_TASK",
        "COMPLETE_TASK",
        "CREATE_STUDY_PLAN",
        "CREATE_STUDY_WORK_PLAN",
    }
    has_mutation = primary_intent != "VERIFY_EXECUTION" and (
        bool(intents & mutation_intents)
        or any(trigger in normalized for trigger in SAFETY_CONFIRMATION["triggers"])
    )
    if has_mutation:
        add_skill(PERMISSION, "Mutation flow requires authorization and ownership checks.")
    if has_mutation:
        add_skill(SAFETY_CONFIRMATION, "Mutation, draft creation, or confirmation-sensitive action detected.")
        add_skill(VERIFICATION, "Mutation flow requires read-back verification before claiming success.")
        add_skill(AUDIT, "Mutation flow should be traceable through an audit trail.")

    if any(trigger in normalized for trigger in VERIFICATION["triggers"]):
        add_skill(VERIFICATION, "User asked to verify an actual execution result.")

    if any(trigger in normalized for trigger in AUDIT["triggers"]):
        add_skill(AUDIT, "User asked for traceability, logs, or audit history.")

    return selected


def selected_skill_names(selected_skills: list[dict] | None) -> list[str]:
    return [skill.get("name") for skill in selected_skills or [] if skill.get("name")]


def annotate_response_with_skills(
    response: dict,
    selected_skills: list[dict] | None = None,
) -> dict:
    metadata = dict(response.get("metadata") or {})
    metadata["availableSkills"] = get_available_skill_names()
    metadata["selectedSkills"] = selected_skill_names(selected_skills)
    response["metadata"] = metadata
    response["selectedSkills"] = selected_skills or []
    return response
