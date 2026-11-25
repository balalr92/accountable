from fastapi import APIRouter, Depends, HTTPException, Response

from accountable.db.schema import contacts, deals
from accountable.models.activities import ActivityCreate, ActivityRow, ActivityUpdate
from accountable.repos import activities as repo
from accountable.repos.common import require_exists
from accountable.routers.deps import found, get_conn

router = APIRouter(prefix="/activities", tags=["activities"])


def _editable(conn, activity_id: int) -> None:
    kind = found(repo.get_type(conn, activity_id), "Activity")
    if kind == "stage_change":
        raise HTTPException(status_code=409, detail="Stage changes can't be edited or deleted")


@router.post("", status_code=201, response_model=ActivityRow)
def create_activity(body: ActivityCreate, conn=Depends(get_conn)):
    values = body.model_dump()
    require_exists(conn, contacts, values["contact_id"], "contact_id", "contact")
    require_exists(conn, deals, values["deal_id"], "deal_id", "deal")
    return repo.get_row(conn, repo.create(conn, values))


@router.patch("/{activity_id}", response_model=ActivityRow)
def update_activity(activity_id: int, body: ActivityUpdate, conn=Depends(get_conn)):
    _editable(conn, activity_id)
    repo.update(conn, activity_id, body.model_dump(exclude_unset=True))
    return repo.get_row(conn, activity_id)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn=Depends(get_conn)):
    _editable(conn, activity_id)
    repo.delete(conn, activity_id)
    return Response(status_code=204)
