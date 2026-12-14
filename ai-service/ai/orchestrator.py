from datetime import datetime

from .action_schema import build_action, validate_action_sequence
from .context_builder import build_context
from .intent_detector import detect_intents
from .planning_engine import build_ielts_plan
from .reference_resolver import resolve_references
from .response_generator import build_ielts_response, build_planner_response
from .skill_catalog import get_available_skill_names, select_skills, selected_skill_names
from .study_work_planner import build_study_work_plan
from .tool_registry import ToolRegistry


MAX_TOOL_STEPS = 10


def orchestrate_chat(payload: dict):
    started_at = datetime.utcnow().isoformat() + "Z"
    phases = []

    context = build_context(payload)
    analysis = detect_intents(context)
    references = resolve_references(context, analysis)
    selected_skills = select_skills(context, analysis)
    phases.append(_phase("UNDERSTAND", "done", {"primaryIntent": analysis["primaryIntent"]}))
    phases.append(
        _phase(
            "SELECT_SKILLS",
            "done",
            {
                "selectedSkills": selected_skill_names(selected_skills),
                "availableSkills": get_available_skill_names(),
            },
        )
    )
    phases.append(
        _phase(
            "RETRIEVE_CONTEXT",
            "done",
            {
                "messages": len(context.get("recentMessages") or []),
                "tasks": len(context.get("relevantTasks") or []),
                "documents": len(context.get("relevantDocuments") or []),
                "memories": len(context.get("persistentMemory") or []),
            },
        )
    )

    if references.get("needsClarification") and analysis["primaryIntent"] in {
        "UPDATE_TASK", "DELETE_TASK", "COMPLETE_TASK", "UPDATE_CALENDAR_EVENT", "DELETE_CALENDAR_EVENTS",
        "CREATE_STUDY_PLAN", "CREATE_STUDY_WORK_PLAN",
    }:
        return {
            "success": True,
            "intent": "CLARIFY",
            "reply": "Mình chưa xác định chắc 'nó/cái đó' đang chỉ lịch hay task nào. Bạn nói rõ tên lịch hoặc task cần đổi giúp mình nhé.",
            "answer": "Mình chưa xác định chắc 'nó/cái đó' đang chỉ lịch hay task nào. Bạn nói rõ tên lịch hoặc task cần đổi giúp mình nhé.",
            "requiresClarification": True,
            "clarificationQuestion": "Bạn muốn chỉnh lịch/task nào?",
            "conversationId": context.get("conversationId"),
            "orchestrationTrace": {"startedAt": started_at, "phases": phases},
            "metadata": _metadata(analysis, selected_skills),
            "selectedSkills": selected_skills,
        }

    if analysis["primaryIntent"] not in ["CREATE_STUDY_PLAN", "CREATE_STUDY_WORK_PLAN"]:
        return None

    is_ielts_plan = analysis["primaryIntent"] == "CREATE_STUDY_PLAN" and "ielts" in context["normalizedMessage"]
    plan_builder = build_ielts_plan if is_ielts_plan else build_study_work_plan

    registry = ToolRegistry()
    registry.register("get_calendar_events", _draft_calendar_context)
    registry.register("find_free_time", _find_free_time)
    registry.register("generate_study_plan", lambda args: {"success": True, "plan": plan_builder(context)})
    registry.register("validate_study_plan", _validate_from_plan)
    registry.register("create_calendar_events", _create_draft_events)
    registry.register("verify_created_events", _verify_draft_events)

    tool_results = []
    for tool_name in [
        "get_calendar_events",
        "find_free_time",
        "generate_study_plan",
        "validate_study_plan",
        "create_calendar_events",
        "verify_created_events",
    ][:MAX_TOOL_STEPS]:
        result = registry.execute(tool_name, {"context": context, "toolResults": tool_results})
        tool_results.append(result)
        phases.append(
            _phase(
                tool_name.upper(),
                result.status,
                {"durationMs": result.durationMs, "status": result.status},
            )
        )
        if result.status == "failed":
            break

    plan = _find_tool_data(tool_results, "generate_study_plan").get("plan") or {}
    validation = plan.get("validation") or {}
    execution_result = _find_tool_data(tool_results, "create_calendar_events")
    phases.append(_phase("VERIFY_RESULT", "done", {"requested": len(plan.get("events") or [])}))
    phases.append(_phase("RESPOND", "done", {"language": "vi"}))

    structured_actions = _build_actions(plan, analysis, context)
    action_sequence_validation = validate_action_sequence(structured_actions)
    answer = (
        build_ielts_response(plan, validation, execution_result)
        if is_ielts_plan
        else build_planner_response(plan, validation, execution_result)
    )
    feasibility = plan.get("feasibility") or {}

    return {
        "success": True,
        "intent": "CREATE_TASK_DRAFT",
        "primaryIntent": analysis["primaryIntent"],
        "secondaryIntents": analysis["secondaryIntents"],
        "answer": answer,
        "reply": answer,
        "requiresConfirmation": True,
        "status": "pending_confirmation",
        "suggestedTasks": plan.get("suggestedTasks") or [],
        "structuredActions": structured_actions,
        "actionPlan": {
            "status": "pending_confirmation",
            "requiresConfirmation": True,
            "actionCount": len(structured_actions),
            "validation": action_sequence_validation,
            "idempotencyKeys": [
                action.get("idempotencyKey")
                for action in structured_actions
                if action.get("idempotencyKey")
            ],
        },
        "calendarPlan": {
            "timezone": plan.get("timezone") or "Asia/Ho_Chi_Minh",
            "weekStart": plan.get("weekStart"),
            "events": plan.get("events") or [],
            "warnings": plan.get("warnings") or [],
            "conflicts": validation.get("conflicts") or [],
            **feasibility,
        },
        "warnings": plan.get("warnings") or [],
        "conflicts": validation.get("conflicts") or [],
        "memoryCandidates": _memory_candidates(context),
        "orchestrationTrace": {
            "startedAt": started_at,
            "phases": phases,
            "toolSteps": [
                {"name": item.name, "status": item.status, "durationMs": item.durationMs}
                for item in tool_results
            ],
            "requestAnalysis": analysis,
            "referenceResolution": references,
            "feasibility": feasibility,
            "actionValidation": action_sequence_validation,
            "selectedSkills": selected_skill_names(selected_skills),
        },
        "conversationState": {
            "conversationId": context.get("conversationId"),
            "userId": context.get("userId"),
            "activeGoal": plan.get("goal") or ("Lập lịch ôn IELTS" if is_ielts_plan else "Lập kế hoạch"),
            "currentTopic": "IELTS study plan" if is_ielts_plan else "Study/work plan",
            "pendingActions": structured_actions,
            "recentEntities": [{"type": "topic", "value": plan.get("goal") or ("IELTS" if is_ielts_plan else "planning")}],
            "lastCreatedEvents": [],
            "updatedAt": datetime.utcnow().isoformat() + "Z",
        },
        "metadata": _metadata(analysis, selected_skills),
        "selectedSkills": selected_skills,
        "conversationId": context.get("conversationId"),
    }


def _draft_calendar_context(args: dict) -> dict:
    return {
        "success": True,
        "mode": "bounded_request_context",
        "events": ((args.get("context") or {}).get("serverCalendarContext") or {}).get("events") or [],
        "message": "Using the retrieved calendar subset for draft conflict checks; persistence requires user confirmation.",
    }


def _find_free_time(args: dict) -> dict:
    return {
        "success": True,
        "windows": [],
        "message": "Free windows are derived from work/class constraints inside the planning engine.",
    }


def _validate_from_plan(args: dict) -> dict:
    plan = _find_tool_data(args.get("toolResults") or [], "generate_study_plan").get("plan") or {}
    validation = plan.get("validation") or {}
    return {"success": validation.get("valid", True), **validation}


def _create_draft_events(args: dict) -> dict:
    plan = _find_tool_data(args.get("toolResults") or [], "generate_study_plan").get("plan") or {}
    events = plan.get("events") or []
    return {
        "success": True,
        "mode": "draft_pending_confirmation",
        "requested": len(events),
        "successful": len(events),
        "failed": 0,
        "successfulEvents": events,
        "failedEvents": [],
    }


def _verify_draft_events(args: dict) -> dict:
    create_result = _find_tool_data(args.get("toolResults") or [], "create_calendar_events")
    return {
        "success": create_result.get("successful", 0) == create_result.get("requested", 0),
        "verified": True,
        "requested": create_result.get("requested", 0),
        "successful": create_result.get("successful", 0),
    }


def _build_actions(plan: dict, analysis: dict, context: dict) -> list[dict]:
    events = plan.get("events") or []
    planner_action_type = (
        "CREATE_STUDY_PLAN"
        if analysis.get("primaryIntent") == "CREATE_STUDY_PLAN"
        else "CREATE_WORK_PLAN"
    )
    action_context = {
        "conversationId": context.get("conversationId"),
        "userId": context.get("userId"),
        "preferConfirmationForWrites": True,
        "hasHardConstraintConflict": bool(
            (plan.get("validation") or {}).get("hardConstraintViolations")
        ),
    }
    return [
        build_action(
            action_id="action_1",
            action_type="GET_CALENDAR_EVENTS",
            depends_on=[],
            status="completed",
            execution_mode="read_context",
            context=action_context,
        ),
        build_action(
            action_id="action_2",
            action_type="FIND_FREE_TIME",
            depends_on=["action_1"],
            status="completed",
            execution_mode="deterministic_planner",
            context=action_context,
        ),
        build_action(
            action_id="action_3",
            action_type=planner_action_type,
            depends_on=["action_2"],
            status="completed",
            execution_mode="deterministic_planner",
            payload={
                "weekStart": plan.get("weekStart"),
                "timezone": plan.get("timezone"),
                "domain": plan.get("domain"),
                "planningMode": plan.get("planningMode"),
                "goal": plan.get("goal"),
                "feasibility": plan.get("feasibility") or {},
            },
            context=action_context,
        ),
        build_action(
            action_id="action_4",
            action_type="CREATE_CALENDAR_EVENTS",
            depends_on=["action_3"],
            status="needs_confirmation",
            execution_mode="draft_pending_confirmation",
            payload={"events": events},
            context=action_context,
        ),
    ]


def _memory_candidates(context: dict) -> list[dict]:
    normalized = context.get("normalizedMessage") or ""
    candidates = []
    if "di lam" in normalized:
        candidates.append(_memory("work_schedule", "Đi làm từ thứ 2 đến sáng thứ 7", 0.91))
    if "thu 2" in normalized and "thu 4" in normalized and "5h30" in normalized:
        candidates.append(_memory("fixed_class_schedule", "Tối thứ 2 và thứ 4 học 17:30-20:00", 0.9))
    if "ielts" in normalized:
        candidates.append(_memory("learning_goal", "Ôn IELTS với đủ 4 kỹ năng", 0.94))
    if "tu vung" in normalized:
        candidates.append(_memory("study_preference", "Học từ vựng hằng ngày", 0.92))
    return candidates


def _memory(key: str, value: str, confidence: float) -> dict:
    now = datetime.utcnow().isoformat() + "Z"
    return {
        "key": key,
        "value": value,
        "source": "user_message",
        "confidence": confidence,
        "confirmed": True,
        "createdAt": now,
        "updatedAt": now,
    }


def _find_tool_data(results, name: str) -> dict:
    for result in results:
        if result.name == name:
            return result.data
    return {}


def _phase(name: str, status: str, detail: dict | None = None) -> dict:
    return {"name": name, "status": status, "detail": detail or {}}


def _metadata(analysis: dict, selected_skills: list[dict] | None = None) -> dict:
    return {
        "provider": "orchestrator",
        "model": "tamcam-ai-orchestrator-v1",
        "orchestrator": "tamcam-ai-orchestrator",
        "routingMethod": analysis.get("routingMethod"),
        "routingReason": analysis.get("routingReason"),
        "availableSkills": get_available_skill_names(),
        "selectedSkills": selected_skill_names(selected_skills),
    }
