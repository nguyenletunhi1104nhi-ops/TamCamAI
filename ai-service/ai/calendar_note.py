"""Literal self-declared appointments: clarify missing fields, propose only after that.

No database access, invented duration, reminder or execution authority from a
document. General planning/reasoning stays on the existing AI path.
"""
import re
from datetime import date, timedelta
from .text import normalize_text
from .routing_policy import is_calendar_note
from .user_clock import user_today, user_zone

CLOCK = re.compile(r'\b(\d{1,2})(?:(h)(\d{1,2})?|:(\d{2})|\s+gio)\b')
ASK_DURATION = 'Bạn cho mình giờ kết thúc hoặc thời lượng'
FOLLOWUP = re.compile(r'^(?:(?:den|ket thuc (?:luc|vao))\s+\d{1,2}(?:h\d{0,2}|:\d{2}|\s+gio)(?:\s+(?:sang|chieu|toi))?|(?:(?:khoang|trong|keo dai)\s+)?\d{1,3}\s*(?:gio|tieng|phut))$')


def note_followup(message, history):
    safe = [item for item in (history or []) if item.get('role') in ('user', 'assistant') and item.get('content')]
    if len(safe) < 2 or safe[-1]['role'] != 'assistant' or ASK_DURATION not in safe[-1]['content'] or not FOLLOWUP.fullmatch(normalize_text(message)):
        return None
    if safe[-2]['role'] != 'user' or not is_calendar_note(safe[-2]['content']):
        return None
    return safe[-2]['content'], safe[-1]['content']


def parse_calendar_note(message, history=None, timezone_name='Asia/Ho_Chi_Minh', now=None):
    continuation = note_followup(message, history)
    if not is_calendar_note(message) and not continuation:
        return None
    original = continuation[0] if continuation else message
    text = normalize_text(original)
    zone = user_zone(timezone_name)
    today = user_today(timezone_name, now)
    day = today
    absolute = re.findall(r'\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}/\d{1,2}/\d{4})\b', text)
    if len(absolute) > 1 or ('mai' in text.split() and 'ngay kia' in text):
        return {'question': 'Bạn muốn ghi lịch vào ngày nào? Mình chưa tạo lịch.'}
    try:
        if absolute:
            raw = absolute[0]
            day = date(*reversed([int(part) for part in raw.split('/')])) if '/' in raw else date.fromisoformat(raw)
        elif 'ngay kia' in text:
            day += timedelta(days=2)
        elif re.search(r'\bmai\b', text):
            day += timedelta(days=1)
        if continuation:
            resolved = re.search(r'ngày (\d{4}-\d{2}-\d{2})', continuation[1])
            if not resolved:
                return {'question': 'Bạn xác nhận lại ngày muốn ghi lịch giúp mình nhé. Mình chưa tạo lịch.'}
            day = date.fromisoformat(resolved[1])
    except ValueError:
        return {'question': 'Ngày bạn nhập chưa hợp lệ. Bạn kiểm tra lại giúp mình nhé. Mình chưa tạo lịch.'}

    duration_text = normalize_text(message) if continuation else text
    duration = re.search(r'\b(?:trong|khoang|keo dai)\s+(\d{1,3})\s*(gio|tieng|phut)\b', duration_text)
    if continuation:
        duration = re.fullmatch(r'(?:(?:trong|khoang|keo dai)\s+)?(\d{1,3})\s*(gio|tieng|phut)', duration_text)
    clock_text = re.sub(r'\b(?:trong|khoang|keo dai)\s+\d{1,3}\s*(?:gio|tieng|phut)\b', ' ', text)
    clocks = list(CLOCK.finditer(clock_text))
    if not clocks or len(clocks) > 2:
        return {'question': 'Bạn cho mình một khung giờ cụ thể cho lịch này nhé. Mình chưa tạo lịch.'}

    def clock_value(match, body, inherited=''):
        hour, minute = int(match[1]), int(match[3] or match[4] or 0)
        if hour > 23 or minute > 59:
            raise ValueError('Invalid clock')
        before = body[max(0, match.start()-20):match.start()]
        after = body[match.end():match.end()+12]
        # A suffix belongs to this time only until the next time expression.
        after = CLOCK.split(after)[0]
        suffix = re.search(r'^\s*(sang|chieu|toi|trua)\b(?!\s+(?:co|se|phai|muon)\b)', after)
        prefix = re.findall(r'\b(?:sang|chieu|trua|toi (?:nay|mai)|buoi toi)\b', before)
        period = suffix[1] if suffix else ('toi' if 'toi' in prefix[-1] else prefix[-1]) if prefix else inherited
        if period in ('chieu', 'toi') and 1 <= hour < 12:
            hour += 12
        elif not period and hour <= 12 and match[4] is None:
            raise ValueError('Ambiguous period')
        elif period == 'sang' and hour == 12:
            raise ValueError('Ambiguous noon')
        return hour * 60 + minute, period

    try:
        start, period = clock_value(clocks[0], clock_text)
    except ValueError:
        return {'question': 'Giờ bắt đầu chưa rõ hoặc chưa hợp lệ. Bạn cho biết giờ theo dạng 24 giờ (ví dụ 09:00 hoặc 21:00) nhé. Mình chưa tạo lịch.'}
    title_match = re.search(r'(?:tôi|toi|mình|minh|tui|tớ|to)\s+(?:(?:sẽ|se)\s+)?(?:có|co)\s+(?:lịch|lich)\s*(.*)', original, re.I)
    title = title_match[1] if title_match else ''
    title = re.split(r'\s+(?:(?:bạn|ban)\s+)?(?:note|ghi(?:\s+chú)?|lưu|luu|nhắc|nhac)\b|\s+(?:vào|vao|lúc|luc|ngày|ngay|từ|tu|đến|den|trong|khoảng|khoang|kéo dài|keo dai)\b', title, maxsplit=1, flags=re.I)[0].strip(' .!,;')
    if not title or len(title) > 90:
        return {'question': 'Bạn cho mình tên hoặc nội dung ngắn gọn của lịch này nhé. Mình chưa tạo lịch.'}
    title = title[0].upper() + title[1:]
    start_time = f'{start//60:02d}:{start%60:02d}'
    end = None
    try:
        if duration:
            minutes = int(duration[1]) * (1 if duration[2] == 'phut' else 60)
            end = start + minutes
        elif continuation:
            match = CLOCK.search(normalize_text(message))
            if match:
                end, _ = clock_value(match, normalize_text(message), period)
        elif len(clocks) == 2 and re.search(r'\b(?:den|toi)\b', clock_text[clocks[0].end():clocks[1].start()]):
            end, _ = clock_value(clocks[1], clock_text, period)
        if end is not None and not (5 <= end-start <= 16*60 and end < 24*60):
            raise ValueError('Invalid duration')
    except ValueError:
        return {'question': f'Giờ kết thúc phải sau {start_time} và cùng ngày. Bạn kiểm tra lại giúp mình nhé. Mình chưa tạo lịch.'}
    if end is None:
        return {'question': f'Mình hiểu lịch “{title}” lúc {start_time} ngày {day.isoformat()}. {ASK_DURATION} nhé. Mình chưa tạo lịch và chưa đặt nhắc nhở.'}
    event = {'title': title, 'description': original, 'startDate': day.isoformat(), 'endDate': day.isoformat(),
             'startTime': start_time, 'endTime': f'{end//60:02d}:{end%60:02d}', 'allDay': False, 'timezone': str(zone), 'status': 'todo'}
    return {'event': event}
