from .history_selection import contextual_followup, select_history
from .routing_policy import signal
from .text import normalize_text


def resolve_references(context: dict, request_analysis: dict) -> dict:
    message = context.get('message') or context.get('normalizedMessage') or ''
    has_reference = signal('reference', normalize_text(message))
    history = select_history(message, context.get('recentMessages') or [])
    anchor = next((item for item in reversed(history)
                   if item['role'] == 'user' and not contextual_followup(item['content'])), None)
    mutation = request_analysis.get('primaryIntent') in {
        'UPDATE_TASK','DELETE_TASK','COMPLETE_TASK','UPDATE_CALENDAR_EVENT','DELETE_CALENDAR_EVENTS'}
    # A conversational topic does not identify a database record.
    return {'hasReference':has_reference,
            'resolvedReferences':[{'type':'conversation_topic','value':anchor['content'][:500],
                                   'source':'recent_user_message'}] if anchor else [],
            'resolutionMethod':'latest_explicit_user_topic',
            'needsClarification':has_reference and (mutation or not anchor)}
