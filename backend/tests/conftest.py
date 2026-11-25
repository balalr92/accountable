from datetime import date

import pytest
from fastapi.testclient import TestClient

from accountable.main import create_app

TODAY = date(2026, 11, 21)


@pytest.fixture
def db_path(tmp_path):
    """A database file in the system temp folder, never inside the repo."""
    return tmp_path / "test.db"


def open_client(db_path, seed: bool = False) -> TestClient:
    client = TestClient(create_app(db_path, seed=seed))
    client.__enter__()
    client.params = {"today": TODAY.isoformat()}
    return client


@pytest.fixture
def client(db_path):
    """An empty database, with `today` fixed on every request."""
    test_client = open_client(db_path)
    yield test_client
    test_client.__exit__(None, None, None)


@pytest.fixture
def seeded_client(db_path):
    test_client = open_client(db_path, seed=True)
    yield test_client
    test_client.__exit__(None, None, None)
