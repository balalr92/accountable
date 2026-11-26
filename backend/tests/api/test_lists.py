import pytest
from factories import get, make_contact, make_deal, make_org

ORG_SORTS = ["name", "industry", "contact_count", "deal_count", "open_value", "created_at"]
CONTACT_SORTS = ["name", "email", "organization", "status", "created_at"]
DEAL_SORTS = ["name", "organization", "stage", "value", "probability", "close_date"]
LISTS = [
    ("/api/organizations", ORG_SORTS),
    ("/api/contacts", CONTACT_SORTS),
    ("/api/deals", DEAL_SORTS),
]


def names(page) -> list[str]:
    return [item["name"] for item in page["items"]]


@pytest.fixture
def populated(client):
    org = make_org(client, name="Northwind Logistics", industry="Transport", website="northwind.io")
    contact = make_contact(
        client,
        name="Dana Whitfield",
        email="dana@nw.com",
        phone="+1 415 555 0134",
        job_title="Head of Operations",
        organization_id=org["id"],
    )
    make_deal(client, org["id"], name="Fleet tracking", contact_id=contact["id"])
    return client


@pytest.mark.parametrize(
    ("path", "term"),
    [
        ("/api/organizations", "northwind"),
        ("/api/organizations", "TRANSPORT"),
        ("/api/organizations", "northwind.io"),
        ("/api/contacts", "dana"),
        ("/api/contacts", "DANA@NW"),
        ("/api/contacts", "415 555"),
        ("/api/contacts", "head of"),
        ("/api/contacts", "northwind log"),
        ("/api/deals", "fleet"),
        ("/api/deals", "NORTHWIND"),
        ("/api/deals", "whitfield"),
    ],
)
def test_search_matches_each_listed_field_ignoring_case(populated, path, term):
    assert get(populated, path, q=term)["total"] == 1


@pytest.mark.parametrize("path", ["/api/organizations", "/api/contacts", "/api/deals"])
def test_search_with_no_match_is_empty(populated, path):
    page = get(populated, path, q="zzz")
    assert (page["total"], page["items"]) == (0, [])


def test_percent_and_underscore_are_searched_literally(client):
    make_org(client, name="50% off")
    make_org(client, name="Fifty off")
    make_org(client, name="a_b")
    make_org(client, name="axb")
    assert names(get(client, "/api/organizations", q="50%")) == ["50% off"]
    assert names(get(client, "/api/organizations", q="%")) == ["50% off"]
    assert names(get(client, "/api/organizations", q="a_b")) == ["a_b"]


@pytest.mark.parametrize(("path", "sorts"), LISTS)
@pytest.mark.parametrize("order", ["asc", "desc"])
def test_every_allowed_sort_column_works(populated, path, sorts, order):
    for column in sorts:
        response = populated.get(path, params={"sort": column, "order": order})
        assert response.status_code == 200, (column, response.text)


@pytest.mark.parametrize(("path", "_sorts"), LISTS)
def test_unknown_sort_column_is_422(client, path, _sorts):
    assert client.get(path, params={"sort": "nonsense"}).status_code == 422
    assert client.get(path, params={"sort": "expected_revenue"}).status_code == 422


def test_sort_by_name_both_ways_is_case_insensitive(client):
    for name in ("beta", "Alpha", "gamma"):
        make_org(client, name=name)
    assert names(get(client, "/api/organizations", sort="name", order="asc")) == [
        "Alpha",
        "beta",
        "gamma",
    ]
    assert names(get(client, "/api/organizations", sort="name", order="desc")) == [
        "gamma",
        "beta",
        "Alpha",
    ]


def test_sort_deals_by_stage_follows_the_workflow(client):
    org = make_org(client)
    for stage in ("Won", "New", "Proposal", "Lost", "Qualified", "Negotiation"):
        make_deal(client, org["id"], stage=stage)
    stages = [d["stage"] for d in get(client, "/api/deals", sort="stage")["items"]]
    assert stages == ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]


def test_sort_organizations_by_counts_and_open_value(client):
    quiet, busy = make_org(client, name="Quiet"), make_org(client, name="Busy")
    make_contact(client, organization_id=busy["id"])
    make_contact(client, organization_id=busy["id"])
    make_deal(client, busy["id"], value=5_000)
    assert names(get(client, "/api/organizations", sort="contact_count", order="desc")) == [
        "Busy",
        "Quiet",
    ]
    assert names(get(client, "/api/organizations", sort="open_value", order="desc")) == [
        "Busy",
        "Quiet",
    ]
    assert quiet["id"]


def test_ties_are_broken_by_id_so_pages_never_share_a_row(client):
    for _ in range(30):
        make_contact(client, name="Same Name")
    first = get(client, "/api/contacts", sort="name", page=1)["items"]
    second = get(client, "/api/contacts", sort="name", page=2)["items"]
    ids = [c["id"] for c in first + second]
    assert (len(first), len(second)) == (25, 5)
    assert ids == sorted(set(ids))


@pytest.mark.parametrize("order", ["asc", "desc"])
def test_empty_values_sort_last_in_both_directions(client, order):
    make_contact(client, name="Has email", email="a@x.com")
    make_contact(client, name="Phone only", email=None, phone="+1 555 0100")
    make_contact(client, name="Also has email", email="z@x.com")
    items = get(client, "/api/contacts", sort="email", order=order)["items"]
    assert items[-1]["name"] == "Phone only"


def test_contacts_with_no_organization_sort_last(client):
    org = make_org(client, name="Acme")
    make_contact(client, name="Loner")
    make_contact(client, name="Employee", organization_id=org["id"])
    for order in ("asc", "desc"):
        assert names(get(client, "/api/contacts", sort="organization", order=order))[-1] == "Loner"


@pytest.mark.parametrize("size", [25, 50, 100])
def test_allowed_page_sizes(client, size):
    assert get(client, "/api/organizations", page_size=size)["page_size"] == size


def test_other_page_sizes_are_rejected(client):
    assert client.get("/api/organizations", params={"page_size": 30}).status_code == 422
    assert client.get("/api/organizations", params={"page": 0}).status_code == 422


def test_total_is_right_with_search_and_filter(client):
    for n in range(30):
        make_contact(client, name=f"Alice {n}", status="lead")
    for n in range(4):
        make_contact(client, name=f"Alice Q{n}", status="qualified")
    make_contact(client, name="Bob", status="qualified")
    page = get(client, "/api/contacts", q="alice", status="qualified", page_size=25)
    assert (page["total"], len(page["items"])) == (4, 4)
    assert get(client, "/api/contacts", q="alice")["total"] == 34
    assert len(get(client, "/api/contacts", q="alice")["items"]) == 25
