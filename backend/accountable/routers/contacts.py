from datetime import date

from fastapi import APIRouter, Depends, Query, Response

from accountable.db.schema import organizations
from accountable.models.common import ListParams, Page
from accountable.models.contacts import ContactCreate, ContactRow, ContactUpdate, Status
from accountable.models.organizations import Duplicate
from accountable.repos import contacts as repo
from accountable.repos.common import require_exists
from accountable.routers.deps import found, get_conn, get_today, validate_merged

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("", response_model=Page[ContactRow])
def list_contacts(
    params: ListParams = Depends(),
    status: list[Status] = Query([]),
    conn=Depends(get_conn),
):
    items, total = repo.list_page(conn, params, status)
    return {"items": items, "total": total, "page": params.page, "page_size": params.page_size}


@router.get("/duplicates", response_model=list[Duplicate])
def duplicates(email: str, exclude_id: int | None = Query(None), conn=Depends(get_conn)):
    return repo.duplicates(conn, email, exclude_id)


@router.post("", status_code=201, response_model=ContactRow)
def create_contact(body: ContactCreate, conn=Depends(get_conn)):
    values = body.model_dump()
    require_exists(
        conn, organizations, values["organization_id"], "organization_id", "organization"
    )
    return repo.get_row(conn, repo.create(conn, values))


@router.get("/{contact_id}")
def get_contact(contact_id: int, conn=Depends(get_conn), today: date = Depends(get_today)):
    return found(repo.detail(conn, contact_id, today), "Contact")


@router.patch("/{contact_id}", response_model=ContactRow)
def update_contact(contact_id: int, body: ContactUpdate, conn=Depends(get_conn)):
    current = found(repo.raw(conn, contact_id), "Contact")
    changes = body.model_dump(exclude_unset=True)
    merged = validate_merged(ContactCreate, current, changes)
    require_exists(
        conn, organizations, merged["organization_id"], "organization_id", "organization"
    )
    repo.update(conn, contact_id, {key: merged[key] for key in changes})
    return repo.get_row(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn=Depends(get_conn)):
    found(repo.delete(conn, contact_id) or None, "Contact")
    return Response(status_code=204)


@router.get("/{contact_id}/delete-impact")
def delete_impact(contact_id: int, conn=Depends(get_conn)):
    found(repo.raw(conn, contact_id), "Contact")
    return repo.delete_impact(conn, contact_id)
