from datetime import timedelta

from factories import TODAY, get, make_activity, make_contact, make_deal, make_org

YESTERDAY = (TODAY - timedelta(days=1)).isoformat()
IN_30 = (TODAY + timedelta(days=30)).isoformat()


def patch(client, deal, **body):
    return client.patch(f"/api/deals/{deal['id']}", json=body)


def moves(client, deal) -> list[str]:
    timeline = get(client, f"/api/deals/{deal['id']}")["timeline"]
    return [a["description"] for a in timeline if a["type"] == "stage_change"]


def test_create_takes_usual_probability_and_expected_revenue(client):
    deal = make_deal(client, stage="Proposal", value=50_000)
    assert (deal["probability"], deal["expected_revenue"], deal["is_late"]) == (40, 20_000, False)


def test_create_keeps_a_probability_that_was_sent(client):
    assert make_deal(client, stage="Proposal", probability=55)["probability"] == 55


def test_create_needs_organization_and_close_date(client):
    response = client.post("/api/deals", json={"name": "x", "stage": "New", "value": 1})
    fields = {item["loc"][1] for item in response.json()["detail"]}
    assert fields == {"organization_id", "close_date"}


def test_new_deal_goes_to_the_top_of_its_column(client):
    first = make_deal(client)
    second = make_deal(client)
    assert second["position"] < first["position"]


def test_list_items_carry_names_and_computed_fields(client):
    org = make_org(client, name="Northwind")
    contact = make_contact(client, name="Dana")
    make_deal(client, org["id"], contact_id=contact["id"], close_date=YESTERDAY, value=1_000)
    item = get(client, "/api/deals")["items"][0]
    assert (item["organization_name"], item["contact_name"]) == ("Northwind", "Dana")
    assert (item["expected_revenue"], item["is_late"]) == (100, True)


def test_stage_and_late_filters(client):
    make_deal(client, stage="New", close_date=YESTERDAY)
    make_deal(client, stage="Proposal")
    make_deal(client, stage="Won", close_date=YESTERDAY)
    assert get(client, "/api/deals", stage=["New", "Proposal"])["total"] == 2
    late = get(client, "/api/deals", late="true")
    assert late["total"] == 1 and late["items"][0]["stage"] == "New"


def test_stage_change_by_patch_writes_one_entry_and_new_probability(client):
    deal = make_deal(client, stage="Proposal")
    body = patch(client, deal, stage="Negotiation").json()
    assert body["probability"] == 60
    assert moves(client, deal) == ["Moved from Proposal to Negotiation"]


def test_patch_without_stage_change_writes_no_entry(client):
    deal = make_deal(client, stage="Proposal")
    patch(client, deal, name="Renamed", stage="Proposal")
    patch(client, deal, value=5)
    assert moves(client, deal) == []


def test_hand_set_probability_survives_an_edit_and_a_same_save_stage_change(client):
    deal = make_deal(client, stage="Proposal")
    assert patch(client, deal, probability=45).json()["probability"] == 45
    assert patch(client, deal, name="Renamed").json()["probability"] == 45
    assert patch(client, deal, stage="Negotiation", probability=70).json()["probability"] == 70
    assert patch(client, deal, stage="Won").json()["probability"] == 100


def test_closing_moves_a_future_close_date_to_today(client):
    deal = make_deal(client, stage="Negotiation", close_date=IN_30)
    assert patch(client, deal, stage="Won").json()["close_date"] == TODAY.isoformat()


def test_closing_keeps_a_past_close_date(client):
    deal = make_deal(client, stage="Negotiation", close_date=YESTERDAY)
    assert patch(client, deal, stage="Lost").json()["close_date"] == YESTERDAY


def test_reopen_needs_a_close_date_of_today_or_later(client):
    deal = make_deal(client, stage="Won", close_date=YESTERDAY)
    rejected = patch(client, deal, stage="New")
    assert rejected.status_code == 422
    assert rejected.json()["detail"][0]["loc"] == ["body", "close_date"]
    assert patch(client, deal, stage="New", close_date=YESTERDAY).status_code == 422
    reopened = patch(client, deal, stage="New", close_date=TODAY.isoformat())
    assert (reopened.status_code, reopened.json()["probability"]) == (200, 10)
    assert get(client, f"/api/deals/{deal['id']}")["stage"] == "New"


def test_failed_reopen_changes_nothing(client):
    deal = make_deal(client, stage="Won", close_date=YESTERDAY)
    patch(client, deal, stage="New")
    assert get(client, f"/api/deals/{deal['id']}")["stage"] == "Won"
    assert moves(client, deal) == []


def test_delete_removes_its_activities_including_stage_changes(client):
    deal = make_deal(client, stage="New")
    patch(client, deal, stage="Qualified")
    activity = make_activity(client, deal_id=deal["id"])
    assert client.delete(f"/api/deals/{deal['id']}").status_code == 204
    assert get(client, "/api/dashboard")["recent_activity"] == []
    assert activity["id"]


def test_delete_impact_counts_activities(client):
    deal = make_deal(client)
    make_activity(client, deal_id=deal["id"])
    patch(client, deal, stage="Qualified")
    assert get(client, f"/api/deals/{deal['id']}/delete-impact") == {"activities": 2}


def test_deal_without_organization_still_works(client):
    org = make_org(client)
    deal = make_deal(client, org["id"], stage="Proposal")
    activity = make_activity(client, deal_id=deal["id"], follow_up_date=TODAY.isoformat())
    client.delete(f"/api/organizations/{org['id']}")
    page = get(client, f"/api/deals/{deal['id']}")
    assert page["organization"] is None and page["organization_name"] is None
    moved = client.post(f"/api/deals/{deal['id']}/move", json={"stage": "Negotiation"})
    assert moved.status_code == 200
    ticked = client.patch(f"/api/activities/{activity['id']}", json={"follow_up_done": True})
    assert ticked.json()["follow_up_done"] is True


def test_patch_that_leaves_no_organization_is_422(client):
    deal = make_deal(client)
    assert patch(client, deal, organization_id=None).status_code == 422
    orphan = make_deal(client)
    client.delete(f"/api/organizations/{orphan['organization_id']}")
    response = patch(client, orphan, name="Renamed")
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "organization_id"]
    org = make_org(client)
    assert patch(client, orphan, name="Renamed", organization_id=org["id"]).status_code == 200


def test_deal_page_has_organization_contact_and_timeline(client):
    org = make_org(client, name="Northwind")
    contact = make_contact(client, name="Dana")
    deal = make_deal(client, org["id"], contact_id=contact["id"], stage="Proposal", value=50_000)
    make_activity(client, deal_id=deal["id"])
    page = get(client, f"/api/deals/{deal['id']}")
    assert page["organization"]["name"] == "Northwind"
    assert page["contact"] == {"id": contact["id"], "name": "Dana"}
    assert (page["expected_revenue"], page["is_late"], len(page["timeline"])) == (20_000, False, 1)
