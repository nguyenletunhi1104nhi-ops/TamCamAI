from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


def user_zone(timezone_name="Asia/Ho_Chi_Minh"):
    try:
        return timezone.utc if timezone_name == "UTC" else ZoneInfo(timezone_name or "Asia/Ho_Chi_Minh")
    except (ZoneInfoNotFoundError, ValueError, TypeError):
        return timezone(timedelta(hours=7))


def user_today(timezone_name="Asia/Ho_Chi_Minh", now=None):
    """Resolve relative task dates in the user's timezone, not the server's UTC date."""
    zone = user_zone(timezone_name)
    return (now.astimezone(zone) if now is not None else datetime.now(zone)).date()
