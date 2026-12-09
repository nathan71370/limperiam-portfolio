from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from src.auth import hash_password
from src.deps import COOKIE_NAME
from src.models.admin_user import AdminUser


def _create_admin(
    db: Session, email: str = "admin@test.com", password: str = "secret123"
) -> AdminUser:
    user = AdminUser(email=email, password_hash=hash_password(password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def test_login_with_valid_credentials_sets_cookie(client: TestClient, db_session: Session) -> None:
    _create_admin(db_session)

    response = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@test.com", "password": "secret123"},
    )
    assert response.status_code == 200
    assert COOKIE_NAME in response.cookies


def test_login_wrong_password_returns_401(client: TestClient, db_session: Session) -> None:
    _create_admin(db_session)

    response = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@test.com", "password": "wrong"},
    )
    assert response.status_code == 401


def test_login_unknown_user_returns_401(client: TestClient) -> None:
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "ghost@test.com", "password": "any"},
    )
    assert response.status_code == 401


def test_me_without_cookie_returns_401(client: TestClient) -> None:
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401


def test_me_with_valid_cookie_returns_user(client: TestClient, db_session: Session) -> None:
    _create_admin(db_session)
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@test.com", "password": "secret123"},
    )
    cookie = login.cookies[COOKIE_NAME]

    response = client.get("/api/v1/auth/me", cookies={COOKIE_NAME: cookie})
    assert response.status_code == 200
    assert response.json()["email"] == "admin@test.com"


def test_logout_clears_cookie(client: TestClient, db_session: Session) -> None:
    _create_admin(db_session)
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@test.com", "password": "secret123"},
    )
    cookie = login.cookies[COOKIE_NAME]

    response = client.post("/api/v1/auth/logout", cookies={COOKIE_NAME: cookie})
    assert response.status_code == 200
    # After logout, /me should fail
    me_response = client.get("/api/v1/auth/me")
    assert me_response.status_code == 401


def test_login_rate_limit_is_per_client_ip(client: TestClient, db_session: Session) -> None:
    _create_admin(db_session)
    for i in range(5):
        response = client.post(
            "/api/v1/auth/login",
            json={"email": f"ghost{i}@test.com", "password": "wrong"},
            headers={"X-Client-IP": "203.0.113.7"},
        )
        assert response.status_code == 401

    blocked = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@test.com", "password": "secret123"},
        headers={"X-Client-IP": "203.0.113.7"},
    )
    assert blocked.status_code == 429

    # The admin, coming from another address, can still log in
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@test.com", "password": "secret123"},
        headers={"X-Client-IP": "198.51.100.9"},
    )
    assert response.status_code == 200


def test_login_blocked_after_too_many_failures_for_one_email(
    client: TestClient, db_session: Session
) -> None:
    _create_admin(db_session)
    _create_admin(db_session, email="other@test.com")
    # Failures spread over many addresses, so the per-address limit never triggers
    for i in range(10):
        response = client.post(
            "/api/v1/auth/login",
            json={"email": "Admin@Test.com", "password": "wrong"},
            headers={"X-Client-IP": f"203.0.113.{i + 1}"},
        )
        assert response.status_code == 401

    blocked = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@test.com", "password": "secret123"},
        headers={"X-Client-IP": "198.51.100.9"},
    )
    assert blocked.status_code == 429

    other = client.post(
        "/api/v1/auth/login",
        json={"email": "other@test.com", "password": "secret123"},
        headers={"X-Client-IP": "198.51.100.9"},
    )
    assert other.status_code == 200


def test_login_success_clears_failures_for_email(client: TestClient, db_session: Session) -> None:
    _create_admin(db_session)
    for round_ in range(3):
        for i in range(4):
            client.post(
                "/api/v1/auth/login",
                json={"email": "admin@test.com", "password": "wrong"},
                headers={"X-Client-IP": f"203.0.113.{round_ * 10 + i + 1}"},
            )
        response = client.post(
            "/api/v1/auth/login",
            json={"email": "admin@test.com", "password": "secret123"},
            headers={"X-Client-IP": f"198.51.100.{round_ + 1}"},
        )
        assert response.status_code == 200


def test_login_unknown_user_still_runs_a_password_check(client: TestClient, monkeypatch) -> None:
    from src import auth

    calls: list[str] = []
    real = auth.verify_password

    def spy(plain: str, hashed: str) -> bool:
        calls.append(hashed)
        return real(plain, hashed)

    monkeypatch.setattr(auth, "verify_password", spy)
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "ghost@test.com", "password": "any"},
    )
    assert response.status_code == 401
    assert calls == [auth._DUMMY_HASH]


def test_me_with_token_without_numeric_subject_returns_401(client: TestClient) -> None:
    from src.auth import create_access_token

    token = create_access_token({"sub": "not-a-number"})
    response = client.get("/api/v1/auth/me", cookies={COOKIE_NAME: token})
    assert response.status_code == 401


def test_login_with_password_over_72_bytes_is_a_clean_401(
    client: TestClient, db_session: Session
) -> None:
    # bcrypt 5 raises on inputs over 72 bytes instead of truncating them
    _create_admin(db_session)
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@test.com", "password": "é" * 200},
    )
    assert response.status_code == 401


def test_login_verifies_hash_created_by_bcrypt_4(client: TestClient, db_session: Session) -> None:
    # Hash in the format stored by earlier versions (bcrypt 4 / passlib)
    legacy = "$2b$04$cVWp4XaNU8a4v1uMRum2SO026BWLIoQMD/TXg5uZV.0P.uO8m3YEm"
    db_session.add(AdminUser(email="old@test.com", password_hash=legacy))
    db_session.commit()
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "old@test.com", "password": "Kk4DQuMMfZL9o"},
    )
    assert response.status_code == 200
