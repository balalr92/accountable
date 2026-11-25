from datetime import date

from pydantic import model_validator

from accountable.models.common import Model
from accountable.models.deals import DealRow, Stage


class MoveRequest(Model):
    """Drop a card in `stage`: `after_id` is the card now above it, `before_id` the card below."""

    stage: Stage
    before_id: int | None = None
    after_id: int | None = None
    close_date: date | None = None

    @model_validator(mode="after")
    def _distinct_neighbours(self):
        if self.before_id is not None and self.before_id == self.after_id:
            raise ValueError("before_id and after_id must be different cards")
        return self


class Card(Model):
    id: int
    name: str
    organization_name: str | None
    value: int
    probability: int
    close_date: date
    is_late: bool


class Totals(Model):
    count: int
    total_value: int
    expected_revenue: int


class StageTotals(Totals):
    stage: str


class Column(StageTotals):
    cards: list[Card]


class Board(Model):
    columns: list[Column]
    board: Totals


class MoveResult(Model):
    deal: DealRow
    columns: list[StageTotals]
    board: Totals
