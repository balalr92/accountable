from datetime import date, timedelta

import pytest

from accountable.rules.stages import (
    STAGES,
    USUAL_PROBABILITY,
    RuleViolation,
    apply_stage_change,
    is_late,
    is_open,
)

TODAY = date(2026, 11, 21)
YESTERDAY = TODAY - timedelta(days=1)
LATER = TODAY + timedelta(days=30)


def change(old, new, probability=None, close_date=None, old_close=LATER, old_probability=10):
    return apply_stage_change(old, old_close, old_probability, new, probability, close_date, TODAY)


@pytest.mark.parametrize("stage", STAGES)
def test_new_deal_takes_usual_probability(stage):
    result = apply_stage_change(None, None, None, stage, None, LATER, TODAY)
    assert result.probability == USUAL_PROBABILITY[stage]
    assert result.stage_changed is False


def test_new_deal_keeps_probability_it_was_given():
    result = apply_stage_change(None, None, None, "Proposal", 55, LATER, TODAY)
    assert result.probability == 55


def test_stage_change_sets_usual_probability():
    result = change("Proposal", "Negotiation", old_probability=40)
    assert (result.probability, result.stage_changed) == (60, True)


def test_stage_change_with_probability_keeps_it():
    assert change("Proposal", "Negotiation", probability=45).probability == 45


def test_probability_change_alone_keeps_stage():
    result = change("Proposal", "Proposal", probability=45, old_probability=40)
    assert (result.probability, result.stage_changed) == (45, False)


def test_hand_set_probability_survives_edit_without_stage_change():
    result = change("Proposal", "Proposal", old_probability=45)
    assert result.probability == 45


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_closing_with_future_date_moves_it_to_today(stage):
    assert change("Negotiation", stage, old_close=LATER).close_date == TODAY


@pytest.mark.parametrize("past", [YESTERDAY, TODAY])
def test_closing_with_past_or_today_date_keeps_it(past):
    assert change("Negotiation", "Won", old_close=past).close_date == past


def test_won_to_lost_with_future_date_moves_it():
    assert change("Won", "Lost", old_close=LATER).close_date == TODAY


def test_won_to_lost_keeps_past_date():
    assert change("Won", "Lost", old_close=YESTERDAY).close_date == YESTERDAY


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_reopen_without_close_date_is_rejected(stage):
    with pytest.raises(RuleViolation) as error:
        change(stage, "New")
    assert error.value.field == "close_date"


def test_reopen_with_yesterday_is_rejected():
    with pytest.raises(RuleViolation):
        change("Won", "New", close_date=YESTERDAY)


def test_reopen_with_today_is_accepted():
    result = change("Won", "New", close_date=TODAY)
    assert (result.close_date, result.probability) == (TODAY, 10)


def test_open_to_open_needs_no_close_date():
    result = change("New", "Qualified", old_close=LATER)
    assert result.close_date == LATER


@pytest.mark.parametrize(
    ("stage", "close_date", "expected"),
    [
        ("New", YESTERDAY, True),
        ("Negotiation", TODAY, False),
        ("Proposal", LATER, False),
        ("Won", YESTERDAY, False),
        ("Lost", YESTERDAY, False),
    ],
)
def test_is_late(stage, close_date, expected):
    assert is_late(stage, close_date, TODAY) is expected


def test_is_open_for_each_stage():
    assert [is_open(stage) for stage in STAGES] == [True, True, True, True, False, False]
