"""Small helpers that create records through the API and return them."""

from datetime import date, datetime, timedelta, timezone
from itertools import count

_counter = count(1)
TODAY = date(2026, 11, 21)
NOON = datetime(2026, 11, 21, 12, 0, tzinfo=timezone.utc)


def _ok(response, status=201):
    assert response.status_code == status, response.text
    return response.json()


def make_org(client, **fields):
    body = {"name": f"Org {next(_counter)}", **fields}
    return _ok(client.post("/api/organizations", json=body))


def make_contact(client, **fields):
    n = next(_counter)
    body = {"name": f"Person {n}", "email": f"person{n}@acme.com", "status": "lead", **fields}
    return _ok(client.post("/api/contacts", json=body))


def make_deal(client, organization_id=None, **fields):
    if organization_id is None:
        organization_id = make_org(client)["id"]
    body = {
        "name": f"Deal {next(_counter)}",
        "organization_id": organization_id,
        "stage": "New",
        "value": 10_000,
        "close_date": (TODAY + timedelta(days=30)).isoformat(),
        **fields,
    }
    return _ok(client.post("/api/deals", json=body))


def make_activity(client, **fields):
    body = {
        "type": "note",
        "description": "Spoke briefly",
        "occurred_at": NOON.isoformat(),
        **fields,
    }
    return _ok(client.post("/api/activities", json=body))


def get(client, path, **params):
    return _ok(client.get(path, params=params), 200)
