"""Shared model pieces: list params, the page envelope and field cleaners."""

from typing import Annotated, Generic, Literal, TypeVar

from fastapi import Query
from accountable.rules.stages import RuleViolation
from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    ValidationError,
)

T = TypeVar("T")

PAGE_SIZES = (25, 50, 100)


def _blank_to_none(value: str | None) -> str | None:
    if value is None:
        return None
    value = value.strip()
    return value or None


def _add_https(value: str | None) -> str | None:
    value = _blank_to_none(value)
    if value is None or "://" in value:
        return value
    return f"https://{value}"


Required = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Optional = Annotated[str | None, AfterValidator(_blank_to_none)]
Website = Annotated[str | None, AfterValidator(_add_https)]
Whole = Annotated[int, Field(strict=True, ge=0)]
Percent = Annotated[int, Field(strict=True, ge=0, le=100)]


class Model(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class Page(Model, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int


class ListParams:
    """Query parameters every list endpoint takes (R-20)."""

    def __init__(
        self,
        q: str | None = Query(None),
        sort: str | None = Query(None),
        order: Literal["asc", "desc"] = Query("asc"),
        page: int = Query(1, ge=1),
        page_size: int = Query(25),
    ):
        if page_size not in PAGE_SIZES:
            raise RuleViolation("page_size", "Rows per page must be 25, 50 or 100", where="query")
        self.q = (q or "").strip()
        self.sort = sort
        self.order = order
        self.page = page
        self.page_size = page_size


def reject_nulls(values: dict, fields: tuple[str, ...]) -> None:
    """For partial updates: a required field may be left out but not emptied."""
    if not isinstance(values, dict):
        return
    for field in fields:
        if field in values and values[field] is None:
            raise ValueError(f"{field} can't be empty")


def error_list(error: ValidationError) -> list[dict]:
    """Pydantic errors in the shape FastAPI sends for a bad body."""
    errors = error.errors(include_url=False, include_context=False, include_input=False)
    return [{**item, "loc": ["body", *item["loc"]]} for item in errors]
