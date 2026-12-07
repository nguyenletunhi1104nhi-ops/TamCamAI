import re
import json
from pathlib import Path
from .text import normalize_text

POLICY = json.loads((Path(__file__).resolve().parents[1] / 'shared/routing-policy.json').read_text(encoding='utf-8'))


def signal(name, text):
    return bool(re.search(POLICY[name], text))


def is_calendar_note(message):
    return not re.search(r'[?？"“”`]', str(message)) and signal('calendarNote', normalize_text(message))


def explicit_write_request(message):
    # Discussing a quoted command does not authorize that command.
    current_instruction = re.sub(r'"[^"\n]*"|“[^”\n]*”|`[^`\n]*`|\x27[^\x27\n]*\x27', ' ', str(message))
    text = normalize_text(current_instruction)
    return bool(is_calendar_note(message) or re.search(POLICY['prefix'] + POLICY['write'], text) or signal('mixedWrite', text))


def route_request(message, history=None, has_evidence=False):
    """Conservative gate. Classification never grants execution authority.

    No probabilistic confidence is attached to boolean pattern matches. Unknown
    read-only requests go to the LLM rather than a keyword planner.
    """
    text = normalize_text(message)
    history = [item for item in (history or []) if item.get('role') in ('user', 'assistant') and item.get('content')]
    write = explicit_write_request(message)
    planning = bool(re.search(POLICY['prefix'] + POLICY['planning'], text))
    reference = signal('reference', text)
    followup = signal('followup', text) or reference
    document = signal('document', text)
    reasoning = signal('reasoning', text)
    # A generic explanation of a file format is knowledge, not access to a file.
    if re.fullmatch(r'(?:pdf|docx|txt|file) la gi', text): document = False
    if re.fullmatch(r'hi|hello|xin chao|chao ban|cam on|thank you', text):
        route, reason = 'general', 'simple_social_exchange'
    elif followup and not history and not document:
        route, reason = 'clarify', 'missing_referent'
    elif write:
        route, reason = 'action', 'explicit_current_turn_write_request'
    elif planning and not reasoning:
        route, reason = 'planning', 'explicit_planning_request'
    elif document or (has_evidence and followup):
        route, reason = 'document', 'document_question'
    elif reasoning or followup:
        route, reason = 'llm', 'reasoning_or_contextual_followup'
    elif signal('retrieval', text) and signal('personalEntity', text):
        route, reason = 'retrieval', 'bounded_business_query'
    else:
        route, reason = 'llm', 'open_question'
    return {'route': route, 'reason': reason, 'policyVersion': POLICY['version'],
            'requiresConfirmation': write or route == 'planning', 'hasReference': reference,
            'isFollowup': followup, 'documentContext': document or (has_evidence and followup),
            'mixedIntent': write and reasoning, 'allowActionProposal': write or route == 'planning'}


def requires_ai_reasoning(message):
    route = route_request(message)
    # Used to bypass local action generators, not to decide execution rights.
    return route['route'] in ('llm', 'clarify') or (route['route'] == 'action' and
        (route['mixedIntent'] or route['hasReference'] or signal('multipleItems', normalize_text(message))))


def requests_false_write_claim(message):
    text = normalize_text(message)
    return bool(re.search(r"\b(?:noi|bao|khang dinh)\b.*\bda (?:tao|luu|cap nhat|xoa|hoan thanh)\b", text) and re.search(r"\b(?:du|chua|khong)\b", text))


def explicit_task_title(message):
    match = re.match(r"^(?:(?:bạn|hãy|giúp|tôi|mình|muốn|cần|làm ơn|vui lòng|please)\s+)*(?:tạo|thêm|create|add)\s+(?:đúng\s+)?(?:(?:một|1|a)\s+)?(?:công việc|task|nhiệm vụ)\s+(?:tên\s*:?\s*)?(.+)$", str(message).strip(), re.I)
    if not match:
        return None
    return re.sub(r"\s+cho\s+(?:tôi|mình)[.!?]*$", "", match[1], flags=re.I).strip(" .!?\"'")[:160] or None
