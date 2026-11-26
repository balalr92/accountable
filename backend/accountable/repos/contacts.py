"""Contacts: list, detail with timeline, create, update, delete and duplicates."""

from collections.abc import Sequence
from datetime import date

from sqlalchemy import Connection, func, select

from accountable.db.schema import contacts, deals, organizations
from accountable.models.common import ListParams
from accountable.repos import activities as activities_repo
from accountable.repos import deals as deals_repo
from accountable.repos.common import (
    count_where,
    delete_row,
    get_raw,
    insert_row,
    update_row,
)
from accountable.repos.listing import paginate

_FROM = contacts.outerjoin(organizations, contacts.c.organization_id == organizations.c.id)
_COLUMNS = [
    contacts.c.id,
    contacts.c.name,
    contacts.c.email,
    contacts.c.phone,
    contacts.c.job_title,
    contacts.c.organization_id,
    organizations.c.name.label("organization_name"),
    contacts.c.status,
    contacts.c.created_at,
    contacts.c.updated_at,
]
_SORTS = {
    "name": func.lower(contacts.c.name),
    "email": func.lower(contacts.c.email),
    "organization": func.lower(organizations.c.name),
    "status": contacts.c.status,
    "created_at": contacts.c.created_at,
}
_SEARCH = [
    contacts.c.name,
    contacts.c.email,
    contacts.c.phone,
    contacts.c.job_title,
    organizations.c.name,
]


def _select(*conditions):
    return select(*_COLUMNS).select_from(_FROM).where(*conditions)


def get_row(conn: Connection, contact_id: int) -> dict | None:
    row = conn.execute(_select(contacts.c.id == contact_id)).mappings().first()
    return dict(row) if row else None


def list_page(
    conn: Connection, params: ListParams, statuses: Sequence[str]
) -> tuple[list[dict], int]:
    wheres = [contacts.c.status.in_(statuses)] if statuses else []
    return paginate(
        conn,
        _COLUMNS,
        _FROM,
        wheres,
        _SEARCH,
        _SORTS,
        [func.lower(contacts.c.name).asc()],
        params,
        contacts.c.id,
    )


def for_organization(conn: Connection, organization_id: int) -> list[dict]:
    query = _select(contacts.c.organization_id == organization_id).order_by(
        func.lower(contacts.c.name), contacts.c.id
    )
    return [dict(r) for r in conn.execute(query).mappings()]


def detail(conn: Connection, contact_id: int, today: date) -> dict | None:
    row = get_row(conn, contact_id)
    if row is None:
        return None
    organization = None
    if row["organization_id"] is not None:
        organization = {"id": row["organization_id"], "name": row["organization_name"]}
    return {
        **row,
        "organization": organization,
        "deals": deals_repo.for_contact(conn, contact_id, today),
        "timeline": activities_repo.timeline_for_contact(conn, contact_id),
    }


def create(conn: Connection, values: dict) -> int:
    return insert_row(conn, contacts, values)


def update(conn: Connection, contact_id: int, values: dict) -> None:
    update_row(conn, contacts, contact_id, values)


def delete(conn: Connection, contact_id: int) -> bool:
    return delete_row(conn, contacts, contact_id)


def raw(conn: Connection, contact_id: int) -> dict | None:
    return get_raw(conn, contacts, contact_id)


def delete_impact(conn: Connection, contact_id: int) -> dict:
    return {
        "activities": activities_repo.count_for_contact(conn, contact_id),
        "deals": count_where(conn, deals, deals.c.contact_id == contact_id),
    }


def duplicates(conn: Connection, email: str, exclude_id: int | None) -> list[dict]:
    query = select(contacts.c.id, contacts.c.name, contacts.c.email).where(
        func.lower(contacts.c.email) == email.strip().lower()
    )
    if exclude_id is not None:
        query = query.where(contacts.c.id != exclude_id)
    return [dict(r) for r in conn.execute(query.order_by(contacts.c.id)).mappings()]
