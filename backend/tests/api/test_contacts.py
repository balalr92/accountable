from factories import get, make_activity, make_contact, make_deal, make_org


def test_create_and_get(client):
    org = make_org(client, name="Northwind")
    contact = make_contact(client, name="Dana", organization_id=org["id"])
    assert contact["organization_name"] == "Northwind"
    page = get(client, f"/api/contacts/{contact['id']}")
    assert page["organization"] == {"id": org["id"], "name": "Northwind"}
    assert page["deals"] == [] and page["timeline"] == []


def test_contact_needs_email_or_phone(client):
    response = client.post("/api/contacts", json={"name": "Dana", "status": "lead"})
    assert response.status_code == 422


def test_patch_that_removes_the_only_contact_method_is_422(client):
    contact = make_contact(client, email="a@acme.com", phone=None)
    assert client.patch(f"/api/contacts/{contact['id']}", json={"email": None}).status_code == 422


def test_patch_updates_status(client):
    contact = make_contact(client)
    body = client.patch(f"/api/contacts/{contact['id']}", json={"status": "customer"}).json()
    assert body["status"] == "customer"


def test_unknown_organization_is_422(client):
    response = client.post(
        "/api/contacts",
        json={"name": "D", "email": "d@x.com", "status": "lead", "organization_id": 999},
    )
    assert response.status_code == 422


def test_status_filter_can_repeat(client):
    make_contact(client, status="lead")
    make_contact(client, status="qualified")
    make_contact(client, status="customer")
    both = get(client, "/api/contacts", status=["lead", "qualified"])
    assert both["total"] == 2
    assert {c["status"] for c in both["items"]} == {"lead", "qualified"}


def test_delete_removes_its_activities_keeps_deals_and_their_activities(client):
    contact = make_contact(client)
    deal = make_deal(client, contact_id=contact["id"])
    make_activity(client, contact_id=contact["id"])
    kept = make_activity(client, deal_id=deal["id"], description="On the deal")
    assert client.delete(f"/api/contacts/{contact['id']}").status_code == 204
    page = get(client, f"/api/deals/{deal['id']}")
    assert page["contact_id"] is None
    assert [a["id"] for a in page["timeline"]] == [kept["id"]]


def test_delete_impact_counts(client):
    contact = make_contact(client)
    make_activity(client, contact_id=contact["id"])
    make_activity(client, contact_id=contact["id"])
    make_deal(client, contact_id=contact["id"])
    assert get(client, f"/api/contacts/{contact['id']}/delete-impact") == {
        "activities": 2,
        "deals": 1,
    }


def test_duplicate_email_ignores_case(client):
    contact = make_contact(client, email="Dana@Northwind.com")
    found = get(client, "/api/contacts/duplicates", email="dana@northwind.COM")
    assert [d["id"] for d in found] == [contact["id"]]
    assert (
        get(
            client, "/api/contacts/duplicates", email="dana@northwind.com", exclude_id=contact["id"]
        )
        == []
    )


def test_timeline_merges_own_and_deal_activities_newest_first(client):
    contact = make_contact(client)
    deal = make_deal(client, name="Fleet tracking", contact_id=contact["id"])
    make_activity(
        client, contact_id=contact["id"], description="old", occurred_at="2026-11-01T09:00:00Z"
    )
    make_activity(client, deal_id=deal["id"], description="mid", occurred_at="2026-11-10T09:00:00Z")
    make_activity(
        client, contact_id=contact["id"], description="new", occurred_at="2026-11-20T09:00:00Z"
    )
    timeline = get(client, f"/api/contacts/{contact['id']}")["timeline"]
    assert [a["description"] for a in timeline] == ["new", "mid", "old"]
    assert (timeline[1]["deal_id"], timeline[1]["deal_name"]) == (deal["id"], "Fleet tracking")
    assert timeline[0]["deal_id"] is None
