from datetime import date

from fastapi import APIRouter, Depends, Query, Response

from accountable.db.schema import contacts, organizations
from accountable.models.common import ListParams, Page
from accountable.models.deals import DealCreate, DealRow, DealUpdate, Stage
from accountable.models.pipeline import MoveRequest, MoveResult
from accountable.repos import deals as repo
from accountable.repos import pipeline as pipeline_repo
from accountable.repos.common import require_exists
from accountable.routers.deps import found, get_conn, get_today, validate_merged

router = APIRouter(prefix="/deals", tags=["deals"])


@router.get("", response_model=Page[DealRow])
def list_deals(
    params: ListParams = Depends(),
    stage: list[Stage] = Query([]),
    late: bool = Query(False),
    conn=Depends(get_conn),
    today: date = Depends(get_today),
):
    items, total = repo.list_page(conn, params, stage, late, today)
    return {"items": items, "total": total, "page": params.page, "page_size": params.page_size}


@router.post("", status_code=201, response_model=DealRow)
def create_deal(body: DealCreate, conn=Depends(get_conn), today: date = Depends(get_today)):
    values = body.model_dump()
    require_exists(
        conn, organizations, values["organization_id"], "organization_id", "organization"
    )
    require_exists(conn, contacts, values["contact_id"], "contact_id", "contact")
    return repo.get_row(conn, repo.create(conn, values, today), today)


@router.get("/{deal_id}")
def get_deal(deal_id: int, conn=Depends(get_conn), today: date = Depends(get_today)):
    deal = found(repo.detail(conn, deal_id, today), "Deal")
    organization = None
    if deal["organization_id"] is not None:
        organization = {"id": deal["organization_id"], "name": deal["organization_name"]}
    contact = None
    if deal["contact_id"] is not None:
        contact = {"id": deal["contact_id"], "name": deal["contact_name"]}
    return {**deal, "organization": organization, "contact": contact}


@router.patch("/{deal_id}", response_model=DealRow)
def update_deal(
    deal_id: int, body: DealUpdate, conn=Depends(get_conn), today: date = Depends(get_today)
):
    current = found(repo.raw(conn, deal_id), "Deal")
    changes = body.model_dump(exclude_unset=True)
    merged = validate_merged(DealCreate, current, changes)
    require_exists(
        conn, organizations, merged["organization_id"], "organization_id", "organization"
    )
    require_exists(conn, contacts, merged["contact_id"], "contact_id", "contact")
    repo.update(conn, deal_id, current, merged, changes, today)
    return repo.get_row(conn, deal_id, today)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn=Depends(get_conn)):
    found(repo.delete(conn, deal_id) or None, "Deal")
    return Response(status_code=204)


@router.get("/{deal_id}/delete-impact")
def delete_impact(deal_id: int, conn=Depends(get_conn)):
    found(repo.raw(conn, deal_id), "Deal")
    return repo.delete_impact(conn, deal_id)


@router.post("/{deal_id}/move", response_model=MoveResult)
def move_deal(
    deal_id: int, body: MoveRequest, conn=Depends(get_conn), today: date = Depends(get_today)
):
    return found(pipeline_repo.move(conn, deal_id, body, today), "Deal")
