from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

try:
    IST = ZoneInfo("Asia/Kolkata")
except ZoneInfoNotFoundError:
    try:
        IST = ZoneInfo("Asia/Calcutta")
    except ZoneInfoNotFoundError:
        IST = timezone(timedelta(hours=5, minutes=30), name="IST")


def now_ist() -> datetime:
    return datetime.now(IST)


def clock() -> str:
    return now_ist().strftime("%H:%M")


def stamp() -> str:
    """Human time like 'Today, 10:21'."""
    n = now_ist()
    return f"Today, {n.strftime('%H:%M')}"


def iso() -> str:
    return now_ist().isoformat()


def relative(from_iso: str | None = None) -> str:
    if not from_iso:
        return "Just now"
    try:
        raw = from_iso.replace("Z", "+00:00")
        dt = datetime.fromisoformat(raw)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        seconds = int((now_ist() - dt.astimezone(IST)).total_seconds())
    except ValueError:
        return "Just now"
    if seconds < 45:
        return "Just now"
    if seconds < 90:
        return "1 min ago"
    if seconds < 3600:
        return f"{seconds // 60} min ago"
    if seconds < 5400:
        return "1 h ago"
    if seconds < 86400:
        return f"{seconds // 3600} h ago"
    if seconds < 172800:
        return "Yesterday"
    return f"{seconds // 86400} days ago"
