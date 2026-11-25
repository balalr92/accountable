"""Shared request dependencies and helpers for the routers."""

from collections.abc import Iterator
from datetime import date

from fastapi import HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel, ValidationError
from sqlalchemy import Connection

from accountable.models.common import error_list


def get_conn(request: Request) -> Iterator[Connection]:
    """A connection and one transaction per request."""
    with request.app.state.engine.begin() as conn:
        yield conn


def get_today(today: date | None = Query(None)) -> date:
    return today or date.today()


def found(row, label: str):
    if row is None:
        raise HTTPException(status_code=404, detail=f"{label} not found")
    return row


def validate_merged(model: type[BaseModel], current: dict, changes: dict) -> dict:
    """Check the whole record as it would be after a partial update (422 if not)."""
    try:
        merged = model(**{**current, **changes}).model_dump()
    except ValidationError as error:
        raise RequestValidationError(error_list(error)) from error
    return merged
