"""Deals: list, detail, create, update (with the stage rules) and delete."""

from collections.abc import Sequence
from datetime import date

from sqlalchemy import Connection, and_, case, func, select

from accountable.db.schema import contacts, deals, organizations
from accountable.models.common import ListParams
from accountable.repos import activities as activities_repo
from accountable.repos.common import (
    delete_row,
    get_raw,
    insert_row,
    open_stage_condition,
    top_position,
    update_row,
)
from accountable.repos.listing import paginate
from accountable.rules.money import expected_revenue
from accountable.rules.stages import STAGES, apply_stage_change, is_late

_org = organizations.alias("org")
_contact = contacts.alias("ct")
_FROM = deals.outerjoin(_org, deals.c.organization_id == _org.c.id).outerjoin(
    _contact, deals.c.contact_id == _contact.c.id
)
_COLUMNS = [
    deals.c.id,
    deals.c.name,
    deals.c.organization_id,
    _org.c.name.label("organization_name"),
    deals.c.contact_id,
    _contact.c.name.label("contact_name"),
    deals.c.stage,
    deals.c.value,
    deals.c.probability,
    deals.c.close_date,
    deals.c.position,
    deals.c.created_at,
    deals.c.updated_at,
]
_STAGE_ORDER = case({stage: index for index, stage in enumerate(STAGES)}, value=deals.c.stage)
_SORTS = {
    "name": func.lower(deals.c.name),
    "organization": func.lower(_org.c.name),
    "stage": _STAGE_ORDER,
    "value": deals.c.value,
    "probability": deals.c.probability,
    "close_date": deals.c.close_date,
}


def to_row(row: dict, today: date) -> dict:
    return {
        **row,
        "expected_revenue": expected_revenue(row["value"], row["probability"]),
        "is_late": is_late(row["stage"], row["close_date"], today),
    }


def _select(*conditions):
    return select(*_COLUMNS).select_from(_FROM).where(*conditions)


def get_row(conn: Connection, deal_id: int, today: date) -> dict | None:
    row = conn.execute(_select(deals.c.id == deal_id)).mappings().first()
    return to_row(dict(row), today) if row else None


def list_page(
    conn: Connection, params: ListParams, stages: Sequence[str], late: bool, today: date
) -> tuple[list[dict], int]:
    wheres = []
    if stages:
        wheres.append(deals.c.stage.in_(stages))
    if late:
        wheres.append(and_(open_stage_condition(), deals.c.close_date < today))
    rows, total = paginate(
        conn,
        _COLUMNS,
        _FROM,
        wheres,
        [deals.c.name, _org.c.name, _contact.c.name],
        _SORTS,
        [deals.c.id.desc()],
        params,
        deals.c.id,
    )
    return [to_row(row, today) for row in rows], total


def for_organization(conn: Connection, organization_id: int, today: date) -> list[dict]:
    query = _select(deals.c.organization_id == organization_id).order_by(
        deals.c.close_date, deals.c.id
    )
    return [to_row(dict(r), today) for r in conn.execute(query).mappings()]


def for_contact(conn: Connection, contact_id: int, today: date) -> list[dict]:
    query = _select(deals.c.contact_id == contact_id).order_by(deals.c.close_date, deals.c.id)
    return [to_row(dict(r), today) for r in conn.execute(query).mappings()]


def detail(conn: Connection, deal_id: int, today: date) -> dict | None:
    row = get_row(conn, deal_id, today)
    if row is None:
        return None
    return {**row, "timeline": activities_repo.timeline_for_deal(conn, deal_id)}


def create(conn: Connection, values: dict, today: date) -> int:
    result = apply_stage_change(
        None, None, None, values["stage"], values.get("probability"), values["close_date"], today
    )
    row = {
        **values,
        "probability": result.probability,
        "close_date": result.close_date,
        "position": top_position(conn, values["stage"]),
    }
    return insert_row(conn, deals, row)


def update(
    conn: Connection, deal_id: int, current: dict, merged: dict, changes: dict, today: date
) -> None:
    """Apply a validated partial update; `merged` is current + changes."""
    result = apply_stage_change(
        current["stage"],
        current["close_date"],
        current["probability"],
        merged["stage"],
        changes.get("probability"),
        changes.get("close_date"),
        today,
    )
    values = {k: merged[k] for k in changes if k in merged}
    values.update(
        stage=merged["stage"], probability=result.probability, close_date=result.close_date
    )
    if result.stage_changed:
        values["position"] = top_position(conn, merged["stage"], exclude_id=deal_id)
        activities_repo.add_stage_change(conn, deal_id, current["stage"], merged["stage"])
    update_row(conn, deals, deal_id, values)


def delete(conn: Connection, deal_id: int) -> bool:
    return delete_row(conn, deals, deal_id)


def raw(conn: Connection, deal_id: int) -> dict | None:
    return get_raw(conn, deals, deal_id)


def delete_impact(conn: Connection, deal_id: int) -> dict:
    return {"activities": activities_repo.count_for_deal(conn, deal_id)}
