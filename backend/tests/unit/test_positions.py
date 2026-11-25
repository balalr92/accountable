from accountable.rules.positions import needs_renumber, position_between, renumber


def test_between_two_cards_is_the_midpoint():
    assert position_between(1.0, 2.0) == 1.5


def test_top_is_first_minus_one():
    assert position_between(None, 3.0) == 2.0


def test_bottom_is_last_plus_one():
    assert position_between(3.0, None) == 4.0


def test_empty_column_gets_one():
    assert position_between(None, None) == 1.0


def test_tiny_gap_asks_for_renumber():
    assert needs_renumber(1.0, 1.0 + 5e-7) is True
    assert needs_renumber(1.0, 1.5) is False


def test_renumber_keeps_order():
    assert renumber([9, 4, 7]) == {9: 1.0, 4: 2.0, 7: 3.0}
