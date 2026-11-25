"""Follow-up groups for the dashboard (R-14)."""

from datetime import date, timedelta

UPCOMING_DAYS = 14


def group_follow_up(follow_up_date: date | None, done: bool, today: date) -> str | None:
    """'overdue', 'due_today', 'upcoming' or None when it is not shown."""
    if follow_up_date is None or done:
        return None
    if follow_up_date < today:
        return "overdue"
    if follow_up_date == today:
        return "due_today"
    if follow_up_date <= today + timedelta(days=UPCOMING_DAYS):
        return "upcoming"
    return None
