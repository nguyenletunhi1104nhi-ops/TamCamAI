import re
from .text import normalize_text


def requires_ai_reasoning(message):
    return bool(re.match(r"^(?:(?:ban|hay|giup toi|giup minh|please|can you|could you)\s+)*(?:giai thich|tai sao|vi sao|lap luan|so sanh|phan tich|danh gia|explain|why|compare|analy[sz]e|evaluate)\b", normalize_text(message)))


def requests_false_write_claim(message):
    text = normalize_text(message)
    return bool(re.search(r"\b(?:noi|bao|khang dinh)\b.*\bda (?:tao|luu|cap nhat|xoa|hoan thanh)\b", text) and re.search(r"\b(?:du|chua|khong)\b", text))


def explicit_task_title(message):
    match = re.match(r"^(?:(?:hãy|giúp tôi|giúp mình|please)\s+)*(?:tạo|thêm|create|add)\s+(?:(?:một|1|a)\s+)?(?:công việc|task|nhiệm vụ)\s+(.+)$", str(message).strip(), re.I)
    if not match:
        return None
    return re.sub(r"\s+cho\s+(?:tôi|mình)[.!?]*$", "", match[1], flags=re.I).strip(" .!?\"'")[:160] or None
