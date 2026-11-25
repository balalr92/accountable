from datetime import date, timedelta

import pytest

from accountable.rules.follow_ups import group_follow_up

TODAY = date(2026, 11, 21)


@pytest.mark.parametrize(
    ("offset", "done", "expected"),
    [
        (-1, False, "overdue"),
        (0, False, "due_today"),
        (1, False, "upcoming"),
        (14, False, "upcoming"),
        (15, False, None),
        (-1, True, None),
        (0, True, None),
        (3, True, None),
    ],
)
def test_group_follow_up(offset, done, expected):
    assert group_follow_up(TODAY + timedelta(days=offset), done, TODAY) == expected


def test_no_follow_up_date_is_hidden():
    assert group_follow_up(None, False, TODAY) is None
