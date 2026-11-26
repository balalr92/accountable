"""Every list, the board, the dashboard and a timeline answer in under 300 ms (R-29, K11)."""

import statistics
import time

import pytest
from conftest import TODAY, open_client
from sqlalchemy import select

from accountable.db.engine import create_tables, make_engine
from accountable.db.schema import contacts
from accountable.seed.loader import load

pytestmark = pytest.mark.slow
LIMIT_SECONDS = 0.3
SORTS = {
    "/api/organizations": [
        "name",
        "industry",
        "contact_count",
        "deal_count",
        "open_value",
        "created_at",
    ],
    "/api/contacts": ["name", "email", "organization", "status", "created_at"],
    "/api/deals": ["name", "organization", "stage", "value", "probability", "close_date"],
}


@pytest.fixture(scope="module")
def client(tmp_path_factory):
    path = tmp_path_factory.mktemp("speed") / "large.db"
    engine = make_engine(path)
    create_tables(engine)
    load(engine, today=TODAY, large=True)
    with engine.connect() as conn:
        busiest = conn.execute(select(contacts.c.id).limit(1)).scalar_one()
    engine.dispose()
    test_client = open_client(path)
    test_client.busiest_contact = busiest
    yield test_client
    test_client.__exit__(None, None, None)


def median_seconds(client, path, **params) -> float:
    client.get(path, params=params)  # warm-up
    timings = []
    for _ in range(5):
        start = time.perf_counter()
        response = client.get(path, params=params)
        timings.append(time.perf_counter() - start)
        assert response.status_code == 200, response.text
    return statistics.median(timings)


def assert_fast(client, path, **params):
    seconds = median_seconds(client, path, **params)
    assert seconds < LIMIT_SECONDS, f"{path} {params} took {seconds * 1000:.0f} ms"


@pytest.mark.parametrize("path", SORTS)
def test_search(client, path):
    assert_fast(client, path, q="an")


@pytest.mark.parametrize("path", SORTS)
def test_last_page(client, path):
    total = client.get(path, params={"page_size": 100}).json()["total"]
    assert_fast(client, path, page=(total + 99) // 100, page_size=100)


@pytest.mark.parametrize(("path", "column"), [(p, c) for p, cols in SORTS.items() for c in cols])
@pytest.mark.parametrize("order", ["asc", "desc"])
def test_sort(client, path, column, order):
    assert_fast(client, path, sort=column, order=order)


def test_search_and_sort_together(client):
    assert_fast(client, "/api/deals", q="an", sort="organization", order="desc")


def test_pipeline(client):
    assert_fast(client, "/api/pipeline")


def test_dashboard(client):
    assert_fast(client, "/api/dashboard")


def test_contact_page_with_timeline(client):
    assert_fast(client, f"/api/contacts/{client.busiest_contact}")
