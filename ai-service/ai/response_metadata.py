"""Request-scoped provenance from executed code, never from model assertions."""
from contextvars import ContextVar
from datetime import datetime, timezone
from time import perf_counter
from types import SimpleNamespace
from uuid import uuid4
import re
from .operational_metrics import token_usage

CALLS = ContextVar("chat_provider_calls", default=None)
MODES = {"llm", "database_query", "document_retrieval", "local_rule", "hybrid", "fallback", "unknown"}


def observe_generation(provider, requested_model, operation):
    calls = CALLS.get()
    call = {"provider": provider, "requestedModel": requested_model, "status": "started"}
    if calls is not None:
        calls.append(call)
    started = perf_counter()
    try:
        response = operation()
        call.update(status="succeeded", model=getattr(response, "model", None) or requested_model)
        call["usage"] = getattr(response, "usage", None)
        return response
    except Exception:
        call["status"] = "failed"
        raise
    finally:
        call["latencyMs"] = round((perf_counter() - started) * 1000)


def generate_with_trace(model, prompt, provider, model_name):
    if provider != "gemini":
        return model.generate_content(prompt)  # OpenAI/Groq adapters record individual attempts.
    def operation():
        response = model.generate_content(prompt)
        usage = getattr(response, "usage_metadata", None)
        usage = token_usage({key: getattr(usage, key, None) for key in ("prompt_token_count", "candidates_token_count", "total_token_count")})
        return SimpleNamespace(text=response.text, provider=provider, model=getattr(response, "model_version", None) or model_name, usage=usage)
    return observe_generation(provider, model_name, operation)


def with_origin(result, mode, **details):
    result["_responseOrigin"] = {"mode": mode, **details}
    return result


def evidence_sources(evidence):
    sources = []
    for index, item in enumerate((evidence or [])[:6], 1):
        if not isinstance(item, dict) or not str(item.get("text") or item.get("content") or "").strip() or not item.get("fileName"):
            continue
        source = {"citationId": str(item.get("citationId") or f"S{index}")[:40], "fileName": str(item["fileName"])[:160],
                  "retrievalSource": str(item.get("retrievalSource") or "provided-document-excerpt")[:60]}
        for key in ("page", "lineStart"):
            if isinstance(item.get(key), int) and item[key] > 0:
                source[key] = item[key]
        for key, limit in (("documentId", 128), ("chunkId", 200), ("sourceHash", 128), ("documentType", 50), ("heading", 160)):
            if item.get(key):
                source[key] = str(item[key])[:limit]
        source["excerpt"] = str(item.get("text") or item.get("content"))[:1000]
        sources.append(source)
    return sources


def validated_sources(claims, evidence):
    available = evidence_sources(evidence)
    result = []
    for claim in claims or []:
        match = next((source for source in available if
            (isinstance(claim, str) and claim.strip("[]") in (source["citationId"], source["fileName"])) or
            (isinstance(claim, dict) and ((claim.get("citationId") and claim["citationId"] == source["citationId"]) or
             (not claim.get("citationId") and claim.get("fileName") == source["fileName"])) )), None)
        if match and match not in result:
            result.append(match)
    return result


def clean_answer(answer, sources):
    valid_ids = {source["citationId"] for source in sources}
    answer = re.sub(r"\[(S\d+)\]", lambda m: m.group(0) if m.group(1) in valid_ids else "", str(answer or ""))
    answer = "\n".join(line for line in answer.splitlines() if not re.match(r"\s*(độ tin cậy|do tin cay|confidence)( level| score)?\s*[:：]\s*([\d.,]+\s*%|cao|trung bình|thấp|high|medium|low)", line, re.I)).strip()
    return re.sub(r"(độ tin cậy|confidence)\s*(là|:|score)?\s*[\d.,]+\s*%", "chưa có đánh giá độ tin cậy đã kiểm chứng", answer, flags=re.I)


def finalize_response(result, *, calls, conversation_id, request_id, started):
    origin = result.pop("_responseOrigin", {"mode": "local_rule"})
    mode = origin.get("mode") if origin.get("mode") in MODES else "unknown"
    successful = [call for call in calls if call["status"] == "succeeded"]
    generated = mode in ("llm", "hybrid") and bool(successful)
    if mode in ("llm", "hybrid") and not generated:
        mode = "unknown"
    sources = origin.get("sources") or []
    if mode == "document_retrieval" and not sources:
        mode = "local_rule"
    actions = result.get("structuredActions") or []
    proposed = bool(result.get("suggestedTasks") or result.get("calendarPlan") or actions or result.get("intent") in
                    ("UPDATE_TASK", "DELETE_TASK", "COMPLETE_TASK", "REOPEN_TASK", "GENERATE_CHECKLIST"))
    answer = clean_answer(result.get("answer") or result.get("reply"), sources)
    if origin.get("fallbackReason") == "provider_unavailable":
        answer = "Dịch vụ AI chưa phản hồi thành công; mình đang dùng chế độ hỗ trợ cơ bản.\n" + answer
    elif origin.get("fallbackReason") == "unsupported_facts_after_repair":
        answer = "Chưa xác minh được các chi tiết trong phần phân tích AI; dưới đây chỉ là đoạn trích từ tài liệu hiện có.\n" + answer
    claims_document_read = re.search(r"(?:tôi|mình)\s+đã\s+(?:đọc|xem|phân tích)[^\n.]{0,60}(?:file|tài liệu)|\bI(?:'ve| have)?\s+(?:read|reviewed|analyzed)[^\n.]{0,60}(?:file|document)", answer, re.I)
    if claims_document_read and generated and not origin.get("documentContentAvailable"):
        answer = "Mình chưa truy xuất được nội dung tài liệu nên chưa thể xác nhận đã đọc hoặc phân tích file."
        mode, generated = "fallback", False
        origin["fallbackReason"] = "document_read_not_verified"
    # /chat never performs database writes. A draft or model statement cannot prove persistence.
    if re.search(r"(?:tôi|mình|tamcam|tấm cám)\s+(?:đã|vừa)\s+(?:tạo|lưu|cập nhật|xóa|hoàn thành)(?!\s+(?:bản nháp|đề xuất|kế hoạch nháp))|\bI(?:'ve| have)?\s+(?:created|saved|updated|deleted|completed)\b", answer, re.I):
        answer = "Mình chưa ghi thay đổi vào dữ liệu. " + ("Đề xuất đang chờ bạn xem và xác nhận trước khi lưu." if proposed else "Chưa có kết quả thực thi được xác minh cho yêu cầu này.")
        mode, generated = "fallback", False
        origin["fallbackReason"] = "unverified_write_claim_removed"
    if proposed:
        result.update(requiresConfirmation=True, status="pending_confirmation")
    message_id = str(uuid4())
    created_at = datetime.now(timezone.utc).isoformat()
    last = successful[-1] if generated else {}
    metadata = {"userId": (result.get("metadata") or {}).get("userId", "")}
    metadata.update(provenanceVersion=1, messageId=message_id, conversationId=conversation_id, requestId=request_id,
                    responseType="action_proposal" if proposed else "answer", processingMode=mode,
                    provider=last.get("provider", ""), model=last.get("model", ""), llmCalled=bool(calls), answerGeneratedByLlm=generated,
                    sources=sources, actions=[{"type": str(action.get("type") or "")[:60], "status": "proposed"} for action in actions if isinstance(action, dict)],
                    createdAt=created_at, latencyMs=round((perf_counter() - started) * 1000),
                    fallbackReason=origin.get("fallbackReason", ""), providerCalls=calls,
                    providerCallCount=len(calls),
                    tokenUsage={"reportedCalls": sum(bool(call.get("usage")) for call in calls),
                                "unreportedCalls": sum(not bool(call.get("usage")) for call in calls),
                                **{key: sum(call.get("usage", {}).get(key, 0) for call in calls if call.get("usage"))
                                   if any(key in (call.get("usage") or {}) for call in calls) else None
                                   for key in ("inputTokens", "outputTokens", "totalTokens")}})
    result.update(answer=answer, reply=answer, sources=sources, metadata=metadata, messageId=message_id,
                  conversationId=conversation_id, requestId=request_id, createdAt=created_at)
    return result
