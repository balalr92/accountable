from conftest import open_client
from factories import get, make_contact, make_deal, make_org


def test_records_written_through_one_app_are_read_by_a_new_one(db_path):
    first = open_client(db_path)
    org = make_org(first, name="Kept")
    contact = make_contact(first, organization_id=org["id"])
    deal = make_deal(first, org["id"], stage="Proposal")
    first.patch(f"/api/deals/{deal['id']}", json={"stage": "Negotiation"})
    first.__exit__(None, None, None)

    second = open_client(db_path)
    try:
        assert get(second, f"/api/organizations/{org['id']}")["name"] == "Kept"
        assert get(second, f"/api/contacts/{contact['id']}")["organization_name"] == "Kept"
        page = get(second, f"/api/deals/{deal['id']}")
        assert page["stage"] == "Negotiation"
        assert [a["description"] for a in page["timeline"]] == [
            "Moved from Proposal to Negotiation"
        ]
    finally:
        second.__exit__(None, None, None)
