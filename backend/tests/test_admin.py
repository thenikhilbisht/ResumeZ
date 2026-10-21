import time
from datetime import datetime, timezone
import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings
from app.core.database import Base, get_db
from app.core.security import (
    admin_rate_limiter,
    create_access_token,
    create_admin_access_token,
    hash_password,
    token_revocation_store,
)
from app.main import app
from app.models import Resume, User

TEST_ADMIN_EMAIL = "admin@resumez.ai"
TEST_ADMIN_PASSWORD = "CorrectAdminPassword123!"


@pytest.fixture(autouse=True)
def reset_stores():
    """Reset rate limiter and token revocation stores between tests."""
    admin_rate_limiter.reset()
    # Reset in-memory revocation map
    with token_revocation_store._lock:
        token_revocation_store._revoked.clear()
    yield
    admin_rate_limiter.reset()
    with token_revocation_store._lock:
        token_revocation_store._revoked.clear()


@pytest.fixture
def admin_test_db():
    """Create an isolated in-memory database for admin test cases."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    Base.metadata.create_all(bind=engine)

    TestingSessionLocal = sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
    )

    def override_get_db():
        with TestingSessionLocal() as db:
            yield db

    previous_overrides = app.dependency_overrides.copy()
    app.dependency_overrides[get_db] = override_get_db

    try:
        yield TestingSessionLocal
    finally:
        app.dependency_overrides.clear()
        app.dependency_overrides.update(previous_overrides)
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture
def client(admin_test_db, monkeypatch):
    """Provide a TestClient with configured admin credentials and JWT secret."""
    test_hash = hash_password(TEST_ADMIN_PASSWORD)

    monkeypatch.setattr(
        settings,
        "jwt_secret_key",
        SecretStr("test-only-admin-jwt-secret-key-32chars-min!"),
    )
    monkeypatch.setattr(settings, "admin_email", TEST_ADMIN_EMAIL)
    monkeypatch.setattr(settings, "admin_password_hash", SecretStr(test_hash))
    monkeypatch.setattr(settings, "admin_password", SecretStr(""))

    with TestClient(app) as test_client:
        yield test_client


# ---------------------------------------------------------------------------
# 1. Correct admin credentials allow login
# ---------------------------------------------------------------------------
def test_correct_admin_credentials_allow_login(client):
    response = client.post(
        f"{settings.api_v1_prefix}/admin/auth/login",
        json={
            "email": TEST_ADMIN_EMAIL,
            "password": TEST_ADMIN_PASSWORD,
        },
    )

    assert response.status_code == 200, response.text
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["role"] == "admin"
    assert data["email"] == TEST_ADMIN_EMAIL.lower()


# ---------------------------------------------------------------------------
# 2. Invalid credentials are rejected
# ---------------------------------------------------------------------------
def test_invalid_credentials_rejected(client):
    # Wrong password
    response = client.post(
        f"{settings.api_v1_prefix}/admin/auth/login",
        json={
            "email": TEST_ADMIN_EMAIL,
            "password": "WrongPassword123!",
        },
    )
    assert response.status_code == 401
    assert "Invalid" in response.json()["detail"]

    # Wrong email
    response2 = client.post(
        f"{settings.api_v1_prefix}/admin/auth/login",
        json={
            "email": "intruder@domain.com",
            "password": TEST_ADMIN_PASSWORD,
        },
    )
    assert response2.status_code == 401


# ---------------------------------------------------------------------------
# 3. Unauthenticated users cannot access admin APIs
# ---------------------------------------------------------------------------
def test_unauthenticated_requests_cannot_access_admin_apis(client):
    endpoints = [
        f"{settings.api_v1_prefix}/admin/stats/overview",
        f"{settings.api_v1_prefix}/admin/users",
        f"{settings.api_v1_prefix}/admin/system/status",
        f"{settings.api_v1_prefix}/admin/auth/me",
    ]

    for endpoint in endpoints:
        # No header
        resp = client.get(endpoint)
        assert resp.status_code == 401, f"Expected 401 for {endpoint}, got {resp.status_code}"

        # Invalid token
        resp_invalid = client.get(
            endpoint,
            headers={"Authorization": "Bearer not-a-valid-jwt-token"},
        )
        assert resp_invalid.status_code == 401


# ---------------------------------------------------------------------------
# 4. Normal users and normal user tokens cannot access admin APIs (403 Forbidden)
# ---------------------------------------------------------------------------
def test_normal_user_tokens_return_403_forbidden_on_admin_apis(client, admin_test_db):
    # Create normal user in test DB
    with admin_test_db() as db:
        user = User(
            email="normaluser@resumez.ai",
            hashed_password=hash_password("UserPassword123!"),
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        normal_user_id = user.id

    # Normal user token has sub=str(user_id) without role=admin
    normal_user_token = create_access_token(str(normal_user_id))
    headers = {"Authorization": f"Bearer {normal_user_token}"}

    endpoints = [
        f"{settings.api_v1_prefix}/admin/stats/overview",
        f"{settings.api_v1_prefix}/admin/users",
        f"{settings.api_v1_prefix}/admin/system/status",
        f"{settings.api_v1_prefix}/admin/auth/me",
    ]

    for endpoint in endpoints:
        resp = client.get(endpoint, headers=headers)
        assert resp.status_code == 403, f"Expected 403 Forbidden for {endpoint}, got {resp.status_code}"
        assert "privileges required" in resp.json()["detail"].lower()


# ---------------------------------------------------------------------------
# 5. Missing admin configuration fails securely
# ---------------------------------------------------------------------------
def test_missing_admin_configuration_fails_securely(client, monkeypatch):
    # Unset admin email
    monkeypatch.setattr(settings, "admin_email", "")

    resp = client.post(
        f"{settings.api_v1_prefix}/admin/auth/login",
        json={
            "email": TEST_ADMIN_EMAIL,
            "password": TEST_ADMIN_PASSWORD,
        },
    )
    # Fails securely with 503 Service Unavailable
    assert resp.status_code == 503
    assert "unconfigured" in resp.json()["detail"].lower()

    # Also test with unset password hash
    monkeypatch.setattr(settings, "admin_email", TEST_ADMIN_EMAIL)
    monkeypatch.setattr(settings, "admin_password_hash", SecretStr(""))
    monkeypatch.setattr(settings, "admin_password", SecretStr(""))

    resp2 = client.post(
        f"{settings.api_v1_prefix}/admin/auth/login",
        json={
            "email": TEST_ADMIN_EMAIL,
            "password": TEST_ADMIN_PASSWORD,
        },
    )
    assert resp2.status_code == 503


# ---------------------------------------------------------------------------
# 6. Admin logout and token/session expiration work correctly
# ---------------------------------------------------------------------------
def test_admin_logout_revokes_token(client):
    # 1. Login to get token
    login_resp = client.post(
        f"{settings.api_v1_prefix}/admin/auth/login",
        json={
            "email": TEST_ADMIN_EMAIL,
            "password": TEST_ADMIN_PASSWORD,
        },
    )
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Access protected endpoint before logout
    check_resp = client.get(f"{settings.api_v1_prefix}/admin/auth/me", headers=headers)
    assert check_resp.status_code == 200

    # 3. Call logout
    logout_resp = client.post(f"{settings.api_v1_prefix}/admin/auth/logout", headers=headers)
    assert logout_resp.status_code == 200

    # 4. Same token should now be rejected (401 Unauthorized)
    post_logout_resp = client.get(f"{settings.api_v1_prefix}/admin/auth/me", headers=headers)
    assert post_logout_resp.status_code == 401


def test_expired_admin_token_is_rejected(client):
    # Create token with -1 minute expiration
    expired_token = create_admin_access_token(TEST_ADMIN_EMAIL, expires_minutes=-1)
    resp = client.get(
        f"{settings.api_v1_prefix}/admin/stats/overview",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert resp.status_code == 401


# ---------------------------------------------------------------------------
# 7. Rate limiting protects against brute force attacks
# ---------------------------------------------------------------------------
def test_admin_login_rate_limiting(client, monkeypatch):
    monkeypatch.setattr(settings, "admin_rate_limit_max_attempts", 3)

    # 3 failed attempts
    for _ in range(3):
        resp = client.post(
            f"{settings.api_v1_prefix}/admin/auth/login",
            json={"email": TEST_ADMIN_EMAIL, "password": "BadPassword!"},
        )
        assert resp.status_code == 401

    # 4th attempt should be blocked by rate limiter with HTTP 429
    blocked_resp = client.post(
        f"{settings.api_v1_prefix}/admin/auth/login",
        json={"email": TEST_ADMIN_EMAIL, "password": TEST_ADMIN_PASSWORD},
    )
    assert blocked_resp.status_code == 429
    assert "Retry-After" in blocked_resp.headers
    assert "Too many failed login attempts" in blocked_resp.json()["detail"]


# ---------------------------------------------------------------------------
# 8. Admin APIs return real database data and never leak sensitive data
# ---------------------------------------------------------------------------
def test_admin_users_and_overview_returns_real_data_without_leaks(client, admin_test_db):
    # Populate test DB with 2 users and 1 resume
    with admin_test_db() as db:
        u1 = User(
            email="alice@company.com",
            hashed_password=hash_password("SuperSecretHash1!"),
            is_active=True,
        )
        u2 = User(
            email="bob@startup.io",
            hashed_password=hash_password("SuperSecretHash2!"),
            is_active=False,
        )
        db.add_all([u1, u2])
        db.commit()
        db.refresh(u1)
        db.refresh(u2)

        res = Resume(
            user_id=u1.id,
            title="Alice Resume",
            target_job="Frontend Engineer",
            resume_data={"name": "Alice"},
        )
        db.add(res)
        db.commit()

    # Login as admin
    login_resp = client.post(
        f"{settings.api_v1_prefix}/admin/auth/login",
        json={"email": TEST_ADMIN_EMAIL, "password": TEST_ADMIN_PASSWORD},
    )
    admin_token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {admin_token}"}

    # 1. Overview stats
    overview_resp = client.get(f"{settings.api_v1_prefix}/admin/stats/overview", headers=headers)
    assert overview_resp.status_code == 200
    stats = overview_resp.json()
    assert stats["total_users"] == 2
    assert stats["total_resumes"] == 1
    assert stats["database_connected"] is True
    assert stats["backend_health"]["status"] == "healthy"

    # 2. Users list
    users_resp = client.get(f"{settings.api_v1_prefix}/admin/users", headers=headers)
    assert users_resp.status_code == 200
    user_data = users_resp.json()
    assert user_data["total"] == 2
    assert len(user_data["items"]) == 2

    # Verify no passwords or hashes leak
    response_text = users_resp.text
    assert "hashed_password" not in response_text
    assert "SuperSecretHash" not in response_text

    # 3. User search
    search_resp = client.get(
        f"{settings.api_v1_prefix}/admin/users?search=alice",
        headers=headers,
    )
    assert search_resp.status_code == 200
    search_data = search_resp.json()
    assert search_data["total"] == 1
    assert search_data["items"][0]["email"] == "alice@company.com"
    assert search_data["items"][0]["resumes_count"] == 1

    # 4. System status
    sys_resp = client.get(f"{settings.api_v1_prefix}/admin/system/status", headers=headers)
    assert sys_resp.status_code == 200
    sys_data = sys_resp.json()
    assert sys_data["database_connected"] is True
    assert "uptime_seconds" in sys_data


# ---------------------------------------------------------------------------
# 9. Existing normal user login and APIs remain fully functional
# ---------------------------------------------------------------------------
def test_normal_user_auth_and_resume_crud_remains_functional(client, admin_test_db):
    # 1. Register normal user
    reg_resp = client.post(
        f"{settings.api_v1_prefix}/auth/register",
        json={"email": "clientuser@resumez.ai", "password": "UserPass123!"},
    )
    assert reg_resp.status_code == 201

    # 2. Normal user login
    login_resp = client.post(
        f"{settings.api_v1_prefix}/auth/login",
        json={"email": "clientuser@resumez.ai", "password": "UserPass123!"},
    )
    assert login_resp.status_code == 200
    normal_token = login_resp.json()["access_token"]
    user_headers = {"Authorization": f"Bearer {normal_token}"}

    # 3. Normal user can access resume endpoint
    resumes_resp = client.get(f"{settings.api_v1_prefix}/resumes", headers=user_headers)
    assert resumes_resp.status_code == 200
    assert isinstance(resumes_resp.json(), list)

    # 4. Normal user gets 403 on admin endpoint
    forbidden_resp = client.get(f"{settings.api_v1_prefix}/admin/users", headers=user_headers)
    assert forbidden_resp.status_code == 403
