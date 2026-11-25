from datetime import datetime

from pydantic import model_validator

from accountable.models.common import Model, Optional, Required, Website, reject_nulls


class OrganizationCreate(Model):
    name: Required
    website: Website = None
    industry: Optional = None
    notes: Optional = None


class OrganizationUpdate(Model):
    name: Required | None = None
    website: Website = None
    industry: Optional = None
    notes: Optional = None

    @model_validator(mode="before")
    @classmethod
    def _name_not_empty(cls, values):
        reject_nulls(values, ("name",))
        return values


class OrganizationRow(Model):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    contact_count: int
    deal_count: int
    open_value: int
    created_at: datetime
    updated_at: datetime


class OrganizationRef(Model):
    id: int
    name: str


class Duplicate(Model):
    id: int
    name: str
    email: str | None = None
