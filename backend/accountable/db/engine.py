"""Database location and engine, with foreign keys switched on."""

import os
from pathlib import Path

from sqlalchemy import Engine, create_engine, event, inspect

from accountable.db.schema import metadata

REPO_ROOT = Path(__file__).resolve().parents[3]
DEFAULT_DB = REPO_ROOT / "data" / "accountable.db"


def database_path() -> Path:
    configured = os.environ.get("ACCOUNTABLE_DB")
    if not configured:
        return DEFAULT_DB
    path = Path(configured)
    return path if path.is_absolute() else REPO_ROOT / path


def make_engine(path: Path | None = None) -> Engine:
    path = path or database_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{path}")
    event.listen(engine, "connect", _enable_foreign_keys)
    return engine


def _enable_foreign_keys(dbapi_connection, _record) -> None:
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


def is_fresh(engine: Engine) -> bool:
    """True when the database has no tables yet (missing or empty file)."""
    return not inspect(engine).has_table("organizations")


def create_tables(engine: Engine) -> None:
    metadata.create_all(engine)
