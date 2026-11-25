from datetime import date

from fastapi import APIRouter, Depends

from accountable.models.dashboard import Dashboard
from accountable.repos import dashboard as repo
from accountable.routers.deps import get_conn, get_today

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=Dashboard)
def get_dashboard(conn=Depends(get_conn), today: date = Depends(get_today)):
    return repo.build(conn, today)
