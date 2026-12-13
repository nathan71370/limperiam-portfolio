from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from src.models.contact_message import ContactMessage


def _valid_payload(**overrides) -> dict:
    payload = {
        "name": "Test User",
        "email": "test@example.com",
        "subject": "Hello",
        "message": "This is a test message that is long enough.",
        "website": "",  # honeypot
        "elapsed_ms": 5000,
    }
    payload.update(overrides)
    return payload


def test_post_contact_saves_message(client: TestClient, db_session: Session) -> None:
    response = client.post("/api/v1/contact", json=_valid_payload())
    assert response.status_code == 201
    assert response.json() == {"status": "ok", "stored": True}

    msgs = db_session.query(ContactMessage).all()
    assert len(msgs) == 1
    assert msgs[0].name == "Test User"
    assert msgs[0].email == "test@example.com"
    assert msgs[0].is_read is False


def test_post_contact_honeypot_filled_returns_201_but_does_not_save(
    client: TestClient, db_session: Session
) -> None:
    response = client.post(
        "/api/v1/contact", json=_valid_payload(website="http://spam.example.com")
    )
    # We return 201 to not signal bots that they were detected
    assert response.status_code == 201
    assert response.json() == {"status": "ok", "stored": False}
    msgs = db_session.query(ContactMessage).all()
    assert len(msgs) == 0


def test_post_contact_too_fast_returns_201_but_does_not_save(
    client: TestClient, db_session: Session
) -> None:
    response = client.post("/api/v1/contact", json=_valid_payload(elapsed_ms=500))
    assert response.status_code == 201
    msgs = db_session.query(ContactMessage).all()
    assert len(msgs) == 0


def test_post_contact_invalid_email_returns_422(client: TestClient) -> None:
    response = client.post("/api/v1/contact", json=_valid_payload(email="not-an-email"))
    assert response.status_code == 422


def test_post_contact_message_too_short_returns_422(client: TestClient) -> None:
    response = client.post("/api/v1/contact", json=_valid_payload(message="short"))
    assert response.status_code == 422


def test_post_contact_rate_limited_after_5_requests(
    client: TestClient, db_session: Session
) -> None:
    # Exhaust the 5/minute limit
    for i in range(5):
        response = client.post("/api/v1/contact", json=_valid_payload(email=f"u{i}@example.com"))
        assert response.status_code == 201

    response = client.post("/api/v1/contact", json=_valid_payload(email="6th@example.com"))
    assert response.status_code == 429


def test_post_contact_stores_forwarded_client_ip(client: TestClient, db_session: Session) -> None:
    response = client.post(
        "/api/v1/contact", json=_valid_payload(), headers={"X-Client-IP": "203.0.113.7"}
    )
    assert response.status_code == 201
    assert db_session.query(ContactMessage).one().ip_address == "203.0.113.7"


def test_post_contact_ignores_malformed_client_ip(client: TestClient, db_session: Session) -> None:
    response = client.post(
        "/api/v1/contact", json=_valid_payload(), headers={"X-Client-IP": "not-an-ip"}
    )
    assert response.status_code == 201
    # Falls back to the socket peer (the test client)
    assert db_session.query(ContactMessage).one().ip_address == "testclient"


def test_post_contact_rate_limit_is_per_client_ip(client: TestClient) -> None:
    for i in range(5):
        response = client.post(
            "/api/v1/contact",
            json=_valid_payload(email=f"u{i}@example.com"),
            headers={"X-Client-IP": "203.0.113.7"},
        )
        assert response.status_code == 201

    blocked = client.post(
        "/api/v1/contact", json=_valid_payload(), headers={"X-Client-IP": "203.0.113.7"}
    )
    assert blocked.status_code == 429

    # Another visitor is not affected
    other = client.post(
        "/api/v1/contact", json=_valid_payload(), headers={"X-Client-IP": "198.51.100.9"}
    )
    assert other.status_code == 201


def test_post_contact_honeypot_submissions_count_against_rate_limit(client: TestClient) -> None:
    for _ in range(5):
        response = client.post("/api/v1/contact", json=_valid_payload(website="spam"))
        assert response.status_code == 201

    response = client.post("/api/v1/contact", json=_valid_payload())
    assert response.status_code == 429


def test_post_contact_at_capacity_drops_oldest_read_message(
    client: TestClient, db_session: Session, monkeypatch
) -> None:
    from src.services import contact_service

    monkeypatch.setattr(contact_service, "MAX_STORED_MESSAGES", 2)
    read = ContactMessage(name="Old", email="old@example.com", message="x" * 20, is_read=True)
    unread = ContactMessage(name="Keep", email="keep@example.com", message="x" * 20)
    db_session.add_all([read, unread])
    db_session.commit()

    response = client.post("/api/v1/contact", json=_valid_payload())
    assert response.status_code == 201
    names = {m.name for m in db_session.query(ContactMessage).all()}
    assert names == {"Keep", "Test User"}


def test_post_contact_at_capacity_with_only_unread_returns_503(
    client: TestClient, db_session: Session, monkeypatch
) -> None:
    from src.services import contact_service

    monkeypatch.setattr(contact_service, "MAX_STORED_MESSAGES", 2)
    db_session.add_all(
        [
            ContactMessage(name=f"N{i}", email="a@example.com", message="x" * 20)
            for i in range(2)
        ]
    )
    db_session.commit()

    response = client.post("/api/v1/contact", json=_valid_payload())
    assert response.status_code == 503
    assert db_session.query(ContactMessage).count() == 2
