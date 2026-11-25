from datetime import date, datetime
from typing import Literal

from pydantic import model_validator

from accountable.models.common import Model, Percent, Required, Whole, reject_nulls

Stage = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]


class DealCreate(Model):
    name: Required
    organization_id: int
    contact_id: int | None = None
    stage: Stage
    value: Whole
    probability: Percent | None = None
    close_date: date


class DealUpdate(Model):
    name: Required | None = None
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage | None = None
    value: Whole | None = None
    probability: Percent | None = None
    close_date: date | None = None

    @model_validator(mode="before")
    @classmethod
    def _required_not_empty(cls, values):
        reject_nulls(values, ("name", "stage", "value", "close_date"))
        return values


class DealRow(Model):
    id: int
    name: str
    organization_id: int | None
    organization_name: str | None
    contact_id: int | None
    contact_name: str | None
    stage: str
    value: int
    probability: int
    expected_revenue: int
    close_date: date
    is_late: bool
    position: float
    created_at: datetime
    updated_at: datetime
