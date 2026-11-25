"""Activities: note, call, email and the stage-change entries the server writes."""

from sqlalchemy import Connection, or_, select

from accountable.db.schema import activities, contacts, deals, utcnow
from accountable.repos.common import count_where, delete_row, get_raw, insert_row, update_row

_FROM = activities.outerjoin(contacts, activities.c.contact_id == contacts.c.id).outerjoin(
    deals, activities.c.deal_id == deals.c.id
)
_COLUMNS = [
    activities.c.id,
    activities.c.type,
    activities.c.description,
    activities.c.occurred_at,
    activities.c.contact_id,
    contacts.c.name.label("contact_name"),
    activities.c.deal_id,
    deals.c.name.label("deal_name"),
    activities.c.follow_up_date,
    activities.c.follow_up_done,
]
_NEWEST_FIRST = [activities.c.occurred_at.desc(), activities.c.id.desc()]


def select_rows(*conditions):
    return select(*_COLUMNS).select_from(_FROM).where(*conditions).order_by(*_NEWEST_FIRST)


def get_row(conn: Connection, activity_id: int) -> dict | None:
    row = conn.execute(select_rows(activities.c.id == activity_id)).mappings().first()
    return dict(row) if row else None


def get_type(conn: Connection, activity_id: int) -> str | None:
    row = get_raw(conn, activities, activity_id)
    return row["type"] if row else None


def create(conn: Connection, values: dict) -> int:
    return insert_row(conn, activities, {**values, "follow_up_done": False})


def update(conn: Connection, activity_id: int, values: dict) -> None:
    update_row(conn, activities, activity_id, values)


def delete(conn: Connection, activity_id: int) -> bool:
    return delete_row(conn, activities, activity_id)


def add_stage_change(conn: Connection, deal_id: int, old_stage: str, new_stage: str) -> None:
    insert_row(
        conn,
        activities,
        {
            "type": "stage_change",
            "description": f"Moved from {old_stage} to {new_stage}",
            "occurred_at": utcnow(),
            "deal_id": deal_id,
            "follow_up_done": False,
        },
    )


def timeline_for_deal(conn: Connection, deal_id: int) -> list[dict]:
    return [dict(r) for r in conn.execute(select_rows(activities.c.deal_id == deal_id)).mappings()]


def timeline_for_contact(conn: Connection, contact_id: int) -> list[dict]:
    """The contact's own activities plus those on deals where they are the main contact."""
    their_deals = select(deals.c.id).where(deals.c.contact_id == contact_id)
    condition = or_(activities.c.contact_id == contact_id, activities.c.deal_id.in_(their_deals))
    return [dict(r) for r in conn.execute(select_rows(condition)).mappings()]


def count_for_contact(conn: Connection, contact_id: int) -> int:
    return count_where(conn, activities, activities.c.contact_id == contact_id)


def count_for_deal(conn: Connection, deal_id: int) -> int:
    return count_where(conn, activities, activities.c.deal_id == deal_id)

