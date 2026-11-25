from datetime import date

from fastapi import APIRouter, Depends

from accountable.models.pipeline import Board
from accountable.repos import pipeline as repo
from accountable.routers.deps import get_conn, get_today

router = APIRouter(prefix="/pipeline", tags=["pipeline"])


@router.get("", response_model=Board)
def get_board(conn=Depends(get_conn), today: date = Depends(get_today)):
    return repo.board(conn, today)
