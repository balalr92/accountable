from datetime import date

from accountable.rules.dashboard import (
    fill_months,
    funnel,
    month_buckets,
    month_change,
    previous_month_key,
    win_rate,
)


def test_twelve_buckets_end_in_current_month():
    buckets = month_buckets(date(2026, 11, 21))
    assert len(buckets) == 12
    assert buckets[0] == "2025-12"
    assert buckets[-1] == "2026-11"


def test_buckets_cross_a_year_boundary():
    buckets = month_buckets(date(2027, 1, 5))
    assert buckets[-2:] == ["2026-12", "2027-01"]
    assert buckets[0] == "2026-02"


def test_previous_month_across_january():
    assert previous_month_key(date(2027, 1, 5)) == "2026-12"


def test_empty_months_are_zeros():
    months = fill_months(date(2026, 11, 21), {"2026-11": {"revenue_won": 500, "deals_won": 1}})
    assert len(months) == 12
    assert months[0] == {"month": "2025-12", "revenue_won": 0, "deals_won": 0, "deals_lost": 0}
    assert months[-1] == {"month": "2026-11", "revenue_won": 500, "deals_won": 1, "deals_lost": 0}


def test_funnel_is_cumulative_and_leaves_lost_out():
    values = {
        "New": 100,
        "Qualified": 200,
        "Proposal": 300,
        "Negotiation": 400,
        "Won": 500,
        "Lost": 900,
    }
    counts = {"New": 1, "Qualified": 1, "Proposal": 1, "Negotiation": 1, "Won": 1, "Lost": 9}
    result = funnel(values, counts)
    assert [row["stage"] for row in result] == [
        "New",
        "Qualified",
        "Proposal",
        "Negotiation",
        "Won",
    ]
    assert [row["value"] for row in result] == [1500, 1400, 1200, 900, 500]
    assert [row["deals"] for row in result] == [5, 4, 3, 2, 1]


def test_win_rate_with_no_closed_deals_is_zero():
    assert win_rate(0, 0) == 0


def test_win_rate_percent():
    assert win_rate(5, 3) == 63


def test_month_change_when_last_month_was_zero():
    assert month_change(500, 0) is None


def test_month_change_percent():
    assert month_change(150, 100) == 50
    assert month_change(50, 100) == -50
