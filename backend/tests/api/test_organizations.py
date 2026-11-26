from factories import get, make_contact, make_deal, make_org


def test_create_returns_201_and_the_record(client):
    response = client.post("/api/organizations", json={"name": " Acme ", "website": "acme.com"})
    assert response.status_code == 201
    body = response.json()
    assert (body["name"], body["website"]) == ("Acme", "https://acme.com")
    assert (body["contact_count"], body["deal_count"], body["open_value"]) == (0, 0, 0)


def test_missing_name_is_422_with_the_field(client):
    response = client.post("/api/organizations", json={})
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "name"]


def test_get_adds_contacts_deals_and_open_figures(client):
    org = make_org(client)
    make_contact(client, organization_id=org["id"], name="Dana")
    make_deal(client, org["id"], stage="Proposal", value=10_000)
    make_deal(client, org["id"], stage="Negotiation", value=20_000)
    make_deal(client, org["id"], stage="Won", value=99_000)
    page = get(client, f"/api/organizations/{org['id']}")
    assert [c["name"] for c in page["contacts"]] == ["Dana"]
    assert len(page["deals"]) == 3
    assert page["open_value"] == 30_000
    assert page["expected_revenue"] == 4_000 + 12_000


def test_get_unknown_is_404(client):
    assert client.get("/api/organizations/999").status_code == 404


def test_patch_changes_only_what_was_sent(client):
    org = make_org(client, name="Acme", industry="Retail")
    response = client.patch(f"/api/organizations/{org['id']}", json={"industry": "Logistics"})
    assert response.status_code == 200
    assert (response.json()["name"], response.json()["industry"]) == ("Acme", "Logistics")


def test_patch_cannot_empty_the_name(client):
    org = make_org(client)
    assert client.patch(f"/api/organizations/{org['id']}", json={"name": None}).status_code == 422


def test_patch_can_clear_an_optional_field(client):
    org = make_org(client, industry="Retail")
    body = client.patch(f"/api/organizations/{org['id']}", json={"industry": None}).json()
    assert body["industry"] is None


def test_delete_returns_204(client):
    org = make_org(client)
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    assert client.get(f"/api/organizations/{org['id']}").status_code == 404


def test_delete_keeps_contacts_and_deals_with_no_organization(client):
    org = make_org(client)
    contact = make_contact(client, organization_id=org["id"])
    deal = make_deal(client, org["id"])
    client.delete(f"/api/organizations/{org['id']}")
    assert get(client, f"/api/contacts/{contact['id']}")["organization_id"] is None
    kept = get(client, f"/api/deals/{deal['id']}")
    assert (kept["organization_id"], kept["organization_name"]) == (None, None)


def test_delete_impact_counts(client):
    org = make_org(client)
    for _ in range(2):
        make_contact(client, organization_id=org["id"])
    make_deal(client, org["id"])
    assert get(client, f"/api/organizations/{org['id']}/delete-impact") == {
        "contacts": 2,
        "deals": 1,
    }


def test_duplicate_name_check_ignores_case_and_honours_exclude_id(client):
    org = make_org(client, name="Northwind Logistics")
    found = get(client, "/api/organizations/duplicates", name="northwind LOGISTICS")
    assert [d["id"] for d in found] == [org["id"]]
    assert (
        get(
            client,
            "/api/organizations/duplicates",
            name="northwind logistics",
            exclude_id=org["id"],
        )
        == []
    )
