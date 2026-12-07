"""`python -m accountable.seed [--large] [--today DAY]`: reset the database to the sample data."""

import argparse
from datetime import UTC, date, datetime, time

from accountable.db.engine import database_path, make_engine
from accountable.seed.loader import reset


def parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Reset the database to the sample data.")
    parser.add_argument("--large", action="store_true", help="also add about 5,000 of each record")
    parser.add_argument(
        "--today",
        type=date.fromisoformat,
        help="build the dates around this day instead of today, so a test run is repeatable",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> None:
    args = parse_args(argv)
    engine = make_engine()
    reset(engine, today=args.today, large=args.large, now=_noon(args.today))
    engine.dispose()
    suffix = " plus the large data set" if args.large else ""
    print(f"Reset {database_path()} to the sample data{suffix}.")


def _noon(day: date | None) -> datetime | None:
    return datetime.combine(day, time(12), tzinfo=UTC) if day else None


if __name__ == "__main__":
    main()
