from datetime import timedelta

import pytest
from factories import TODAY, get, make_deal, make_org

TODAY_ISO = TODAY.isoformat()
IN_30 = (TODAY + timedelta(days=30)).isoformat()


def move(client, deal, **body):
    return client.post(f"/api/deals/{deal['id']}/move", json=body)


def column(client, stage) -> list[int]:
    board = get(client, "/api/pipeline")
    return [
        card["id"] for card in next(c for c in board["columns"] if c["stage"] == stage)["cards"]
    ]


def positions(client, stage) -> dict[int, float]:
    items = get(client, "/api/deals", stage=stage, page_size=100)["items"]
    return {item["id"]: item["position"] for item in items}


def moves(client, deal) -> int:
    timeline = get(client, f"/api/deals/{deal['id']}")["timeline"]
    return sum(1 for a in timeline if a["type"] == "stage_change")


@pytest.fixture
def board(client):
    org = make_org(client)
    deals = [make_deal(client, org["id"], stage="Proposal", value=10_000) for _ in range(3)]
    return client, deals  # cards are listed newest first: deals[2], deals[1], deals[0]


def test_board_has_every_stage_with_totals(client):
    org = make_org(client)
    make_deal(client, org["id"], stage="New", value=10_000)
    make_deal(client, org["id"], stage="Proposal", value=50_000)
    make_deal(client, org["id"], stage="Won", value=30_000)
    data = get(client, "/api/pipeline")
    assert [c["stage"] for c in data["columns"]] == [
        "New",
        "Qualified",
        "Proposal",
        "Negotiation",
        "Won",
        "Lost",
    ]
    by_stage = {c["stage"]: c for c in data["columns"]}
    assert by_stage["Proposal"]["total_value"] == 50_000
    assert by_stage["Proposal"]["expected_revenue"] == 20_000
    assert by_stage["Lost"]["count"] == 0 and by_stage["Lost"]["cards"] == []
    assert data["board"] == {"count": 2, "total_value": 60_000, "expected_revenue": 21_000}


def test_cards_carry_what_the_board_shows(client):
    org = make_org(client, name="Northwind")
    make_deal(client, org["id"], stage="New", close_date=(TODAY - timedelta(days=2)).isoformat())
    card = get(client, "/api/pipeline")["columns"][0]["cards"][0]
    assert card["organization_name"] == "Northwind" and card["is_late"] is True
    assert set(card) == {
        "id",
        "name",
        "organization_name",
        "value",
        "probability",
        "close_date",
        "is_late",
    }


def test_won_with_sixty_deals_returns_fifty_cards_and_the_full_count(client):
    org = make_org(client)
    for _ in range(60):
        make_deal(client, org["id"], stage="Won", value=1_000, close_date=TODAY_ISO)
    won = next(c for c in get(client, "/api/pipeline")["columns"] if c["stage"] == "Won")
    assert (len(won["cards"]), won["count"], won["total_value"]) == (50, 60, 60_000)


def test_move_to_another_column_changes_stage_probability_and_writes_one_entry(board):
    client, deals = board
    result = move(client, deals[0], stage="Negotiation").json()
    assert (result["deal"]["stage"], result["deal"]["probability"]) == ("Negotiation", 60)
    assert moves(client, deals[0]) == 1
    assert column(client, "Negotiation") == [deals[0]["id"]]


def test_reorder_within_a_column_writes_no_entry_and_keeps_probability(board):
    client, (a, b, c) = board
    # order is c, b, a; drop a between c and b
    result = move(client, a, stage="Proposal", after_id=c["id"], before_id=b["id"]).json()
    assert column(client, "Proposal") == [c["id"], a["id"], b["id"]]
    assert result["deal"]["probability"] == 40
    assert moves(client, a) == 0


def test_neighbours_give_the_midpoint(board):
    client, (a, b, c) = board
    before = positions(client, "Proposal")
    move(client, a, stage="Proposal", after_id=c["id"], before_id=b["id"])
    after = positions(client, "Proposal")
    assert after[a["id"]] == (before[c["id"]] + before[b["id"]]) / 2


def test_dropping_at_the_bottom_and_top(board):
    client, (a, b, c) = board
    move(client, c, stage="Proposal", after_id=a["id"])
    assert column(client, "Proposal") == [b["id"], a["id"], c["id"]]
    move(client, c, stage="Proposal", before_id=b["id"])
    assert column(client, "Proposal") == [c["id"], b["id"], a["id"]]


def test_a_tiny_gap_renumbers_the_column(client):
    org = make_org(client)
    deals = [make_deal(client, org["id"], stage="Proposal") for _ in range(3)]
    top, x, y = reversed(deals)
    for _ in range(40):  # each drop halves the gap below `top`; 2**-40 is far under 1e-6
        move(client, y, stage="Proposal", after_id=top["id"], before_id=x["id"])
        move(client, x, stage="Proposal", after_id=top["id"], before_id=y["id"])
    assert column(client, "Proposal")[0] == top["id"]
    ordered = sorted(positions(client, "Proposal").values())
    assert all(high - low >= 1e-6 for low, high in zip(ordered, ordered[1:], strict=False))


def test_a_deal_dropped_on_won_goes_to_the_top(client):
    org = make_org(client)
    older = make_deal(client, org["id"], stage="Won", close_date=TODAY_ISO)
    open_deal = make_deal(
        client, org["id"], stage="Negotiation", close_date=(TODAY - timedelta(days=90)).isoformat()
    )
    result = move(client, open_deal, stage="Won").json()
    assert column(client, "Won") == [open_deal["id"], older["id"]]
    assert result["deal"]["probability"] == 100


def test_closed_to_open_without_close_date_is_422_and_changes_nothing(client):
    org = make_org(client)
    won = make_deal(client, org["id"], stage="Won", close_date=TODAY_ISO)
    assert move(client, won, stage="New").status_code == 422
    assert get(client, f"/api/deals/{won['id']}")["stage"] == "Won"
    assert moves(client, won) == 0
    ok = move(client, won, stage="New", close_date=IN_30)
    assert ok.status_code == 200 and ok.json()["deal"]["close_date"] == IN_30


def test_a_card_in_the_wrong_column_is_rejected(board):
    client, (a, _b, _c) = board
    other = make_deal(client, stage="New")
    assert move(client, a, stage="Proposal", after_id=other["id"]).status_code == 422


def test_the_response_totals_match_a_fresh_get(board):
    client, deals = board
    result = move(client, deals[0], stage="Won").json()
    fresh = get(client, "/api/pipeline")
    assert result["board"] == fresh["board"]
    expected = [
        {k: c[k] for k in ("stage", "count", "total_value", "expected_revenue")}
        for c in fresh["columns"]
    ]
    assert result["columns"] == expected


def test_move_unknown_deal_is_404(client):
    assert client.post("/api/deals/999/move", json={"stage": "New"}).status_code == 404
