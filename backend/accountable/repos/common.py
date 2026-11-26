"""Small helpers every repo shares."""

from sqlalchemy import Connection, Table, delete, func, insert, select, update

from accountable.db.schema import deals
from accountable.rules.stages import OPEN_STAGES, RuleViolation


def insert_row(conn: Connection, table: Table, values: dict) -> int:
    primary_key = conn.execute(insert(table).values(**values)).inserted_primary_key
    assert primary_key is not None
    return primary_key[0]


def update_row(conn: Connection, table: Table, row_id: int, values: dict) -> None:
    if values:
        conn.execute(update(table).where(table.c.id == row_id).values(**values))


def delete_row(conn: Connection, table: Table, row_id: int) -> bool:
    return conn.execute(delete(table).where(table.c.id == row_id)).rowcount > 0


def get_raw(conn: Connection, table: Table, row_id: int) -> dict | None:
    row = conn.execute(select(table).where(table.c.id == row_id)).mappings().first()
    return dict(row) if row else None


def count_where(conn: Connection, table: Table, *conditions) -> int:
    return conn.execute(select(func.count()).select_from(table).where(*conditions)).scalar_one()


def require_exists(
    conn: Connection, table: Table, row_id: int | None, field: str, label: str
) -> None:
    if row_id is not None and get_raw(conn, table, row_id) is None:
        raise RuleViolation(field, f"That {label} no longer exists")


def top_position(conn: Connection, stage: str, exclude_id: int | None = None) -> float:
    """Position that puts a card first in a column (R-19)."""
    query = select(func.min(deals.c.position)).where(deals.c.stage == stage)
    if exclude_id is not None:
        query = query.where(deals.c.id != exclude_id)
    first = conn.execute(query).scalar_one()
    return 1.0 if first is None else first - 1


def open_stage_condition():
    return deals.c.stage.in_(OPEN_STAGES)
