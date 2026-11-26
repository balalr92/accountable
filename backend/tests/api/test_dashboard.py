from datetime import timedelta

import pytest
from factories import TODAY, get, make_activity, make_contact, make_deal, make_org


def day(offset: int) -> str:
    return (TODAY + timedelta(days=offset)).isoformat()


@pytest.fixture
def known(client):
    org = make_org(client, name="Northwind")
    make_deal(client, org["id"], name="Won now", stage="Won", value=10_000, close_date=day(0))
    make_deal(client, org["id"], name="Won Oct", stage="Won", value=20_000, close_date="2026-10-15")
    make_deal(
        client, org["id"], name="Lost now", stage="Lost", value=5_000, close_date="2026-11-10"
    )
    proposal = make_deal(client, org["id"], name="Open proposal", stage="Proposal", value=50_000)
    make_deal(client, org["id"], name="Open new", stage="New", value=10_000)
    return client, proposal


def test_every_kpi(known):
    client, _ = known
    assert get(client, "/api/dashboard")["kpis"] == {
        "open_value": 60_000,
        "open_count": 2,
        "expected_revenue": 21_000,
        "revenue_won_12m": 30_000,
        "revenue_won_this_month": 10_000,
        "revenue_won_last_month": 20_000,
        "month_change_percent": -50,
        "deals_won_this_month": 1,
        "win_rate_90d": 67,
    }


def test_monthly_has_twelve_rows_with_zeros(known):
    client, _ = known
    monthly = get(client, "/api/dashboard")["monthly"]
    assert len(monthly) == 12
    assert monthly[0] == {"month": "2025-12", "revenue_won": 0, "deals_won": 0, "deals_lost": 0}
    assert monthly[-2] == {
        "month": "2026-10",
        "revenue_won": 20_000,
        "deals_won": 1,
        "deals_lost": 0,
    }
    assert monthly[-1] == {
        "month": "2026-11",
        "revenue_won": 10_000,
        "deals_won": 1,
        "deals_lost": 1,
    }


def test_funnel_counts_a_stage_or_later_and_leaves_lost_out(known):
    client, _ = known
    funnel = get(client, "/api/dashboard")["funnel"]
    assert [(row["stage"], row["value"], row["deals"]) for row in funnel] == [
        ("New", 90_000, 4),
        ("Qualified", 80_000, 3),
        ("Proposal", 80_000, 3),
        ("Negotiation", 30_000, 2),
        ("Won", 30_000, 2),
    ]


def test_stages_lists_the_open_stages(known):
    client, _ = known
    stages = get(client, "/api/dashboard")["stages"]
    assert [s["stage"] for s in stages] == ["New", "Qualified", "Proposal", "Negotiation"]
    assert stages[2] == {
        "stage": "Proposal",
        "count": 1,
        "value": 50_000,
        "expected_revenue": 20_000,
    }


def test_marking_a_deal_won_raises_this_months_figures(known):
    client, proposal = known
    client.patch(f"/api/deals/{proposal['id']}", json={"stage": "Won"})
    kpis = get(client, "/api/dashboard")["kpis"]
    assert (kpis["revenue_won_this_month"], kpis["deals_won_this_month"]) == (60_000, 2)
    assert kpis["open_value"] == 10_000


def test_recent_activity_is_the_nine_newest_with_names_and_links(client):
    contact = make_contact(client, name="Dana")
    deal = make_deal(client, name="Fleet")
    for n in range(10):
        make_activity(
            client,
            contact_id=contact["id"],
            description=f"c{n}",
            occurred_at=f"2026-11-{10 + n}T09:00:00Z",
        )
    make_activity(
        client, deal_id=deal["id"], description="newest", occurred_at="2026-11-21T09:00:00Z"
    )
    recent = get(client, "/api/dashboard")["recent_activity"]
    assert len(recent) == 9
    assert recent[0]["description"] == "newest"
    assert recent[0]["linked"] == {"kind": "deal", "id": deal["id"], "name": "Fleet"}
    assert recent[1]["linked"] == {"kind": "contact", "id": contact["id"], "name": "Dana"}
    assert recent[-1]["description"] == "c2"


def test_stage_changes_show_in_recent_activity(client):
    deal = make_deal(client, stage="New")
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "Qualified"})
    recent = get(client, "/api/dashboard")["recent_activity"]
    assert recent[0]["description"] == "Moved from New to Qualified"


def test_follow_up_groups(client):
    contact = make_contact(client)
    make_activity(client, contact_id=contact["id"], description="late", follow_up_date=day(-3))
    make_activity(client, contact_id=contact["id"], description="today", follow_up_date=day(0))
    make_activity(client, contact_id=contact["id"], description="soon", follow_up_date=day(14))
    make_activity(client, contact_id=contact["id"], description="far", follow_up_date=day(15))
    done = make_activity(
        client, contact_id=contact["id"], description="done", follow_up_date=day(-1)
    )
    client.patch(f"/api/activities/{done['id']}", json={"follow_up_done": True})
    follow_ups = get(client, "/api/dashboard")["follow_ups"]
    assert [f["description"] for f in follow_ups["overdue"]] == ["late"]
    assert follow_ups["overdue"][0]["days"] == 3
    assert [f["description"] for f in follow_ups["due_today"]] == ["today"]
    assert [f["description"] for f in follow_ups["upcoming"]] == ["soon"]
    assert follow_ups["overdue"][0]["linked"]["name"] == contact["name"]


def test_a_new_follow_up_shows_and_ticking_it_removes_it(client):
    deal = make_deal(client, name="Fleet")
    activity = make_activity(client, deal_id=deal["id"], follow_up_date=day(1))
    upcoming = get(client, "/api/dashboard")["follow_ups"]["upcoming"]
    assert [f["id"] for f in upcoming] == [activity["id"]]
    client.patch(f"/api/activities/{activity['id']}", json={"follow_up_done": True})
    assert get(client, "/api/dashboard")["follow_ups"]["upcoming"] == []
    client.patch(f"/api/activities/{activity['id']}", json={"follow_up_done": False})
    assert len(get(client, "/api/dashboard")["follow_ups"]["upcoming"]) == 1


def test_the_today_parameter_decides_the_groups(client):
    contact = make_contact(client)
    make_activity(client, contact_id=contact["id"], follow_up_date="2026-12-01")
    assert len(get(client, "/api/dashboard", today="2026-12-01")["follow_ups"]["due_today"]) == 1
    assert get(client, "/api/dashboard")["follow_ups"]["due_today"] == []


def test_win_rate_with_no_closed_deals_is_zero(client):
    assert get(client, "/api/dashboard")["kpis"]["win_rate_90d"] == 0
