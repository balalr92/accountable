"""Organizations: list with counts, detail, create, update, delete and duplicates."""

from datetime import date

from sqlalchemy import Connection, func, select

from accountable.db.schema import contacts, deals, organizations
from accountable.models.common import ListParams
from accountable.repos import contacts as contacts_repo
from accountable.repos import deals as deals_repo
from accountable.repos.common import (
    count_where,
    delete_row,
    get_raw,
    insert_row,
    open_stage_condition,
    update_row,
)
from accountable.repos.listing import paginate
from accountable.rules.money import group_expected_revenue
from accountable.rules.stages import is_open

_contact_count = (
    select(func.count()).where(contacts.c.organization_id == organizations.c.id).scalar_subquery()
)
_deal_count = (
    select(func.count()).where(deals.c.organization_id == organizations.c.id).scalar_subquery()
)
_open_value = (
    select(func.coalesce(func.sum(deals.c.value), 0))
    .where(deals.c.organization_id == organizations.c.id, open_stage_condition())
    .scalar_subquery()
)
_COLUMNS = [
    organizations.c.id,
    organizations.c.name,
    organizations.c.website,
    organizations.c.industry,
    organizations.c.notes,
    _contact_count.label("contact_count"),
    _deal_count.label("deal_count"),
    _open_value.label("open_value"),
    organizations.c.created_at,
    organizations.c.updated_at,
]
_SORTS = {
    "name": func.lower(organizations.c.name),
    "industry": func.lower(organizations.c.industry),
    "contact_count": _contact_count,
    "deal_count": _deal_count,
    "open_value": _open_value,
    "created_at": organizations.c.created_at,
}
_SEARCH = [organizations.c.name, organizations.c.industry, organizations.c.website]


def get_row(conn: Connection, organization_id: int) -> dict | None:
    query = select(*_COLUMNS).where(organizations.c.id == organization_id)
    row = conn.execute(query).mappings().first()
    return dict(row) if row else None


def list_page(conn: Connection, params: ListParams) -> tuple[list[dict], int]:
    return paginate(
        conn,
        _COLUMNS,
        organizations,
        [],
        _SEARCH,
        _SORTS,
        [func.lower(organizations.c.name).asc()],
        params,
        organizations.c.id,
    )


def detail(conn: Connection, organization_id: int, today: date) -> dict | None:
    row = get_row(conn, organization_id)
    if row is None:
        return None
    its_deals = deals_repo.for_organization(conn, organization_id, today)
    open_deals = [d for d in its_deals if is_open(d["stage"])]
    return {
        **row,
        "contacts": contacts_repo.for_organization(conn, organization_id),
        "deals": its_deals,
        "expected_revenue": group_expected_revenue(
            [(d["value"], d["probability"]) for d in open_deals]
        ),
    }


def create(conn: Connection, values: dict) -> int:
    return insert_row(conn, organizations, values)


def update(conn: Connection, organization_id: int, values: dict) -> None:
    update_row(conn, organizations, organization_id, values)


def delete(conn: Connection, organization_id: int) -> bool:
    return delete_row(conn, organizations, organization_id)


def raw(conn: Connection, organization_id: int) -> dict | None:
    return get_raw(conn, organizations, organization_id)


def delete_impact(conn: Connection, organization_id: int) -> dict:
    return {
        "contacts": count_where(conn, contacts, contacts.c.organization_id == organization_id),
        "deals": count_where(conn, deals, deals.c.organization_id == organization_id),
    }


def duplicates(conn: Connection, name: str, exclude_id: int | None) -> list[dict]:
    query = select(organizations.c.id, organizations.c.name).where(
        func.lower(organizations.c.name) == name.strip().lower()
    )
    if exclude_id is not None:
        query = query.where(organizations.c.id != exclude_id)
    return [dict(r) for r in conn.execute(query.order_by(organizations.c.id)).mappings()]
