"""The board query and the move transaction (R-09, R-19, R-21, R-28)."""

from datetime import date
from typing import Any

from sqlalchemy import Connection, func, select, update

from accountable.db.schema import deals, organizations
from accountable.models.pipeline import MoveRequest
from accountable.repos import activities as activities_repo
from accountable.repos import deals as deals_repo
from accountable.repos.common import get_raw, top_position
from accountable.rules.positions import needs_renumber, position_between, renumber
from accountable.rules.stages import OPEN_STAGES, STAGES, RuleViolation, apply_stage_change, is_late

CLOSED_CARD_LIMIT = 50
_EXPECTED = func.coalesce(func.sum((deals.c.value * deals.c.probability + 50) // 100), 0)
_CARD_COLUMNS = [
    deals.c.id,
    deals.c.name,
    organizations.c.name.label("organization_name"),
    deals.c.value,
    deals.c.probability,
    deals.c.close_date,
    deals.c.stage,
]


def stage_totals(conn: Connection) -> list[dict]:
    """Count, value and expected revenue for every stage, empty ones as zeros."""
    query = select(
        deals.c.stage,
        func.count().label("count"),
        func.coalesce(func.sum(deals.c.value), 0).label("total_value"),
        _EXPECTED.label("expected_revenue"),
    ).group_by(deals.c.stage)
    found = {row["stage"]: dict(row) for row in conn.execute(query).mappings()}
    empty = {"count": 0, "total_value": 0, "expected_revenue": 0}
    return [{"stage": s, **empty, **found.get(s, {})} for s in STAGES]


def board_totals(columns: list[dict]) -> dict:
    open_columns = [c for c in columns if c["stage"] in OPEN_STAGES]
    return {
        key: sum(c[key] for c in open_columns)
        for key in ("count", "total_value", "expected_revenue")
    }


def _cards(conn: Connection, stage: str, today: date, limit: int | None) -> list[dict]:
    query = (
        select(*_CARD_COLUMNS)
        .select_from(deals.outerjoin(organizations, deals.c.organization_id == organizations.c.id))
        .where(deals.c.stage == stage)
        .order_by(deals.c.position, deals.c.id)
    )
    if limit:
        query = query.limit(limit)
    rows = [dict(r) for r in conn.execute(query).mappings()]
    return [{**r, "is_late": is_late(r["stage"], r["close_date"], today)} for r in rows]


def board(conn: Connection, today: date) -> dict:
    columns = stage_totals(conn)
    for column in columns:
        closed = column["stage"] not in OPEN_STAGES
        column["cards"] = _cards(
            conn, column["stage"], today, CLOSED_CARD_LIMIT if closed else None
        )
    return {"columns": columns, "board": board_totals(columns)}


def _column_positions(conn: Connection, stage: str, exclude_id: int) -> list[tuple[int, float]]:
    query = (
        select(deals.c.id, deals.c.position)
        .where(deals.c.stage == stage, deals.c.id != exclude_id)
        .order_by(deals.c.position, deals.c.id)
    )
    return [(row[0], row[1]) for row in conn.execute(query)]


def _neighbour(
    conn: Connection, card_id: int | None, stage: str, deal_id: int, field: str
) -> float | None:
    if card_id is None:
        return None
    card = get_raw(conn, deals, card_id)
    if card is None or card["stage"] != stage or card_id == deal_id:
        raise RuleViolation(field, "That card isn't in the column")
    return card["position"]


def _renumber_column(conn: Connection, stage: str) -> None:
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    for card_id, position in renumber([row[0] for row in conn.execute(query)]).items():
        conn.execute(update(deals).where(deals.c.id == card_id).values(position=position))


def _drop_position(
    conn: Connection, request: MoveRequest, deal_id: int
) -> tuple[float, float | None, float | None]:
    """Position for the dropped card, with the positions of its new neighbours."""
    stage = request.stage
    if request.after_id is None and request.before_id is None:
        return top_position(conn, stage, exclude_id=deal_id), None, None
    above = _neighbour(conn, request.after_id, stage, deal_id, "after_id")
    below = _neighbour(conn, request.before_id, stage, deal_id, "before_id")
    column = _column_positions(conn, stage, deal_id)
    if above is None and below is not None:
        above = max((p for _, p in column if p < below), default=None)
    elif below is None and above is not None:
        below = min((p for _, p in column if p > above), default=None)
    return position_between(above, below), above, below


def _too_close(position: float, above: float | None, below: float | None) -> bool:
    return (above is not None and needs_renumber(above, position)) or (
        below is not None and needs_renumber(position, below)
    )


def move(conn: Connection, deal_id: int, request: MoveRequest, today: date) -> dict | None:
    current = get_raw(conn, deals, deal_id)
    if current is None:
        return None
    values: dict[str, Any] = {}
    if request.stage != current["stage"]:
        result = apply_stage_change(
            current["stage"],
            current["close_date"],
            current["probability"],
            request.stage,
            None,
            request.close_date,
            today,
        )
        values.update(
            stage=request.stage, probability=result.probability, close_date=result.close_date
        )
        activities_repo.add_stage_change(conn, deal_id, current["stage"], request.stage)
    position, above, below = _drop_position(conn, request, deal_id)
    values["position"] = position
    conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    if _too_close(position, above, below):
        _renumber_column(conn, request.stage)
    columns = stage_totals(conn)
    return {
        "deal": deals_repo.get_row(conn, deal_id, today),
        "columns": columns,
        "board": board_totals(columns),
    }
