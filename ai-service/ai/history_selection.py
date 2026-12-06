"""Bounded topic anchor, not persistent memory or a generated summary."""
from .routing_policy import signal
from .text import normalize_text


def contextual_followup(message):
    text = normalize_text(message)
    return signal('followup', text) or signal('reference', text)


def select_history(message, history, limit=6):
    safe = [item for item in history if isinstance(item, dict) and item.get('role') in ('user', 'assistant') and item.get('content')]
    # The wire contract may include the current question once in history; the
    # prompt already supplies it separately, so do not send it twice to the LLM.
    if safe and safe[-1]['role'] == 'user' and safe[-1]['content'] == message:
        safe = safe[:-1]
    if not contextual_followup(message): return safe[-limit:]
    anchor = next((i for i in range(len(safe)-1, -1, -1)
                   if safe[i]['role'] == 'user' and not contextual_followup(safe[i]['content'])), -1)
    indices = set(range(anchor, min(anchor+2, len(safe)))) if anchor >= 0 else set()
    indices.update(range(max(anchor, 0, len(safe)-(limit-len(indices))), len(safe)))
    return [safe[i] for i in sorted(indices)[-limit:]]
