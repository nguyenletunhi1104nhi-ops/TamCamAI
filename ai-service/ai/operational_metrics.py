"""Request-local numeric observations; never store payloads in telemetry."""
import json
from contextvars import ContextVar

METRICS = ContextVar("chat_operational_metrics", default=None)


def record_read():
    metrics = METRICS.get()
    if metrics is not None:
        metrics["databaseRequests"] = metrics.get("databaseRequests", 0) + 1


def record_context(request):
    metrics = METRICS.get()
    if metrics is None:
        return
    fields = ("tasks", "documents", "history", "relevantContext", "persistentMemory", "contextBundle")
    metrics["contextBytes"] = len(json.dumps({key: getattr(request, key) for key in fields}, ensure_ascii=False).encode("utf-8"))
    metrics["historyMessages"] = len(request.history)
    metrics["historyCharacters"] = sum(len(item.get("content", "")) for item in request.history)
    metrics['contextSectionBytes'] = {key:len(json.dumps(getattr(request,key),ensure_ascii=False).encode('utf-8')) for key in fields}
    metrics['contextSectionUnit'] = 'serialized UTF-8 bytes; not tokens and not disjoint prompt sections'


def record_prompt(prompt):
    metrics = METRICS.get()
    if metrics is not None:
        metrics.setdefault('providerPromptBytes', []).append(len(prompt.encode('utf-8')))


def token_usage(value):
    if not isinstance(value, dict):
        return None
    aliases = {"inputTokens": ("prompt_tokens", "prompt_token_count"), "outputTokens": ("completion_tokens", "candidates_token_count"),
               "totalTokens": ("total_tokens", "total_token_count")}
    result = {}
    for target, keys in aliases.items():
        for key in keys:
            number = value.get(key)
            if type(number) is int and number >= 0:
                result[target] = number
                break
    return result or None
