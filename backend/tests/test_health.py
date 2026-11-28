
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_home_endpoint():
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["status"] == "running"


def test_health_endpoint():
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_info_endpoint():
    response = client.get("/api/v1/info")

    assert response.status_code == 200
    assert response.json()["project"] == "ResumeZ AI"


def test_resume_validation_success():
    response = client.post(
        "/api/v1/validation-demo",
        json={
            "full_name": "Alex Sharma",
            "email": "alex@example.com",
            "target_role": "AI Engineer",
            "skills": ["Python", "FastAPI"],
        },
    )

    assert response.status_code == 200
    assert response.json()["skills_count"] == 2


def test_resume_validation_rejects_empty_skills():
    response = client.post(
        "/api/v1/validation-demo",
        json={
            "full_name": "Alex Sharma",
            "email": "alex@example.com",
            "target_role": "AI Engineer",
            "skills": [],
        },
    )

    assert response.status_code == 422


def test_unknown_route_returns_custom_404():
    response = client.get("/this-route-does-not-exist")

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "NOT_FOUND"


def test_database_check_endpoint():
    response = client.get("/db-check")

    assert response.status_code == 200
    assert response.json() == {
        "database_connected": True,
        "message": "Database query successful",
    }


def test_cors_preflight_allowed_origin():
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"
    assert "POST" in response.headers.get("access-control-allow-methods", "")
    assert "authorization" in response.headers.get("access-control-allow-headers", "").lower()


def test_cors_preflight_disallowed_origin():
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "https://unauthorized-domain.com",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )

    assert response.status_code == 400
    assert response.headers.get("access-control-allow-origin") is None


def test_unconfigured_database_returns_503_with_cors_headers(monkeypatch):
    import app.core.database as db_module

    monkeypatch.setattr(db_module, "SessionLocal", None)
    response = client.get(
        "/db-check",
        headers={"Origin": "https://resume-z.vercel.app"},
    )

    assert response.status_code == 503
    assert response.headers.get("access-control-allow-origin") == "https://resume-z.vercel.app"
    assert "DATABASE_URL" in response.json()["detail"]


def test_production_allowed_origins_excludes_default_localhost():
    from pydantic import SecretStr
    from app.core.config import Settings

    prod_settings = Settings(
        environment="production",
        database_url="postgresql://user:pass@host:5432/db",
        jwt_secret_key=SecretStr("a" * 32),
        cors_origins="https://resume-z.vercel.app",
    )
    assert "http://localhost:3000" not in prod_settings.allowed_origins
    assert "https://resume-z.vercel.app" in prod_settings.allowed_origins

