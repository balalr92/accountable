from datetime import date, datetime
from typing import Literal

from pydantic import model_validator

from accountable.models.common import Model, Required, reject_nulls

UserType = Literal["note", "call", "email"]


class ActivityCreate(Model):
    type: UserType
    description: Required
    occurred_at: datetime
    contact_id: int | None = None
    deal_id: int | None = None
    follow_up_date: date | None = None

    @model_validator(mode="after")
    def _exactly_one_link(self):
        if (self.contact_id is None) == (self.deal_id is None):
            raise ValueError("Link the activity to a contact or a deal, not both")
        return self


class ActivityUpdate(Model):
    type: UserType | None = None
    description: Required | None = None
    occurred_at: datetime | None = None
    follow_up_date: date | None = None
    follow_up_done: bool | None = None

    @model_validator(mode="before")
    @classmethod
    def _required_not_empty(cls, values):
        reject_nulls(values, ("type", "description", "occurred_at", "follow_up_done"))
        return values


class ActivityRow(Model):
    id: int
    type: str
    description: str
    occurred_at: datetime
    contact_id: int | None
    contact_name: str | None
    deal_id: int | None
    deal_name: str | None
    follow_up_date: date | None
    follow_up_done: bool
