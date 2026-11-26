"""The ~5,000-per-table generator (R-29), shared with the speed test."""

import random
from datetime import date, datetime, timedelta
from typing import Any

from accountable.rules.dashboard import first_day_of_oldest_month
from accountable.rules.stages import OPEN_STAGES, USUAL_PROBABILITY
from accountable.seed import words
from accountable.seed.sample import at, slug

SEED = 5000
OPEN_SHARE, WON_SHARE = 0.10, 0.55  # the rest are lost
ORG_PREFIXES = ["Blue", "Red", "Nova", "Pine", "Atlas", "Delta", "Echo", "Falcon", "Iron", "Lumen"]
ORG_SUFFIXES = ["Systems", "Partners", "Group", "Holdings", "Works", "Labs", "Supply", "Services"]


def _organizations(rng: random.Random, count: int, first_id: int) -> list[dict]:
    rows = []
    for n in range(count):
        name = f"{rng.choice(ORG_PREFIXES)} {rng.choice(ORG_SUFFIXES)} {n + 1}"
        rows.append(
            {
                "id": first_id + n,
                "name": name,
                "website": f"https://{slug(name)}.com",
                "industry": rng.choice(words.INDUSTRIES),
                "notes": None,
            }
        )
    return rows


def _contacts(rng: random.Random, count: int, first_id: int, org_ids: list[int]) -> list[dict]:
    rows = []
    for n in range(count):
        first, last = rng.choice(words.FIRST_NAMES), rng.choice(words.LAST_NAMES)
        rows.append(
            {
                "id": first_id + n,
                "name": f"{first} {last}",
                "email": f"{first}.{last}{n + 1}@example{n % 50}.com".lower(),
                "phone": f"+1 {rng.choice(words.AREA_CODES)} 555 {rng.randint(0, 9999):04d}",
                "job_title": rng.choice(words.JOB_TITLES),
                "organization_id": rng.choice(org_ids) if n % 40 else None,
                "status": rng.choices(["lead", "qualified", "customer"], [4, 3, 3])[0],
            }
        )
    return rows


def _stage(rng: random.Random) -> str:
    roll = rng.random()
    if roll < OPEN_SHARE:
        return rng.choice(OPEN_STAGES)
    return "Won" if roll < OPEN_SHARE + WON_SHARE else "Lost"


def _deals(
    rng: random.Random,
    today: date,
    count: int,
    first_id: int,
    org_ids: list[int],
    contact_ids: list[int],
    next_position: dict[str, float],
) -> list[dict]:
    window_start = first_day_of_oldest_month(today)
    span = (today - window_start).days
    rows: list[dict[str, Any]] = []
    for n in range(count):
        stage = _stage(rng)
        if stage in OPEN_STAGES:
            close = today + timedelta(days=rng.randint(-30, 120))
        else:
            close = today - timedelta(days=rng.randint(0, span))
        rows.append(
            {
                "id": first_id + n,
                "name": f"{rng.choice(words.DEAL_BASES)} {n + 1}",
                "organization_id": rng.choice(org_ids),
                "contact_id": rng.choice(contact_ids),
                "stage": stage,
                "value": rng.randint(10, 200) * 500,
                "probability": USUAL_PROBABILITY[stage],
                "close_date": close,
            }
        )
    for stage in USUAL_PROBABILITY:
        column = [d for d in rows if d["stage"] == stage]
        column.sort(key=lambda d: d["close_date"], reverse=stage not in OPEN_STAGES)
        for rank, deal in enumerate(column):
            deal["position"] = next_position.get(stage, 1.0) + rank
    return rows


def _activities(
    rng: random.Random,
    today: date,
    now: datetime,
    count: int,
    first_id: int,
    deal_ids: list[int],
    contact_ids: list[int],
) -> list[dict]:
    rows = []
    for n in range(count):
        kind = rng.choice(["note", "call", "email"])
        on_deal = rng.random() < 0.6
        has_follow_up = rng.random() < 0.03
        rows.append(
            {
                "id": first_id + n,
                "type": kind,
                "description": rng.choice(words.NOTE_TEXTS + words.CALL_TEXTS + words.EMAIL_TEXTS),
                "occurred_at": min(
                    at(today - timedelta(days=rng.randint(0, 365)), rng.randint(9, 17)), now
                ),
                "deal_id": rng.choice(deal_ids) if on_deal else None,
                "contact_id": None if on_deal else rng.choice(contact_ids),
                "follow_up_date": today + timedelta(days=rng.randint(-10, 20))
                if has_follow_up
                else None,
                "follow_up_done": has_follow_up and rng.random() < 0.5,
            }
        )
    return rows


def build_large(
    today: date, now: datetime, sample: dict[str, list[dict]], count: int = 5000
) -> dict[str, list[dict]]:
    """About `count` more rows of each kind, ids continuing after the sample's."""
    rng = random.Random(SEED)
    next_id = {name: max(r["id"] for r in rows) + 1 for name, rows in sample.items()}
    next_position = {}
    for deal in sample["deals"]:
        next_position[deal["stage"]] = max(
            next_position.get(deal["stage"], 0), deal["position"] + 1
        )
    organizations = _organizations(rng, count, next_id["organizations"])
    org_ids = [r["id"] for r in sample["organizations"] + organizations]
    contacts = _contacts(rng, count, next_id["contacts"], org_ids)
    contact_ids = [r["id"] for r in sample["contacts"] + contacts]
    deals = _deals(rng, today, count, next_id["deals"], org_ids, contact_ids, next_position)
    deal_ids = [r["id"] for r in deals]
    activities = _activities(rng, today, now, count, next_id["activities"], deal_ids, contact_ids)
    return {
        "organizations": organizations,
        "contacts": contacts,
        "deals": deals,
        "activities": activities,
    }
