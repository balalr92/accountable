from datetime import date, datetime

from accountable.models.common import Model


class Kpis(Model):
    open_value: int
    open_count: int
    expected_revenue: int
    revenue_won_12m: int
    revenue_won_this_month: int
    revenue_won_last_month: int
    month_change_percent: int | None
    deals_won_this_month: int
    win_rate_90d: int


class MonthRow(Model):
    month: str
    revenue_won: int
    deals_won: int
    deals_lost: int


class FunnelRow(Model):
    stage: str
    value: int
    deals: int


class StageRow(Model):
    stage: str
    count: int
    value: int
    expected_revenue: int


class Linked(Model):
    kind: str
    id: int
    name: str | None


class RecentActivity(Model):
    id: int
    type: str
    description: str
    occurred_at: datetime
    linked: Linked


class FollowUp(Model):
    id: int
    type: str
    description: str
    follow_up_date: date
    days: int
    linked: Linked


class FollowUps(Model):
    overdue: list[FollowUp]
    due_today: list[FollowUp]
    upcoming: list[FollowUp]


class Dashboard(Model):
    kpis: Kpis
    monthly: list[MonthRow]
    funnel: list[FunnelRow]
    stages: list[StageRow]
    recent_activity: list[RecentActivity]
    follow_ups: FollowUps
