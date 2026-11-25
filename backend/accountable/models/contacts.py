from datetime import datetime
from typing import Literal

from pydantic import EmailStr, field_validator, model_validator

from accountable.models.common import Model, Optional, Required, reject_nulls

Status = Literal["lead", "qualified", "customer"]


def _clean_email(value):
    if isinstance(value, str):
        return value.strip() or None
    return value


class ContactCreate(Model):
    name: Required
    email: EmailStr | None = None
    phone: Optional = None
    job_title: Optional = None
    organization_id: int | None = None
    status: Status

    _email = field_validator("email", mode="before")(_clean_email)

    @model_validator(mode="after")
    def _email_or_phone(self):
        if not self.email and not self.phone:
            raise ValueError("Add an email or a phone number")
        return self


class ContactUpdate(Model):
    name: Required | None = None
    email: EmailStr | None = None
    phone: Optional = None
    job_title: Optional = None
    organization_id: int | None = None
    status: Status | None = None

    _email = field_validator("email", mode="before")(_clean_email)

    @model_validator(mode="before")
    @classmethod
    def _required_not_empty(cls, values):
        reject_nulls(values, ("name", "status"))
        return values


class ContactRow(Model):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    organization_id: int | None
    organization_name: str | None
    status: str
    created_at: datetime
    updated_at: datetime
