from datetime import datetime


def validate_calendar_plan(events: list[dict], hard_busy_blocks: list[dict] | None = None) -> dict:
    hard_busy_blocks = hard_busy_blocks or []
    conflicts = []

    for event in events:
        event_start = _parse_iso(event.get("start"))
        event_end = _parse_iso(event.get("end"))
        if not event_start or not event_end or event_end <= event_start:
            conflicts.append(
                {
                    "type": "INVALID_TIME",
                    "eventTitle": event.get("title") or "Lich",
                    "message": "Thoi gian bat dau/ket thuc khong hop le.",
                }
            )
            continue

        for block in hard_busy_blocks:
            block_start = _parse_iso(block.get("start"))
            block_end = _parse_iso(block.get("end"))
            if block_start and block_end and event_start < block_end and event_end > block_start:
                conflicts.append(
                    {
                        "type": "HARD_CONSTRAINT_CONFLICT",
                        "eventTitle": event.get("title") or "Lich",
                        "busyLabel": block.get("label") or "Khoang ban",
                        "message": "Lich de xuat trung voi rang buoc cung.",
                    }
                )

    # Draft events must also be mutually consistent, not just clear of existing busy blocks.
    for index, event in enumerate(events):
        start, end = _parse_iso(event.get('start')), _parse_iso(event.get('end'))
        if not start or not end or end <= start:
            continue
        for other in events[index+1:]:
            other_start, other_end = _parse_iso(other.get('start')), _parse_iso(other.get('end'))
            if other_start and other_end and other_end > other_start and start < other_end and end > other_start:
                conflicts.append({'type':'PROPOSED_EVENT_CONFLICT','eventTitle':event.get('title') or 'Lịch',
                                  'otherEventTitle':other.get('title') or 'Lịch',
                                  'message':'Hai sự kiện trong cùng bản nháp bị trùng giờ.'})
    return {
        "valid": len(conflicts) == 0,
        "conflicts": conflicts,
        "conflictCount": len(conflicts),
        "hardConstraintViolations": conflicts,
    }


def _parse_iso(value: str | None):
    try:
        parsed = datetime.fromisoformat(str(value))
        return parsed if parsed.tzinfo is not None else None
    except Exception:
        return None

