import re
from .text import normalize_text
from .routing_policy import route_request, POLICY


def detect_intents(context: dict) -> dict:
    normalized = context.get("normalizedMessage") or normalize_text(context.get("message"))
    route = route_request(context.get('message', ''), context.get('recentMessages', []))
    if route['route'] != 'planning':
        primary = {'general':'GENERAL_CONVERSATION', 'llm':'GENERAL_CONVERSATION', 'document':'DOCUMENT_QA', 'clarify':'CLARIFY',
                   'retrieval':'TASK_OVERVIEW', 'action':'CREATE_TASK_DRAFT'}[route['route']]
        # Existing mutation taxonomy; matching requires explicit action authority.
        if route['route'] == 'action':
            for words, intent in [('xoa', 'DELETE_TASK'), ('hoan thanh', 'COMPLETE_TASK'),
                                  ('cap nhat|sua|doi', 'UPDATE_TASK')]:
                if re.search(POLICY['prefix'] + r'(?:' + words + r')\b', normalized):
                    primary = intent
                    break
        return {'primaryIntent':primary,'secondaryIntents':[], 'language':'vi',
                'routingMethod':'deterministic-policy', 'routingReason':route['reason']}
    return {'primaryIntent':'CREATE_STUDY_PLAN' if 'ielts' in normalized else 'CREATE_STUDY_WORK_PLAN',
            'secondaryIntents':[], 'language':'vi', 'routingMethod':'deterministic-policy',
            'routingReason':route['reason']}
