"""The queries behind each dashboard key (3.5). Grouping is done in SQL."""

from datetime import date, timedelta

from sqlalchemy import Connection, case, func, select

from accountable.db.schema import activities, deals
from accountable.repos import activities as activities_repo
from accountable.repos import pipeline as pipeline_repo
from accountable.rules import dashboard as maths
from accountable.rules.follow_ups import UPCOMING_DAYS, group_follow_up
from accountable.rules.stages import OPEN_STAGES

RECENT_COUNT = 9
_MONTH = func.strftime("%Y-%m", deals.c.close_date)


def monthly_rows(conn: Connection, today: date) -> dict[str, dict]:
    won = deals.c.stage == "Won"
    query = (
        select(
            _MONTH.label("month"),
            func.coalesce(func.sum(case((won, deals.c.value), else_=0)), 0).label("revenue_won"),
            func.coalesce(func.sum(case((won, 1), else_=0)), 0).label("deals_won"),
            func.coalesce(func.sum(case((won, 0), else_=1)), 0).label("deals_lost"),
        )
        .where(
            deals.c.stage.in_(["Won", "Lost"]),
            deals.c.close_date >= maths.first_day_of_oldest_month(today),
        )
        .group_by(_MONTH)
    )
    return {row["month"]: dict(row) for row in conn.execute(query).mappings()}


def _win_rate(conn: Connection, today: date) -> int:
    query = (
        select(deals.c.stage, func.count())
        .where(
            deals.c.stage.in_(["Won", "Lost"]),
            deals.c.close_date >= maths.win_rate_start(today),
            deals.c.close_date <= today,
        )
        .group_by(deals.c.stage)
    )
    counts = dict(conn.execute(query).all())
    return maths.win_rate(counts.get("Won", 0), counts.get("Lost", 0))


def _kpis(conn: Connection, today: date, months: list[dict], board: dict) -> dict:
    this_month, last_month = months[-1], months[-2]
    return {
        "open_value": board["total_value"],
        "open_count": board["count"],
        "expected_revenue": board["expected_revenue"],
        "revenue_won_12m": sum(m["revenue_won"] for m in months),
        "revenue_won_this_month": this_month["revenue_won"],
        "revenue_won_last_month": last_month["revenue_won"],
        "month_change_percent": maths.month_change(
            this_month["revenue_won"], last_month["revenue_won"]
        ),
        "deals_won_this_month": this_month["deals_won"],
        "win_rate_90d": _win_rate(conn, today),
    }


def _linked(row: dict) -> dict:
    if row["deal_id"] is not None:
        return {"kind": "deal", "id": row["deal_id"], "name": row["deal_name"]}
    return {"kind": "contact", "id": row["contact_id"], "name": row["contact_name"]}


def recent_activity(conn: Connection) -> list[dict]:
    rows = conn.execute(activities_repo.select_rows().limit(RECENT_COUNT)).mappings()
    return [
        {
            "id": r["id"],
            "type": r["type"],
            "description": r["description"],
            "occurred_at": r["occurred_at"],
            "linked": _linked(r),
        }
        for r in rows
    ]


def follow_ups(conn: Connection, today: date) -> dict:
    query = (
        activities_repo.select_rows(
            activities.c.follow_up_date.isnot(None),
            activities.c.follow_up_done.is_(False),
            activities.c.follow_up_date <= today + timedelta(days=UPCOMING_DAYS),
        )
        .order_by(None)
        .order_by(activities.c.follow_up_date, activities.c.id)
    )
    groups = {"overdue": [], "due_today": [], "upcoming": []}
    for row in conn.execute(query).mappings():
        group = group_follow_up(row["follow_up_date"], row["follow_up_done"], today)
        if group:
            groups[group].append(
                {
                    "id": row["id"],
                    "type": row["type"],
                    "description": row["description"],
                    "follow_up_date": row["follow_up_date"],
                    "days": abs((row["follow_up_date"] - today).days),
                    "linked": _linked(row),
                }
            )
    return groups


def build(conn: Connection, today: date) -> dict:
    columns = pipeline_repo.stage_totals(conn)
    board = pipeline_repo.board_totals(columns)
    months = maths.fill_months(today, monthly_rows(conn, today))
    values = {c["stage"]: c["total_value"] for c in columns}
    counts = {c["stage"]: c["count"] for c in columns}
    return {
        "kpis": _kpis(conn, today, months, board),
        "monthly": months,
        "funnel": maths.funnel(values, counts),
        "stages": [
            {
                "stage": c["stage"],
                "count": c["count"],
                "value": c["total_value"],
                "expected_revenue": c["expected_revenue"],
            }
            for c in columns
            if c["stage"] in OPEN_STAGES
        ],
        "recent_activity": recent_activity(conn),
        "follow_ups": follow_ups(conn, today),
    }
