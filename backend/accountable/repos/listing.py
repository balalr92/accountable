"""One helper for search, sort, paging and the total of every list (R-20)."""

from sqlalchemy import Connection, func, or_, select

from accountable.models.common import ListParams
from accountable.rules.stages import RuleViolation


def search_clause(columns: list, text: str):
    needle = text.lower()
    return or_(*[func.lower(column).contains(needle, autoescape=True) for column in columns])


def _ordering(params: ListParams, sort_map: dict, default: list, id_column) -> list:
    if params.sort is None:
        return [*default, id_column.asc()]
    if params.sort not in sort_map:
        raise RuleViolation("sort", f"Can't sort by {params.sort}", where="query")
    expression = sort_map[params.sort]
    direction = expression.desc() if params.order == "desc" else expression.asc()
    return [expression.is_(None), direction, id_column.asc()]  # empty values last


def paginate(
    conn: Connection,
    columns: list,
    from_clause,
    wheres: list,
    search_columns: list,
    sort_map: dict,
    default_order: list,
    params: ListParams,
    id_column,
) -> tuple[list[dict], int]:
    conditions = list(wheres)
    if params.q:
        conditions.append(search_clause(search_columns, params.q))
    order_by = _ordering(params, sort_map, default_order, id_column)
    total = conn.execute(
        select(func.count()).select_from(from_clause).where(*conditions)
    ).scalar_one()
    query = (
        select(*columns)
        .select_from(from_clause)
        .where(*conditions)
        .order_by(*order_by)
        .limit(params.page_size)
        .offset((params.page - 1) * params.page_size)
    )
    return [dict(row) for row in conn.execute(query).mappings()], total
