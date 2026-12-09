import os
from collections.abc import Generator

# Settings refuse a placeholder JWT secret outside debug: set one before the app is imported.
os.environ.setdefault("JWT_SECRET", "test-only-secret-0123456789abcdefghijklmnop")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import Session, sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from src.database import get_db  # noqa: E402
from src.main import app  # noqa: E402
from src.models.base import Base  # noqa: E402

TEST_DATABASE_URL = "sqlite:///:memory:"


@pytest.fixture
def engine():
    eng = create_engine(
        TEST_DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=eng)
    yield eng
    Base.metadata.drop_all(bind=eng)


@pytest.fixture
def db_session(engine) -> Generator[Session, None, None]:
    TestSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestSession()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db_session: Session) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture(autouse=True)
def reset_rate_limiter():
    """Reset slowapi limiter state before each test."""
    from src.rate_limit import limiter, reset_login_failures

    limiter.reset()
    reset_login_failures()
    yield


@pytest.fixture(autouse=True)
def isolated_upload_dir(tmp_path, monkeypatch):
    """Each test uses its own upload directory."""
    upload_dir = tmp_path / "uploads"
    upload_dir.mkdir(exist_ok=True)
    monkeypatch.setenv("UPLOAD_DIR", str(upload_dir))
    # Bust the @lru_cache so the new env value is picked up
    from src.config import get_settings

    get_settings.cache_clear()
    yield upload_dir
    get_settings.cache_clear()
