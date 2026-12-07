"""Writes the sample (and optionally the large) data into a database."""

from datetime import UTC, date, datetime

from sqlalchemy import Engine, insert

from accountable.db.engine import create_tables
from accountable.db.schema import activities, contacts, deals, metadata, organizations
from accountable.seed.large import build_large
from accountable.seed.sample import build_sample

TABLES = {
    "organizations": organizations,
    "contacts": contacts,
    "deals": deals,
    "activities": activities,
}
CHUNK = 2000


def _insert(engine: Engine, data: dict[str, list[dict]]) -> None:
    with engine.begin() as conn:
        for name, table in TABLES.items():
            rows = data[name]
            for start in range(0, len(rows), CHUNK):
                conn.execute(insert(table), rows[start : start + CHUNK])


def load(
    engine: Engine, today: date | None = None, large: bool = False, now: datetime | None = None
) -> None:
    """Add the sample data (and the large set) to empty tables."""
    today = today or date.today()
    now = now or datetime.now(UTC)
    sample = build_sample(today, now)
    _insert(engine, sample)
    if large:
        _insert(engine, build_large(today, now, sample))


def reset(
    engine: Engine,
    today: date | None = None,
    large: bool = False,
    now: datetime | None = None,
) -> None:
    """Wipe every table and load the sample data again."""
    metadata.drop_all(engine)
    create_tables(engine)
    load(engine, today, large, now)
