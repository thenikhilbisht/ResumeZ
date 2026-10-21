import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import Settings, settings
from app.core.database import Base, get_db
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.main import app
from app.models import User


@pytest.fixture
def auth_test_db():
    """Create an isolated in-memory database for authentication tests."""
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
def auth_client(auth_test_db, monkeypatch):
    """Provide a test client configured with a safe test-only JWT secret."""
    monkeypatch.setattr(
        settings,
        "jwt_secret_key",
        SecretStr("test-only-jwt-secret-key-for-auth-tests-32chars"),
    )

    with TestClient(app) as test_client:
        yield test_client


def test_successful_registration(auth_client, auth_test_db):
    response = auth_client.post(
        f"{settings.api_v1_prefix}/auth/register",
        json={
            "email": "developer@resumez.ai",
            "password": "SecurePassword123!",
        },
    )

    assert response.status_code == 201, response.text
    data = response.json()
    assert data["id"] > 0
    assert data["email"] == "developer@resumez.ai"
    assert data["is_active"] is True
    assert "password" not in data
    assert "hashed_password" not in data

    with auth_test_db() as db:
        user = db.get(User, data["id"])
        assert user is not None
        assert user.hashed_password != "SecurePassword123!"
        assert verify_password("SecurePassword123!", user.hashed_password)


def test_duplicate_email_registration_returns_409(auth_client):
    payload = {
        "email": "duplicate@resumez.ai",
        "password": "SecurePassword123!",
    }

    first = auth_client.post(
        f"{settings.api_v1_prefix}/auth/register",
        json=payload,
    )
    assert first.status_code == 201, first.text

    # Second registration with uppercase variations should be normalized and rejected
    second = auth_client.post(
        f"{settings.api_v1_prefix}/auth/register",
        json={
            "email": "DUPLICATE@resumez.ai",
            "password": "AnotherPassword456!",
        },
    )
    assert second.status_code == 409, second.text
    assert "already exists" in second.json()["detail"].lower()


def test_registration_validation_rules(auth_client):
    # Password too short (< 8 chars)
    short_pw = auth_client.post(
        f"{settings.api_v1_prefix}/auth/register",
        json={
            "email": "short@resumez.ai",
            "password": "short",
        },
    )
    assert short_pw.status_code == 422

    # Invalid email format
    bad_email = auth_client.post(
        f"{settings.api_v1_prefix}/auth/register",
        json={
            "email": "not-an-email",
            "password": "SecurePassword123!",
        },
    )
    assert bad_email.status_code == 422


def test_successful_login(auth_client):
    reg = auth_client.post(
        f"{settings.api_v1_prefix}/auth/register",
        json={
            "email": "login_user@resumez.ai",
            "password": "ValidPassword123!",
        },
    )
    assert reg.status_code == 201

    login = auth_client.post(
        f"{settings.api_v1_prefix}/auth/login",
        json={
            "email": "login_user@resumez.ai",
            "password": "ValidPassword123!",
        },
    )
    assert login.status_code == 200, login.text
    data = login.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert len(data["access_token"]) > 20


def test_login_invalid_credentials_return_401(auth_client):
    # Nonexistent user
    unknown = auth_client.post(
        f"{settings.api_v1_prefix}/auth/login",
        json={
            "email": "unknown@resumez.ai",
            "password": "AnyPassword123!",
        },
    )
    assert unknown.status_code == 401
    assert "Invalid email or password" in unknown.json()["detail"]

    # Wrong password for existing user
    auth_client.post(
        f"{settings.api_v1_prefix}/auth/register",
        json={
            "email": "correct@resumez.ai",
            "password": "CorrectPassword123!",
        },
    )
    wrong_pw = auth_client.post(
        f"{settings.api_v1_prefix}/auth/login",
        json={
            "email": "correct@resumez.ai",
            "password": "WrongPassword123!",
        },
    )
    assert wrong_pw.status_code == 401
    assert "Invalid email or password" in wrong_pw.json()["detail"]


def test_login_inactive_user_returns_401(auth_client, auth_test_db):
    with auth_test_db() as db:
        user = User(
            email="inactive_login@resumez.ai",
            hashed_password=hash_password("Password123!"),
            is_active=False,
        )
        db.add(user)
        db.commit()

    response = auth_client.post(
        f"{settings.api_v1_prefix}/auth/login",
        json={
            "email": "inactive_login@resumez.ai",
            "password": "Password123!",
        },
    )
    assert response.status_code == 401


def test_oauth2_token_endpoint(auth_client):
    auth_client.post(
        f"{settings.api_v1_prefix}/auth/register",
        json={
            "email": "swagger_user@resumez.ai",
            "password": "SwaggerPassword123!",
        },
    )

    response = auth_client.post(
        f"{settings.api_v1_prefix}/auth/token",
        data={
            "username": "swagger_user@resumez.ai",
            "password": "SwaggerPassword123!",
        },
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_auth_me_returns_current_user_profile(auth_client):
    reg = auth_client.post(
        f"{settings.api_v1_prefix}/auth/register",
        json={
            "email": "profile_user@resumez.ai",
            "password": "ProfilePassword123!",
        },
    )
    assert reg.status_code == 201
    user_id = reg.json()["id"]

    login = auth_client.post(
        f"{settings.api_v1_prefix}/auth/login",
        json={
            "email": "profile_user@resumez.ai",
            "password": "ProfilePassword123!",
        },
    )
    token = login.json()["access_token"]

    response = auth_client.get(
        f"{settings.api_v1_prefix}/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200, response.text
    profile = response.json()
    assert profile["id"] == user_id
    assert profile["email"] == "profile_user@resumez.ai"
    assert profile["is_active"] is True
    assert "password" not in profile
    assert "hashed_password" not in profile


def test_auth_me_rejects_missing_or_invalid_tokens(auth_client):
    no_token = auth_client.get(f"{settings.api_v1_prefix}/auth/me")
    assert no_token.status_code == 401

    bad_token = auth_client.get(
        f"{settings.api_v1_prefix}/auth/me",
        headers={"Authorization": "Bearer invalid.token.value"},
    )
    assert bad_token.status_code == 401


def test_auth_me_rejects_inactive_user(auth_client, auth_test_db):
    with auth_test_db() as db:
        user = User(
            email="inactive_me@resumez.ai",
            hashed_password=hash_password("Password123!"),
            is_active=False,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        user_id = user.id

    token = create_access_token(str(user_id))

    response = auth_client.get(
        f"{settings.api_v1_prefix}/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 401


def test_secret_misconfiguration_safety(monkeypatch):
    # Ensure missing secret raises RuntimeError without exposing secret strings
    monkeypatch.setattr(settings, "jwt_secret_key", SecretStr(""))

    with pytest.raises(RuntimeError) as exc_info:
        create_access_token("1")
    assert "JWT_SECRET_KEY is not configured" in str(exc_info.value)

    with pytest.raises(RuntimeError) as exc_info:
        decode_access_token("sample.jwt.token")
    assert "JWT_SECRET_KEY is not configured" in str(exc_info.value)

    # Ensure production environment fails when JWT secret is missing
    with pytest.raises(ValueError) as exc_info:
        Settings(
            environment="production",
            database_url="postgresql://user:pass@host/db",
            jwt_secret_key=SecretStr(""),
        )
    assert "JWT_SECRET_KEY must be configured in production" in str(exc_info.value)

    # Ensure production environment fails when JWT secret is too short
    with pytest.raises(ValueError) as exc_info:
        Settings(
            environment="production",
            database_url="postgresql://user:pass@host/db",
            jwt_secret_key=SecretStr("short-secret"),
        )
    assert "at least 32 characters" in str(exc_info.value)
