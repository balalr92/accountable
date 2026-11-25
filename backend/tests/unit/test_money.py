import pytest

from accountable.rules.money import expected_revenue, group_expected_revenue


@pytest.mark.parametrize(
    ("value", "probability", "expected"),
    [
        (12_345, 33, 4_074),
        (50, 25, 13),
        (50_000, 0, 0),
        (50_000, 100, 50_000),
        (0, 60, 0),
    ],
)
def test_expected_revenue_rounds_half_up(value, probability, expected):
    assert expected_revenue(value, probability) == expected


def test_group_sum_is_sum_of_rounded_parts():
    deals = [(50, 25), (50, 25), (12_345, 33)]
    assert group_expected_revenue(deals) == 13 + 13 + 4_074
