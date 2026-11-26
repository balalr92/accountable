"""Stage rules: probabilities (R-01, R-02), close dates (R-03, R-28), late (R-04)."""

from dataclasses import dataclass
from datetime import date

STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
OPEN_STAGES = STAGES[:4]
CLOSED_STAGES = STAGES[4:]
USUAL_PROBABILITY = {
    "New": 10,
    "Qualified": 20,
    "Proposal": 40,
    "Negotiation": 60,
    "Won": 100,
    "Lost": 0,
}


class RuleViolation(Exception):
    """A business rule refused the change; carries the field to blame."""

    def __init__(self, field: str, message: str, where: str = "body"):
        super().__init__(message)
        self.field = field
        self.message = message
        self.where = where


@dataclass(frozen=True)
class StageResult:
    probability: int
    close_date: date
    stage_changed: bool


def _require[T](value: T | None) -> T:
    """Narrow a value the caller's contract guarantees (see apply_stage_change)."""
    assert value is not None
    return value


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def usual_probability(stage: str) -> int:
    return USUAL_PROBABILITY[stage]


def is_late(stage: str, close_date: date, today: date) -> bool:
    return is_open(stage) and close_date < today


def _cap_at_today(stage: str, close_date: date, today: date) -> date:
    if not is_open(stage) and close_date > today:
        return today
    return close_date


def _check_reopen(close_date: date | None, today: date) -> date:
    if close_date is None or close_date < today:
        raise RuleViolation("close_date", "Pick a new close date of today or later to reopen")
    return close_date


def apply_stage_change(
    old_stage: str | None,
    old_close_date: date | None,
    old_probability: int | None,
    new_stage: str,
    probability: int | None,
    close_date: date | None,
    today: date,
) -> StageResult:
    """Work out the probability and close date a save should store.

    `probability` and `close_date` are what the client sent (None when absent).
    `old_*` are None for a deal being created. A new deal needs a close date, and an
    existing deal has its old probability and close date.
    """
    if old_stage is None:
        chosen = usual_probability(new_stage) if probability is None else probability
        return StageResult(chosen, _cap_at_today(new_stage, _require(close_date), today), False)

    if new_stage == old_stage:
        chosen = _require(old_probability) if probability is None else probability
        return StageResult(chosen, _require(close_date or old_close_date), False)

    chosen = usual_probability(new_stage) if probability is None else probability
    if not is_open(old_stage) and is_open(new_stage):
        effective = _check_reopen(close_date, today)
    else:
        effective = _cap_at_today(new_stage, _require(close_date or old_close_date), today)
    return StageResult(chosen, effective, True)
