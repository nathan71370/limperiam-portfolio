from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from src.auth import hash_password
from src.deps import COOKIE_NAME
from src.models.admin_user import AdminUser
from src.models.project import Project


def _login(client: TestClient, db: Session) -> str:
    user = AdminUser(email="a@b.com", password_hash=hash_password("pass1234"))
    db.add(user)
    db.commit()
    response = client.post("/api/v1/auth/login", json={"email": "a@b.com", "password": "pass1234"})
    return response.cookies[COOKIE_NAME]


def test_list_admin_projects_without_auth_returns_401(client: TestClient) -> None:
    response = client.get("/api/v1/admin/projects")
    assert response.status_code == 401


def test_list_admin_projects_with_auth_returns_all_including_drafts(
    client: TestClient, db_session: Session
) -> None:
    token = _login(client, db_session)
    db_session.add(
        Project(slug="pub", title="P", description="d", tech_stack="[]", is_published=True)
    )
    db_session.add(
        Project(slug="draft", title="D", description="d", tech_stack="[]", is_published=False)
    )
    db_session.commit()

    response = client.get("/api/v1/admin/projects", cookies={COOKIE_NAME: token})
    assert response.status_code == 200
    assert len(response.json()) == 2


def test_create_project(client: TestClient, db_session: Session) -> None:
    token = _login(client, db_session)
    payload = {
        "slug": "new-proj",
        "title": "New",
        "description": "A new project",
        "tech_stack": ["Python", "FastAPI"],
        "is_published": False,
    }
    response = client.post("/api/v1/admin/projects", json=payload, cookies={COOKIE_NAME: token})
    assert response.status_code == 201
    data = response.json()
    assert data["slug"] == "new-proj"
    assert data["tech_stack"] == ["Python", "FastAPI"]


def test_create_project_duplicate_slug_returns_409(client: TestClient, db_session: Session) -> None:
    token = _login(client, db_session)
    db_session.add(Project(slug="dup", title="A", description="d", tech_stack="[]"))
    db_session.commit()

    payload = {"slug": "dup", "title": "B", "description": "d", "tech_stack": []}
    response = client.post("/api/v1/admin/projects", json=payload, cookies={COOKIE_NAME: token})
    assert response.status_code == 409


def test_update_project(client: TestClient, db_session: Session) -> None:
    token = _login(client, db_session)
    p = Project(slug="orig", title="Orig", description="d", tech_stack="[]")
    db_session.add(p)
    db_session.commit()

    response = client.put(
        f"/api/v1/admin/projects/{p.id}",
        json={"title": "Updated"},
        cookies={COOKIE_NAME: token},
    )
    assert response.status_code == 200
    assert response.json()["title"] == "Updated"


def test_update_project_not_found_returns_404(client: TestClient, db_session: Session) -> None:
    token = _login(client, db_session)
    response = client.put(
        "/api/v1/admin/projects/999", json={"title": "X"}, cookies={COOKIE_NAME: token}
    )
    assert response.status_code == 404


def test_delete_project(client: TestClient, db_session: Session) -> None:
    token = _login(client, db_session)
    p = Project(slug="to-del", title="X", description="d", tech_stack="[]")
    db_session.add(p)
    db_session.commit()
    p_id = p.id

    response = client.delete(f"/api/v1/admin/projects/{p_id}", cookies={COOKIE_NAME: token})
    assert response.status_code == 204
    assert db_session.query(Project).filter(Project.id == p_id).first() is None


def _project_payload(**overrides) -> dict:
    payload = {"slug": "url-proj", "title": "T", "description": "d"}
    payload.update(overrides)
    return payload


def test_create_project_rejects_non_http_links(client: TestClient, db_session: Session) -> None:
    token = _login(client, db_session)
    for field in ("live_url", "repo_url"):
        response = client.post(
            "/api/v1/admin/projects",
            json=_project_payload(**{field: "javascript:alert(1)"}),
            cookies={COOKIE_NAME: token},
        )
        assert response.status_code == 422


def test_create_project_accepts_http_links_and_blank(
    client: TestClient, db_session: Session
) -> None:
    token = _login(client, db_session)
    response = client.post(
        "/api/v1/admin/projects",
        json=_project_payload(live_url="https://example.com/app", repo_url=""),
        cookies={COOKIE_NAME: token},
    )
    assert response.status_code == 201
    assert response.json()["live_url"] == "https://example.com/app"
    assert response.json()["repo_url"] is None


def test_update_project_rejects_non_http_links(client: TestClient, db_session: Session) -> None:
    token = _login(client, db_session)
    project = Project(slug="p", title="P", description="d", tech_stack="[]")
    db_session.add(project)
    db_session.commit()

    response = client.put(
        f"/api/v1/admin/projects/{project.id}",
        json={"live_url": "data:text/html,<script>alert(1)</script>"},
        cookies={COOKIE_NAME: token},
    )
    assert response.status_code == 422


def test_project_image_url_must_be_local_path_or_http(
    client: TestClient, db_session: Session
) -> None:
    token = _login(client, db_session)
    bad = client.post(
        "/api/v1/admin/projects",
        json=_project_payload(image_url="javascript:alert(1)"),
        cookies={COOKIE_NAME: token},
    )
    assert bad.status_code == 422
    good = client.post(
        "/api/v1/admin/projects",
        json=_project_payload(image_url="/uploads/abc.png"),
        cookies={COOKIE_NAME: token},
    )
    assert good.status_code == 201


def test_stored_project_with_legacy_link_is_still_returned(
    client: TestClient, db_session: Session
) -> None:
    # Rows written before validation existed must not break the public listing
    db_session.add(
        Project(
            slug="legacy",
            title="L",
            description="d",
            tech_stack="[]",
            live_url="ftp://example.com",
            is_published=True,
        )
    )
    db_session.commit()
    response = client.get("/api/v1/projects")
    assert response.status_code == 200
    assert response.json()[0]["live_url"] == "ftp://example.com"
