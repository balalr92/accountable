from datetime import date, datetime, timezone

import pytest
from pydantic import ValidationError

from accountable.models.activities import ActivityCreate
from accountable.models.contacts import ContactCreate, ContactUpdate
from accountable.models.deals import DealCreate, DealUpdate
from accountable.models.organizations import OrganizationCreate, OrganizationUpdate

DEAL = {
    "name": "Fleet tracking",
    "organization_id": 1,
    "stage": "New",
    "value": 48_000,
    "close_date": "2026-12-12",
}
LEAD = {"name": "Dana", "status": "lead"}
NOW = datetime(2026, 11, 21, 9, 0, tzinfo=timezone.utc)


def fields_with_errors(error: pytest.ExceptionInfo) -> set[str]:
    return {item["loc"][0] for item in error.value.errors()}


def test_organization_needs_name():
    with pytest.raises(ValidationError) as error:
        OrganizationCreate.model_validate({})
    assert fields_with_errors(error) == {"name"}


def test_blank_name_is_missing():
    with pytest.raises(ValidationError):
        OrganizationCreate.model_validate({"name": "   "})


def test_contact_missing_fields_each_get_an_error():
    with pytest.raises(ValidationError) as error:
        ContactCreate.model_validate({"email": "a@b.com"})
    assert fields_with_errors(error) == {"name", "status"}


def test_contact_with_neither_email_nor_phone_fails():
    with pytest.raises(ValidationError):
        ContactCreate.model_validate({"name": "Dana", "status": "lead"})


@pytest.mark.parametrize("contact", [{"email": "dana@northwind.com"}, {"phone": "+1 415 555 0134"}])
def test_contact_with_either_passes(contact):
    assert ContactCreate.model_validate({**LEAD, **contact}).name == "Dana"


def test_deal_missing_fields_each_get_an_error():
    with pytest.raises(ValidationError) as error:
        DealCreate.model_validate({})
    assert fields_with_errors(error) == {"name", "organization_id", "stage", "value", "close_date"}


def test_activity_with_both_or_neither_link_fails():
    base = {"type": "note", "description": "Hi", "occurred_at": NOW}
    with pytest.raises(ValidationError):
        ActivityCreate.model_validate(base)
    with pytest.raises(ValidationError):
        ActivityCreate.model_validate({**base, "contact_id": 1, "deal_id": 2})
    assert ActivityCreate.model_validate({**base, "contact_id": 1}).contact_id == 1


def test_bad_email_is_rejected():
    with pytest.raises(ValidationError):
        ContactCreate.model_validate({**LEAD, "email": "not-an-email"})


def test_website_gets_https():
    assert (
        OrganizationCreate.model_validate({"name": "Acme", "website": "acme.com"}).website
        == "https://acme.com"
    )


def test_website_keeps_http():
    assert (
        OrganizationCreate.model_validate({"name": "Acme", "website": "http://acme.com"}).website
        == "http://acme.com"
    )


@pytest.mark.parametrize("probability", [-1, 101])
def test_probability_out_of_range_is_rejected(probability):
    with pytest.raises(ValidationError):
        DealCreate.model_validate({**DEAL, "probability": probability})


def test_phone_is_kept_as_typed():
    contact = ContactCreate.model_validate({**LEAD, "phone": " +1 (415) 555-0134 x12 "})
    assert contact.phone == "+1 (415) 555-0134 x12"


def test_value_zero_is_accepted():
    assert DealCreate.model_validate({**DEAL, "value": 0}).value == 0


@pytest.mark.parametrize("value", [-1, 12.5])
def test_negative_and_decimal_values_are_rejected(value):
    with pytest.raises(ValidationError):
        DealCreate.model_validate({**DEAL, "value": value})


def test_client_cannot_send_stage_change_type():
    with pytest.raises(ValidationError):
        ActivityCreate.model_validate(
            {"type": "stage_change", "description": "Moved", "occurred_at": NOW, "deal_id": 1}
        )


def test_deal_close_date_is_parsed():
    assert DealCreate.model_validate(DEAL).close_date == date(2026, 12, 12)


def test_updates_can_leave_required_fields_out_but_not_empty():
    assert OrganizationUpdate().model_fields_set == set()
    with pytest.raises(ValidationError):
        OrganizationUpdate(name=None)
    with pytest.raises(ValidationError):
        ContactUpdate(status=None)
    with pytest.raises(ValidationError):
        DealUpdate(close_date=None)
