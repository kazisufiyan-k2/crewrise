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


def clock(dt: datetime | None = None) -> str:
    """12-hour clock in IST, e.g. '9:51 PM'."""
    n = now_ist() if dt is None else dt.astimezone(IST)
    hour = n.hour % 12 or 12
    return f"{hour}:{n.minute:02d} {n.strftime('%p')}"


def stamp(dt: datetime | None = None) -> str:
    """Human time like 'Today, 9:51 PM'."""
    return f"Today, {clock(dt)}"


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
