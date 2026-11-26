"""The fixed sample data (spec 3.6): same every time, dates relative to `today`."""

import random
from datetime import UTC, date, datetime, time, timedelta

from accountable.rules.dashboard import first_day_of_oldest_month
from accountable.rules.stages import OPEN_STAGES, USUAL_PROBABILITY
from accountable.seed import words

SEED = 2026
OPEN_COUNTS = {"New": 7, "Qualified": 7, "Proposal": 6, "Negotiation": 5}
WON, LOST = 22, 13
LATE_DEALS = 4
STATUS_COUNTS = {"lead": 32, "qualified": 20, "customer": 28}
NO_ORGANIZATION = 4
CONTACT_COUNT = 80


def at(day: date, hour: int = 10, minute: int = 0) -> datetime:
    return datetime.combine(day, time(hour, minute), tzinfo=UTC)


def slug(name: str) -> str:
    return "".join(ch for ch in name.lower() if ch.isalnum())


def build_organizations() -> list[dict]:
    rows = []
    for index, (name, industry) in enumerate(words.ORGANIZATIONS, start=1):
        extension = "io" if index % 5 == 0 else "com"
        rows.append(
            {
                "id": index,
                "name": name,
                "website": f"https://{slug(name)}.{extension}",
                "industry": industry,
                "notes": "Key account. Quarterly review with the leadership team."
                if index % 6 == 0
                else None,
            }
        )
    return rows


def _phone(rng: random.Random) -> str:
    return f"+1 {rng.choice(words.AREA_CODES)} 555 01{rng.randint(0, 99):02d}"


def build_contacts(rng: random.Random, organizations: list[dict]) -> list[dict]:
    names = [f"{first} {last}" for first in words.FIRST_NAMES for last in words.LAST_NAMES]
    rng.shuffle(names)
    statuses = [s for s, n in STATUS_COUNTS.items() for _ in range(n)]
    rng.shuffle(statuses)
    rows = []
    for index in range(CONTACT_COUNT):
        with_org = index < CONTACT_COUNT - NO_ORGANIZATION
        org = organizations[index % len(organizations)] if with_org else None
        first, last = names[index].lower().split()
        domain = f"{slug(org['name'])}.com" if org else "gmail.com"
        email = f"{first}.{last}@{domain}"
        phone = _phone(rng)
        if index % 9 == 4:
            email = None
        elif index % 7 == 3:
            phone = None
        rows.append(
            {
                "id": index + 1,
                "name": names[index],
                "email": email,
                "phone": phone,
                "job_title": rng.choice(words.JOB_TITLES),
                "organization_id": org["id"] if org else None,
                "status": statuses[index],
            }
        )
    return rows


def _closed_dates(
    rng: random.Random, today: date, count: int, this_month: int, last_month: int
) -> list[date]:
    month_start = today.replace(day=1)
    window_start = first_day_of_oldest_month(today)
    last_start = (month_start - timedelta(days=1)).replace(day=1)
    dates = [today - timedelta(days=rng.randint(0, today.day - 1)) for _ in range(this_month)]
    span = (month_start - last_start).days
    dates += [last_start + timedelta(days=rng.randint(0, span - 1)) for _ in range(last_month)]
    older = (last_start - window_start).days
    rest = count - this_month - last_month
    dates += [window_start + timedelta(days=rng.randint(0, older - 1)) for _ in range(rest)]
    return dates


def _stage_plan(rng: random.Random) -> list[str]:
    plan = [stage for stage, n in OPEN_COUNTS.items() for _ in range(n)]
    plan += ["Won"] * WON + ["Lost"] * LOST
    rng.shuffle(plan)
    return plan


def build_deals(
    rng: random.Random, today: date, organizations: list[dict], contacts: list[dict]
) -> list[dict]:
    plan = _stage_plan(rng)
    won_dates = _closed_dates(rng, today, WON, this_month=3, last_month=3)
    lost_dates = _closed_dates(rng, today, LOST, this_month=1, last_month=1)
    late_left = dict.fromkeys(OPEN_STAGES, 1)
    bases = len(words.DEAL_BASES)
    base_orgs = [organizations[(k * 7) % len(organizations)] for k in range(bases)]
    rows = []
    for index, stage in enumerate(plan):
        org = base_orgs[index % bases]
        people = [c for c in contacts if c["organization_id"] == org["id"]]
        contact = rng.choice(people) if people and rng.random() < 0.9 else None
        if stage == "Won":
            close = won_dates.pop()
        elif stage == "Lost":
            close = lost_dates.pop()
        elif late_left.get(stage):
            late_left[stage] = 0
            close = today - timedelta(days=rng.randint(3, 40))
        else:
            close = today + timedelta(days=rng.randint(7, 150))
        probability = USUAL_PROBABILITY[stage]
        if stage in OPEN_STAGES and index % 11 == 0:
            probability = min(95, probability + 10)
        rows.append(
            {
                "id": index + 1,
                "name": words.DEAL_BASES[index % bases] + words.DEAL_SUFFIXES[index // bases],
                "organization_id": org["id"],
                "contact_id": contact["id"] if contact else None,
                "stage": stage,
                "value": rng.randint(10, 200) * 500,
                "probability": probability,
                "close_date": close,
            }
        )
    _assign_positions(rng, rows)
    return rows


def _assign_positions(rng: random.Random, deals: list[dict]) -> None:
    """Closed columns start newest close date first (R-21); open ones in a fixed shuffle."""
    for stage in ("New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"):
        column = [d for d in deals if d["stage"] == stage]
        if stage in OPEN_STAGES:
            rng.shuffle(column)
        else:
            column.sort(key=lambda d: (d["close_date"], d["id"]), reverse=True)
        for position, deal in enumerate(column, start=1):
            deal["position"] = float(position)


def _path(rng: random.Random, stage: str) -> list[str]:
    if stage in OPEN_STAGES:
        return list(OPEN_STAGES[: OPEN_STAGES.index(stage) + 1])
    if stage == "Won":
        return [*OPEN_STAGES, "Won"]
    return [*OPEN_STAGES[: rng.randint(1, 4)], "Lost"]


def build_stage_trails(
    rng: random.Random, today: date, now: datetime, deals: list[dict], first_id: int
) -> list[dict]:
    rows = []
    for deal in deals:
        path = _path(rng, deal["stage"])
        if len(path) < 2:
            continue
        closed = deal["stage"] not in OPEN_STAGES
        last_day = deal["close_date"] if closed else today - timedelta(days=rng.randint(1, 20))
        for index in range(len(path) - 1, 0, -1):
            rows.append(
                {
                    "id": first_id + len(rows),
                    "type": "stage_change",
                    "description": f"Moved from {path[index - 1]} to {path[index]}",
                    "occurred_at": min(at(last_day, rng.randint(9, 17), rng.randint(0, 59)), now),
                    "deal_id": deal["id"],
                    "contact_id": None,
                    "follow_up_date": None,
                    "follow_up_done": False,
                }
            )
            last_day -= timedelta(days=rng.randint(4, 20))
    return rows


FOLLOW_UP_PLAN = [("overdue", 5), ("today", 2), ("upcoming", 6), ("done", 8)]
PLAIN_ACTIVITIES = 40


def _follow_up_date(rng: random.Random, kind: str, today: date) -> date:
    if kind == "overdue":
        return today - timedelta(days=rng.randint(1, 9))
    if kind == "today":
        return today
    if kind == "upcoming":
        return today + timedelta(days=rng.randint(1, 14))
    return today - timedelta(days=rng.randint(2, 30))


def _when(
    rng: random.Random, today: date, now: datetime, newest_days: int, oldest_days: int
) -> datetime:
    days_ago = rng.randint(newest_days, oldest_days)
    if days_ago == 0:
        return now - timedelta(hours=rng.randint(1, 5), minutes=rng.randint(0, 59))
    return at(today - timedelta(days=days_ago), rng.randint(9, 17), rng.randint(0, 59))


def _text(rng: random.Random, kind: str) -> str:
    return rng.choice(
        {"note": words.NOTE_TEXTS, "call": words.CALL_TEXTS, "email": words.EMAIL_TEXTS}[kind]
    )


def _target(rng: random.Random, deals: list[dict], contacts: list[dict], open_first: bool) -> dict:
    if rng.random() < 0.6:
        pool = [d for d in deals if d["stage"] in OPEN_STAGES] if open_first else deals
        return {"deal_id": rng.choice(pool)["id"], "contact_id": None}
    return {"deal_id": None, "contact_id": rng.choice(contacts)["id"]}


def build_human_activities(
    rng: random.Random,
    today: date,
    now: datetime,
    deals: list[dict],
    contacts: list[dict],
    first_id: int,
) -> list[dict]:
    rows = []
    for kind, count in FOLLOW_UP_PLAN:
        for _ in range(count):
            due = _follow_up_date(rng, kind, today)
            logged = (
                at(due - timedelta(days=rng.randint(3, 10)), 14)
                if kind in ("overdue", "done")
                else None
            )
            rows.append(
                {
                    "type": rng.choice(["call", "email", "note"]),
                    "description": rng.choice(words.FOLLOW_UP_TEXTS),
                    "occurred_at": logged or _when(rng, today, now, 0, 6),
                    **_target(rng, deals, contacts, open_first=True),
                    "follow_up_date": due,
                    "follow_up_done": kind == "done",
                }
            )
    for index in range(PLAIN_ACTIVITIES):
        kind = rng.choice(["note", "call", "email"])
        rows.append(
            {
                "type": kind,
                "description": _text(rng, kind),
                "occurred_at": _when(rng, today, now, 0 if index < 4 else 1, 60),
                **_target(rng, deals, contacts, open_first=False),
                "follow_up_date": None,
                "follow_up_done": False,
            }
        )
    return [{"id": first_id + i, **row} for i, row in enumerate(rows)]


def build_sample(today: date, now: datetime | None = None) -> dict[str, list[dict]]:
    """All sample rows, keyed by table name. Same output for the same `today`."""
    rng = random.Random(SEED)
    now = now or at(today, 12)
    organizations = build_organizations()
    contacts = build_contacts(rng, organizations)
    deals = build_deals(rng, today, organizations, contacts)
    trails = build_stage_trails(rng, today, now, deals, first_id=1)
    human = build_human_activities(rng, today, now, deals, contacts, first_id=len(trails) + 1)
    return {
        "organizations": organizations,
        "contacts": contacts,
        "deals": deals,
        "activities": [*trails, *human],
    }
