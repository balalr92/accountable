from collections import Counter
from datetime import timedelta

import pytest
from conftest import TODAY, open_client
from factories import get, make_org
from sqlalchemy import func, select

from accountable.db.engine import create_tables, make_engine
from accountable.db.schema import activities, contacts, deals, organizations
from accountable.rules.follow_ups import group_follow_up
from accountable.rules.stages import OPEN_STAGES, is_late
from accountable.seed.__main__ import main as seed_main
from accountable.seed.loader import load, reset


@pytest.fixture
def engine(db_path):
    engine = make_engine(db_path)
    create_tables(engine)
    yield engine
    engine.dispose()


def rows(engine, table):
    with engine.connect() as conn:
        return [dict(r) for r in conn.execute(select(table)).mappings()]


def without_timestamps(items):
    return [
        {k: v for k, v in item.items() if k not in ("created_at", "updated_at")} for item in items
    ]


def count(engine, table) -> int:
    with engine.connect() as conn:
        return conn.execute(select(func.count()).select_from(table)).scalar_one()


def test_app_on_a_missing_file_creates_and_seeds_it(db_path):
    client = open_client(db_path, seed=True)
    try:
        page = get(client, "/api/organizations", page_size=100)
        assert page["total"] == 25
    finally:
        client.__exit__(None, None, None)


def test_app_on_a_seeded_file_does_not_reseed(db_path):
    first = open_client(db_path, seed=True)
    org = make_org(first, name="Added after seeding")
    first.__exit__(None, None, None)
    second = open_client(db_path, seed=True)
    try:
        page = get(second, "/api/organizations", page_size=100)
        assert page["total"] == 26
        assert org["id"] in {o["id"] for o in page["items"]}
    finally:
        second.__exit__(None, None, None)


def test_emptied_tables_are_not_reseeded_on_restart(db_path):
    first = open_client(db_path, seed=True)
    for deal in get(first, "/api/deals", page_size=100)["items"]:
        first.delete(f"/api/deals/{deal['id']}")
    first.__exit__(None, None, None)
    second = open_client(db_path, seed=True)
    try:
        assert get(second, "/api/organizations")["total"] == 25
        assert get(second, "/api/deals")["total"] == 0
    finally:
        second.__exit__(None, None, None)


@pytest.fixture
def sample(engine):
    load(engine, today=TODAY)
    return engine


def test_sample_counts_and_shape(sample):
    orgs, people, all_deals = (
        rows(sample, organizations),
        rows(sample, contacts),
        rows(sample, deals),
    )
    assert len(orgs) == 25
    assert 6 <= len({o["industry"] for o in orgs}) <= 8
    assert len(people) == 80
    status = Counter(p["status"] for p in people)
    assert (status["lead"], status["qualified"], status["customer"]) == (32, 20, 28)
    assert 1 <= sum(1 for p in people if p["organization_id"] is None) <= 6
    assert len(all_deals) == 60
    stages = Counter(d["stage"] for d in all_deals)
    assert sum(stages[s] for s in OPEN_STAGES) in range(23, 28)
    assert (stages["Won"], stages["Lost"]) == (22, 13)
    assert all(5_000 <= d["value"] <= 100_000 for d in all_deals)


def test_every_stage_is_present_and_four_open_deals_are_late(sample):
    all_deals = rows(sample, deals)
    assert {d["stage"] for d in all_deals} == {
        "New",
        "Qualified",
        "Proposal",
        "Negotiation",
        "Won",
        "Lost",
    }
    assert sum(is_late(d["stage"], d["close_date"], TODAY) for d in all_deals) == 4


def test_closed_deals_are_spread_over_the_last_twelve_months(sample):
    closed = [d for d in rows(sample, deals) if d["stage"] in ("Won", "Lost")]
    months = {(d["close_date"].year, d["close_date"].month) for d in closed}
    assert len(months) >= 9
    assert all(TODAY - timedelta(days=366) <= d["close_date"] <= TODAY for d in closed)


def test_won_and_lost_columns_start_newest_close_date_first(sample):
    for stage in ("Won", "Lost"):
        column = sorted(
            (d for d in rows(sample, deals) if d["stage"] == stage), key=lambda d: d["position"]
        )
        dates = [d["close_date"] for d in column]
        assert dates == sorted(dates, reverse=True)


def test_activities_and_follow_up_counts(sample):
    items = rows(sample, activities)
    assert 190 <= len(items) <= 230
    groups = Counter(
        group_follow_up(a["follow_up_date"], a["follow_up_done"], TODAY) for a in items
    )
    assert (groups["overdue"], groups["due_today"], groups["upcoming"]) == (5, 2, 6)


def test_every_moved_deal_has_a_stage_change_trail(sample):
    trail = Counter(a["deal_id"] for a in rows(sample, activities) if a["type"] == "stage_change")
    for deal in rows(sample, deals):
        if deal["stage"] == "Won":
            assert trail[deal["id"]] == 4
        if deal["stage"] == "New":
            assert trail[deal["id"]] == 0


def test_two_seeds_on_the_same_day_are_identical(engine, db_path, tmp_path):
    load(engine, today=TODAY)
    other = make_engine(tmp_path / "other.db")
    create_tables(other)
    load(other, today=TODAY)
    try:
        for table in (organizations, contacts, deals):
            assert without_timestamps(rows(engine, table)) == without_timestamps(rows(other, table))
        assert [a["description"] for a in rows(engine, activities)] == [
            a["description"] for a in rows(other, activities)
        ]
    finally:
        other.dispose()


def test_large_adds_about_five_thousand_of_each(engine):
    load(engine, today=TODAY, large=True)
    for table, base in ((organizations, 25), (contacts, 80), (deals, 60)):
        assert count(engine, table) == base + 5_000
    assert count(engine, activities) > 5_000


def test_reset_brings_back_the_sample_data(engine):
    load(engine, today=TODAY)
    with engine.begin() as conn:
        conn.execute(deals.delete())
    reset(engine, today=TODAY)
    assert (count(engine, deals), count(engine, organizations)) == (60, 25)


def test_seed_command_pins_the_day_with_today(db_path, monkeypatch, engine):
    monkeypatch.setenv("ACCOUNTABLE_DB", str(db_path))
    seed_main(["--today", "2026-11-29"])
    due_today = [r for r in rows(engine, activities) if str(r["follow_up_date"]) == "2026-11-29"]
    assert len(due_today) >= 2
