from datetime import date

from fastapi import APIRouter, Depends, Query, Response

from accountable.models.common import ListParams, Page
from accountable.models.organizations import (
    Duplicate,
    OrganizationCreate,
    OrganizationRow,
    OrganizationUpdate,
)
from accountable.repos import organizations as repo
from accountable.routers.deps import found, get_conn, get_today, validate_merged

router = APIRouter(prefix="/organizations", tags=["organizations"])


@router.get("", response_model=Page[OrganizationRow])
def list_organizations(params: ListParams = Depends(), conn=Depends(get_conn)):
    items, total = repo.list_page(conn, params)
    return {"items": items, "total": total, "page": params.page, "page_size": params.page_size}


@router.get("/duplicates", response_model=list[Duplicate])
def duplicates(name: str, exclude_id: int | None = Query(None), conn=Depends(get_conn)):
    return repo.duplicates(conn, name, exclude_id)


@router.post("", status_code=201)
def create_organization(body: OrganizationCreate, conn=Depends(get_conn)):
    return repo.get_row(conn, repo.create(conn, body.model_dump()))


@router.get("/{organization_id}")
def get_organization(
    organization_id: int, conn=Depends(get_conn), today: date = Depends(get_today)
):
    return found(repo.detail(conn, organization_id, today), "Organization")


@router.patch("/{organization_id}")
def update_organization(organization_id: int, body: OrganizationUpdate, conn=Depends(get_conn)):
    current = found(repo.raw(conn, organization_id), "Organization")
    changes = body.model_dump(exclude_unset=True)
    merged = validate_merged(OrganizationCreate, current, changes)
    repo.update(conn, organization_id, {key: merged[key] for key in changes})
    return repo.get_row(conn, organization_id)


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: int, conn=Depends(get_conn)):
    found(repo.delete(conn, organization_id) or None, "Organization")
    return Response(status_code=204)


@router.get("/{organization_id}/delete-impact")
def delete_impact(organization_id: int, conn=Depends(get_conn)):
    found(repo.raw(conn, organization_id), "Organization")
    return repo.delete_impact(conn, organization_id)
