"""`python -m accountable.seed [--large]`: reset the database to the sample data."""

import argparse

from accountable.db.engine import database_path, make_engine
from accountable.seed.loader import reset


def main() -> None:
    parser = argparse.ArgumentParser(description="Reset the database to the sample data.")
    parser.add_argument("--large", action="store_true", help="also add about 5,000 of each record")
    args = parser.parse_args()
    engine = make_engine()
    reset(engine, large=args.large)
    engine.dispose()
    suffix = " plus the large data set" if args.large else ""
    print(f"Reset {database_path()} to the sample data{suffix}.")


if __name__ == "__main__":
    main()
