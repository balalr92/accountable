"""Plain maths behind the dashboard figures."""

from datetime import date, timedelta

from accountable.rules.stages import OPEN_STAGES, STAGES

WIN_RATE_DAYS = 90
FUNNEL_STAGES = [*OPEN_STAGES, "Won"]


def month_key(day: date) -> str:
    return f"{day.year:04d}-{day.month:02d}"


def month_buckets(today: date, count: int = 12) -> list[str]:
    """Month keys ('2026-11') oldest first, ending in today's month."""
    year, month = today.year, today.month
    keys = []
    for _ in range(count):
        keys.append(f"{year:04d}-{month:02d}")
        month -= 1
        if month == 0:
            year, month = year - 1, 12
    return keys[::-1]


def first_day_of_oldest_month(today: date, count: int = 12) -> date:
    year, month = map(int, month_buckets(today, count)[0].split("-"))
    return date(year, month, 1)


def previous_month_key(today: date) -> str:
    return month_buckets(today, 2)[0]


def fill_months(today: date, rows: dict[str, dict]) -> list[dict]:
    """One entry per month bucket; months with nothing become zeros."""
    empty = {"revenue_won": 0, "deals_won": 0, "deals_lost": 0}
    return [{"month": key, **{**empty, **rows.get(key, {})}} for key in month_buckets(today)]


def funnel(value_by_stage: dict[str, int], deals_by_stage: dict[str, int]) -> list[dict]:
    """Value and deal count at each stage or any later one, leaving out Lost."""
    result = []
    for index, stage in enumerate(FUNNEL_STAGES):
        later = [s for s in STAGES[index:] if s != "Lost"]
        result.append(
            {
                "stage": stage,
                "value": sum(value_by_stage.get(s, 0) for s in later),
                "deals": sum(deals_by_stage.get(s, 0) for s in later),
            }
        )
    return result


def win_rate(won: int, lost: int) -> int:
    """Whole percent of closed deals that were won; 0 when none closed."""
    closed = won + lost
    return 0 if closed == 0 else (won * 200 + closed) // (2 * closed)


def month_change(this_month: int, last_month: int) -> int | None:
    """Whole percent change on last month, None when last month was $0."""
    if last_month == 0:
        return None
    return round((this_month - last_month) * 100 / last_month)  # whole percent


def win_rate_start(today: date) -> date:
    return today - timedelta(days=WIN_RATE_DAYS)
