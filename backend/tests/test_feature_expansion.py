import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from pydantic import SecretStr
from unittest.mock import patch

from app.core.config import settings
from app.core.database import Base, get_db
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models import Resume, User
from app.services.utilities_service import utilities_service
from app.schemas.utilities import (
    PercentageCalcRequest,
    SalaryConvertRequest,
    SafeUrlRequest,
)


@pytest.fixture
def test_db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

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
def auth_client(test_db, monkeypatch):
    monkeypatch.setattr(
        settings,
        "jwt_secret_key",
        SecretStr("test-only-secret-key-for-resumez"),
    )

    with test_db() as db:
        user = User(
            email="developer@resumez.ai",
            hashed_password=hash_password("Password123!"),
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        user_id = user.id

    token = create_access_token(str(user_id))
    client = TestClient(app)
    client.headers.update({"Authorization": f"Bearer {token}"})
    return client


@pytest.fixture
def other_user_client(test_db, monkeypatch):
    monkeypatch.setattr(
        settings,
        "jwt_secret_key",
        SecretStr("test-only-secret-key-for-resumez"),
    )

    with test_db() as db:
        user = User(
            email="stranger@resumez.ai",
            hashed_password=hash_password("Password123!"),
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        user_id = user.id

    token = create_access_token(str(user_id))
    client = TestClient(app)
    client.headers.update({"Authorization": f"Bearer {token}"})
    return client


# =========================================================================
# 1. Public Resume Publishing & Privacy Controls
# =========================================================================

def test_resume_publishing_flow(auth_client, other_user_client):
    # 1. Create a resume
    create_res = auth_client.post(
        "/api/v1/resumes",
        json={
            "title": "Senior Systems Engineer",
            "target_job": "Staff SRE",
            "resume_data": {"personal": {"fullName": "Alex Developer"}},
        },
    )
    assert create_res.status_code == 201
    resume_id = create_res.json()["id"]

    # Verify not public by default
    assert create_res.json()["is_public"] is False
    assert create_res.json()["public_slug"] is None

    # 2. Publish with custom slug
    pub_res = auth_client.put(
        f"/api/v1/resumes/{resume_id}/publish",
        json={"is_public": True, "custom_slug": "alex-dev-systems"},
    )
    assert pub_res.status_code == 200
    assert pub_res.json()["is_public"] is True
    assert pub_res.json()["public_slug"] == "alex-dev-systems"

    # 3. Unauthenticated public view
    unauth_client = TestClient(app)
    public_res = unauth_client.get("/api/v1/public/resumes/alex-dev-systems")
    assert public_res.status_code == 200
    data = public_res.json()
    assert data["title"] == "Senior Systems Engineer"
    assert data["view_count"] == 1

    # Second view increments counter
    public_res2 = unauth_client.get("/api/v1/public/resumes/alex-dev-systems")
    assert public_res2.status_code == 200
    assert public_res2.json()["view_count"] == 2

    # 4. Another user cannot publish someone else's resume
    forbidden_pub = other_user_client.put(
        f"/api/v1/resumes/{resume_id}/publish",
        json={"is_public": False},
    )
    assert forbidden_pub.status_code == 404

    # 5. Revoke/unpublish resume
    unpub_res = auth_client.put(
        f"/api/v1/resumes/{resume_id}/publish",
        json={"is_public": False},
    )
    assert unpub_res.status_code == 200
    assert unpub_res.json()["is_public"] is False

    # Now public URL returns 404
    blocked_view = unauth_client.get("/api/v1/public/resumes/alex-dev-systems")
    assert blocked_view.status_code == 404


# =========================================================================
# 2. Percentage & Metrics Calculator
# =========================================================================

def test_percentage_calculator():
    # Percentage change
    res1 = utilities_service.calculate_percentages(
        PercentageCalcRequest(calc_type="percentage_change", val1=100, val2=145)
    )
    assert res1.result_value == 45.0
    assert "+45.00%" in res1.formatted_result

    # Percentage reduction
    res2 = utilities_service.calculate_percentages(
        PercentageCalcRequest(calc_type="percentage_change", val1=200, val2=150)
    )
    assert res2.result_value == -25.0
    assert "-25.00%" in res2.formatted_result

    # Impact metric (e.g. latency reduced from 500ms to 125ms)
    res3 = utilities_service.calculate_percentages(
        PercentageCalcRequest(calc_type="impact_metric", val1=500, val2=125)
    )
    assert res3.result_value == 75.0
    assert "75.00%" in res3.formatted_result

    # GPA to percentage
    res4 = utilities_service.calculate_percentages(
        PercentageCalcRequest(calc_type="gpa_to_percentage", val1=3.8, total_scale=4.0)
    )
    assert res4.result_value == 95.0


def test_percentage_calculator_api(auth_client):
    res = auth_client.post(
        "/api/v1/utilities/percentage-calc",
        json={"calc_type": "percentage_of", "val1": 42, "val2": 84},
    )
    assert res.status_code == 200
    assert res.json()["result_value"] == 50.0
    assert "50.00%" in res.json()["formatted_result"]


# =========================================================================
# 3. Salary Conversion Calculator
# =========================================================================

def test_salary_converter():
    # $120,000 annual
    res = utilities_service.convert_salary(
        SalaryConvertRequest(
            amount=120000,
            period="annual",
            hours_per_week=40,
            weeks_per_year=52,
            overtime_hours_per_week=5,
        )
    )
    assert res.currency == "USD"
    assert res.breakdown.annual == 120000.0
    assert res.breakdown.monthly == 10000.0
    assert round(res.breakdown.hourly, 2) == 57.69
    assert res.breakdown.overtime_hourly > res.breakdown.hourly
    assert res.breakdown.total_annual_with_overtime > 120000.0


def test_salary_converter_api(auth_client):
    res = auth_client.post(
        "/api/v1/utilities/salary-convert",
        json={"amount": 45, "period": "hourly", "hours_per_week": 40, "currency": "EUR"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["currency"] == "EUR"
    assert data["breakdown"]["hourly"] == 45.0
    assert data["breakdown"]["annual"] == 45 * 40 * 52


# =========================================================================
# 4. Email Extractor
# =========================================================================

def test_email_extractor():
    sample_text = """
    Contact the engineering team at dev-lead@company.org or reach hiring@company.org.
    For questions, email alex.smith+test@sub.domain.co.uk. Duplicate: dev-lead@company.org.
    Invalid: not-an-email, test@, @domain.com.
    """
    res = utilities_service.extract_emails(sample_text)
    assert res.total_found == 4
    assert res.unique_count == 3
    assert "dev-lead@company.org" in res.emails
    assert "hiring@company.org" in res.emails
    assert "alex.smith+test@sub.domain.co.uk" in res.emails
    assert res.domains["company.org"] == 2


def test_email_extractor_api(auth_client):
    res = auth_client.post(
        "/api/v1/utilities/extract-emails",
        json={"text": "Write to recruiter@google.com and manager@google.com or support@amazon.com"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["unique_count"] == 3
    assert data["domains"]["google.com"] == 2
    assert data["domains"]["amazon.com"] == 1


# =========================================================================
# 5. SSRF Safe URL Inspector Protections
# =========================================================================

def test_safe_url_ssrf_rejections():
    # Loopback IP
    assert utilities_service._is_safe_ip("127.0.0.1") is False
    assert utilities_service._is_safe_ip("::1") is False
    # Private RFC 1918
    assert utilities_service._is_safe_ip("10.0.0.1") is False
    assert utilities_service._is_safe_ip("192.168.1.100") is False
    assert utilities_service._is_safe_ip("172.16.0.5") is False
    # Cloud metadata link-local
    assert utilities_service._is_safe_ip("169.254.169.254") is False
    # Public IP
    assert utilities_service._is_safe_ip("8.8.8.8") is True
    assert utilities_service._is_safe_ip("142.250.190.46") is True


def test_safe_url_api_blocks_internal(auth_client):
    # Attempt to query localhost or metadata
    res = auth_client.post(
        "/api/v1/utilities/safe-url",
        json={"url": "http://127.0.0.1:8000/internal-secret"},
    )
    assert res.status_code in (400, 403)

    res_file = auth_client.post(
        "/api/v1/utilities/safe-url",
        json={"url": "file:///etc/passwd"},
    )
    assert res_file.status_code == 400


# =========================================================================
# 6. AI Writing Endpoints Validation
# =========================================================================

def test_ai_grammar_check_api(auth_client):
    mock_response = {
        "original_text": "He have managed three projects.",
        "corrected_text": "He has managed three projects.",
        "issues_count": 1,
        "issues": [
            {
                "original_segment": "He have",
                "issue_type": "grammar",
                "suggestion": "He has",
                "explanation": "Subject-verb agreement.",
            }
        ],
        "overall_quality_assessment": "Single agreement error identified and resolved.",
    }
    with patch(
        "app.services.gemini_service.GeminiAIService.check_grammar",
        return_value=mock_response,
    ):
        res = auth_client.post(
            "/api/v1/ai/grammar-check",
            json={"text": "He have managed three projects.", "context_type": "resume"},
        )
        assert res.status_code == 200
        assert res.json()["corrected_text"] == "He has managed three projects."
        assert res.json()["issues_count"] == 1


def test_ai_improve_bullet_api(auth_client):
    mock_bullet_res = {
        "original_bullet": "Responsible for managing web servers.",
        "strengths_assessment": "Clear domain responsibility.",
        "weaknesses_assessment": "Passive phrasing and lacks quantifiable outcomes.",
        "improved_versions": [
            {
                "style": "High-Impact",
                "text": "Architected high-availability cloud cluster managing web servers.",
                "action_verb_used": "Architected",
                "impact_rationale": "Positions candidate as owner.",
            }
        ],
    }
    with patch(
        "app.services.gemini_service.GeminiAIService.improve_bullet",
        return_value=mock_bullet_res,
    ):
        res = auth_client.post(
            "/api/v1/ai/improve-bullet",
            json={
                "bullet_text": "Responsible for managing web servers.",
                "target_role": "DevOps Engineer",
            },
        )
        assert res.status_code == 200
        assert len(res.json()["improved_versions"]) == 1
        assert res.json()["improved_versions"][0]["action_verb_used"] == "Architected"
