from factories import NOON, TODAY, get, make_activity, make_contact, make_deal


def test_create_on_a_contact_and_on_a_deal(client):
    contact = make_contact(client, name="Dana")
    deal = make_deal(client, name="Fleet")
    on_contact = make_activity(client, contact_id=contact["id"], type="call")
    on_deal = make_activity(client, deal_id=deal["id"])
    assert (on_contact["contact_name"], on_contact["deal_id"]) == ("Dana", None)
    assert (on_deal["deal_name"], on_deal["follow_up_done"]) == ("Fleet", False)


def test_exactly_one_link_is_required(client):
    contact = make_contact(client)
    deal = make_deal(client)
    body = {"type": "note", "description": "x", "occurred_at": NOON.isoformat()}
    assert client.post("/api/activities", json=body).status_code == 422
    both = {**body, "contact_id": contact["id"], "deal_id": deal["id"]}
    assert client.post("/api/activities", json=both).status_code == 422


def test_unknown_contact_is_422(client):
    body = {"type": "note", "description": "x", "occurred_at": NOON.isoformat(), "contact_id": 999}
    assert client.post("/api/activities", json=body).status_code == 422


def test_patch_description_and_follow_up_done(client):
    contact = make_contact(client)
    activity = make_activity(client, contact_id=contact["id"], follow_up_date=TODAY.isoformat())
    body = client.patch(
        f"/api/activities/{activity['id']}", json={"description": "Edited", "follow_up_done": True}
    ).json()
    assert (body["description"], body["follow_up_done"]) == ("Edited", True)
    untick = client.patch(
        f"/api/activities/{activity['id']}", json={"follow_up_done": False}
    ).json()
    assert untick["follow_up_done"] is False


def test_delete(client):
    contact = make_contact(client)
    activity = make_activity(client, contact_id=contact["id"])
    assert client.delete(f"/api/activities/{activity['id']}").status_code == 204
    assert get(client, f"/api/contacts/{contact['id']}")["timeline"] == []


def test_stage_change_entries_cannot_be_edited_or_deleted(client):
    deal = make_deal(client, stage="New")
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "Qualified"})
    entry = get(client, f"/api/deals/{deal['id']}")["timeline"][0]
    assert entry["type"] == "stage_change"
    assert (
        client.patch(f"/api/activities/{entry['id']}", json={"description": "x"}).status_code == 409
    )
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 409


def test_client_cannot_create_a_stage_change(client):
    deal = make_deal(client)
    body = {
        "type": "stage_change",
        "description": "Moved",
        "occurred_at": NOON.isoformat(),
        "deal_id": deal["id"],
    }
    assert client.post("/api/activities", json=body).status_code == 422


def test_timeline_is_newest_first_with_id_breaking_ties(client):
    deal = make_deal(client)
    first = make_activity(client, deal_id=deal["id"], occurred_at="2026-11-20T09:00:00Z")
    second = make_activity(client, deal_id=deal["id"], occurred_at="2026-11-20T09:00:00Z")
    older = make_activity(client, deal_id=deal["id"], occurred_at="2026-11-19T09:00:00Z")
    timeline = get(client, f"/api/deals/{deal['id']}")["timeline"]
    assert [a["id"] for a in timeline] == [second["id"], first["id"], older["id"]]
