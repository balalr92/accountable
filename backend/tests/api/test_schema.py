from datetime import UTC, date, datetime

import pytest
from sqlalchemy import insert, text
from sqlalchemy.exc import IntegrityError

from accountable.db.engine import create_tables, make_engine
from accountable.db.schema import activities, deals


@pytest.fixture
def engine(db_path):
    engine = make_engine(db_path)
    create_tables(engine)
    yield engine
    engine.dispose()


def test_foreign_keys_are_on_for_every_connection(engine):
    for _ in range(3):
        with engine.connect() as conn:
            assert conn.execute(text("PRAGMA foreign_keys")).scalar() == 1


def test_foreign_key_is_enforced(engine):
    with pytest.raises(IntegrityError), engine.begin() as conn:
        conn.execute(
            insert(deals).values(
                name="x",
                organization_id=999,
                stage="New",
                value=1,
                probability=10,
                close_date=date(2026, 12, 1),
                position=1.0,
            )
        )


@pytest.mark.parametrize("links", [{}, {"contact_id": 1, "deal_id": 1}])
def test_check_constraint_rejects_both_or_neither_link(engine, links):
    values = {
        "type": "note",
        "description": "x",
        "occurred_at": datetime(2026, 11, 21, 10, tzinfo=UTC),
        **links,
    }
    with pytest.raises(IntegrityError), engine.begin() as conn:
        conn.execute(insert(activities).values(**values))
