import json
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from google.genai.errors import ClientError, ServerError
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings
from app.core.database import Base, get_db
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models import Resume, User
from app.schemas.ai import (
    AIJobFitResponse,
    AIQuantifyBulletRequest,
    AIQuantifyBulletResponse,
    AIResumeImprovementsResponse,
    AIRewriteRequest,
    AIRewriteResponse,
)
from app.services.agent_router_service import AgentRouterService
from app.services.gemini_service import GeminiAIService


@pytest.fixture(autouse=True)
def isolate_gemini_provider():
    """
    Ensures tests in test_gemini_service test Gemini integration in isolation,
    preventing unintended fallback to external Agent Router gateway.
    """
    with patch.object(AgentRouterService, "is_available", return_value=False):
        with patch.object(AgentRouterService, "get_configured_keys", return_value=[]):
            yield


@pytest.fixture
def ai_test_db():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    yield TestingSessionLocal
    app.dependency_overrides.pop(get_db, None)
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def ai_auth_client(ai_test_db):
    client = TestClient(app)
    with ai_test_db() as db:
        user = User(
            email="ai_tester@example.com",
            hashed_password=hash_password("Password123!"),
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        user_id = user.id

    token = create_access_token(str(user_id))
    client.headers.update({"Authorization": f"Bearer {token}"})
    return client, user_id


def test_ai_status_endpoint_when_unconfigured():
    client = TestClient(app)
    # Ensure empty key
    with patch.object(settings.gemini_api_key, "get_secret_value", return_value=""):
        response = client.get(f"{settings.api_v1_prefix}/ai/status")
        assert response.status_code == 200
        data = response.json()
        assert data["available"] is False
        assert "not configured" in data["message"].lower()


def test_ai_status_endpoint_when_configured():
    client = TestClient(app)
    with patch.object(settings.gemini_api_key, "get_secret_value", return_value="AIzaSyTestFakeKey123"):
        response = client.get(f"{settings.api_v1_prefix}/ai/status")
        assert response.status_code == 200
        data = response.json()
        assert data["available"] is True
        assert "active" in data["message"].lower()


def test_generate_resume_improvements_mocked(ai_auth_client):
    client, _ = ai_auth_client

    mock_ai_json = json.dumps({
        "summary_assessment": "Solid technical background with opportunities to heighten impact.",
        "suggestions": [
            {
                "category": "Measurable Impact",
                "current_weakness": "First experience bullet lists responsibilities without metrics.",
                "suggested_change": "Incorporate latency and team size metrics if verified.",
                "rationale": "ATS and hiring managers look for scale and delivery indicators.",
            }
        ]
    })

    with patch.object(settings.gemini_api_key, "get_secret_value", return_value="AIzaSyTestFakeKey123"):
        with patch.object(GeminiAIService, "_execute_prompt", return_value=mock_ai_json):
            response = client.post(
                f"{settings.api_v1_prefix}/ai/suggestions",
                json={
                    "resume_text": "Alex Johnson Software Engineer with Python and FastAPI experience.",
                    "job_description": "Senior Backend Engineer with distributed systems expertise.",
                },
            )
            assert response.status_code == 200, response.text
            data = response.json()
            assert "suggestions" in data
            assert len(data["suggestions"]) == 1
            assert data["suggestions"][0]["category"] == "Measurable Impact"
            assert "disclaimer" in data


def test_rewrite_section_with_missing_facts_guidance(ai_auth_client):
    client, _ = ai_auth_client

    mock_ai_json = json.dumps({
        "improved_versions": [
            "Architected scalable backend microservices using FastAPI and PostgreSQL, adhering to clean architecture standards."
        ],
        "missing_facts_needed": [
            "What was the scale (e.g. daily active users, requests per second)?",
            "Did latency or deployment time improve by any measurable amount?"
        ],
        "explanation": "Elevated action verbs while flagging metrics needed from the candidate."
    })

    with patch.object(settings.gemini_api_key, "get_secret_value", return_value="AIzaSyTestFakeKey123"):
        with patch.object(GeminiAIService, "_execute_prompt", return_value=mock_ai_json):
            response = client.post(
                f"{settings.api_v1_prefix}/ai/rewrite",
                json={
                    "section_type": "experience_bullet",
                    "original_text": "Worked on backend microservices using Python and FastAPI.",
                    "supporting_facts": "",
                    "tone": "impact",
                },
            )
            assert response.status_code == 200, response.text
            data = response.json()
            assert len(data["improved_versions"]) >= 1
            assert len(data["missing_facts_needed"]) >= 1
            assert "scale" in data["missing_facts_needed"][0].lower()


def test_quantify_bullet_without_supporting_facts(ai_auth_client):
    client, _ = ai_auth_client

    mock_ai_json = json.dumps({
        "quantified_bullet": None,
        "has_sufficient_facts": False,
        "questions_to_quantify": [
            "How many people were on your team or mentored by you?",
            "How much time or manual effort was saved by the pipeline?"
        ],
        "explanation": "No metrics fabricated because candidate did not provide verifiable numbers."
    })

    with patch.object(settings.gemini_api_key, "get_secret_value", return_value="AIzaSyTestFakeKey123"):
        with patch.object(GeminiAIService, "_execute_prompt", return_value=mock_ai_json):
            response = client.post(
                f"{settings.api_v1_prefix}/ai/quantify-bullet",
                json={
                    "bullet_text": "Created CI/CD pipeline and automated software testing.",
                    "supporting_facts": None,
                },
            )
            assert response.status_code == 200, response.text
            data = response.json()
            assert data["has_sufficient_facts"] is False
            assert data["quantified_bullet"] is None
            assert len(data["questions_to_quantify"]) >= 1


def test_quantify_bullet_with_supporting_facts(ai_auth_client):
    client, _ = ai_auth_client

    mock_ai_json = json.dumps({
        "quantified_bullet": "Automated CI/CD deployment pipelines using GitHub Actions, cutting release cycles from 4 hours to 20 minutes across 8 microservices.",
        "has_sufficient_facts": True,
        "questions_to_quantify": [],
        "explanation": "Successfully synthesized candidate-supplied duration reduction into active accomplishment."
    })

    with patch.object(settings.gemini_api_key, "get_secret_value", return_value="AIzaSyTestFakeKey123"):
        with patch.object(GeminiAIService, "_execute_prompt", return_value=mock_ai_json):
            response = client.post(
                f"{settings.api_v1_prefix}/ai/quantify-bullet",
                json={
                    "bullet_text": "Automated deployment pipelines.",
                    "supporting_facts": "Reduced release time from 4 hours to 20 minutes for 8 services.",
                },
            )
            assert response.status_code == 200, response.text
            data = response.json()
            assert data["has_sufficient_facts"] is True
            assert data["quantified_bullet"] is not None
            assert "4 hours to 20 minutes" in data["quantified_bullet"]


def test_job_fit_explanation_endpoint(ai_auth_client):
    client, _ = ai_auth_client

    mock_ai_json = json.dumps({
        "match_overview": "Strong alignment on core backend engineering requirements.",
        "strongest_qualifications": ["Python", "FastAPI", "PostgreSQL"],
        "transferable_skills": ["Linux system administration"],
        "missing_or_unclear_requirements": ["Kubernetes production clustering"],
        "recommendations": ["Highlight any container orchestration experience in technical projects."]
    })

    with patch.object(settings.gemini_api_key, "get_secret_value", return_value="AIzaSyTestFakeKey123"):
        with patch.object(GeminiAIService, "_execute_prompt", return_value=mock_ai_json):
            response = client.post(
                f"{settings.api_v1_prefix}/ai/job-fit",
                json={
                    "resume_text": "Experienced Python and FastAPI backend developer with PostgreSQL experience.",
                    "job_description": "Seeking Python engineer with Kubernetes and Docker knowledge.",
                },
            )
            assert response.status_code == 200, response.text
            data = response.json()
            assert "strongest_qualifications" in data
            assert "Python" in data["strongest_qualifications"]
            assert "missing_or_unclear_requirements" in data


def test_ai_unauthenticated_request_rejected():
    unauthed_client = TestClient(app)
    response = unauthed_client.post(
        f"{settings.api_v1_prefix}/ai/rewrite",
        json={"original_text": "Valid original bullet text"},
    )
    assert response.status_code == 401


def test_ai_unavailable_returns_503(ai_auth_client):
    client, _ = ai_auth_client
    with patch.object(settings.gemini_api_key, "get_secret_value", return_value=""):
        response = client.post(
            f"{settings.api_v1_prefix}/ai/rewrite",
            json={"original_text": "Valid original bullet text"},
        )
        assert response.status_code == 503
        assert "unavailable" in response.json()["detail"].lower()


def test_per_user_rate_limiting(ai_auth_client):
    client, user_id = ai_auth_client

    # Reset rate limit window for this user
    GeminiAIService._rate_limit_windows[user_id].clear()

    # Fill rate limit window up to limit
    limit = settings.gemini_rate_limit_per_minute
    for _ in range(limit):
        GeminiAIService.check_rate_limit(user_id)

    # Next attempt should raise 429
    with pytest.raises(Exception) as exc_info:
        GeminiAIService.check_rate_limit(user_id)
    assert exc_info.value.status_code == 429
    assert "rate limit" in exc_info.value.detail.lower()

    # Clear window
    GeminiAIService._rate_limit_windows[user_id].clear()


def test_request_size_validation(ai_auth_client):
    client, _ = ai_auth_client
    # Text exceeding 4,000 characters
    massive_text = "A" * 4001
    response = client.post(
        f"{settings.api_v1_prefix}/ai/rewrite",
        json={"original_text": massive_text},
    )
    assert response.status_code == 422


def test_ai_connection_endpoint_when_unconfigured(ai_auth_client):
    client, _ = ai_auth_client
    with patch.object(settings.gemini_api_key, "get_secret_value", return_value=""):
        response = client.get(f"{settings.api_v1_prefix}/ai/test-connection")
        assert response.status_code == 200
        data = response.json()
        assert data["configured"] is False
        assert data["connected"] is False
        assert "not configured" in data["message"].lower()


def test_ai_connection_endpoint_when_successful(ai_auth_client):
    client, _ = ai_auth_client
    mock_response = MagicMock()
    mock_response.text = "OK"

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    with patch.object(settings.gemini_api_key, "get_secret_value", return_value="AIzaSyTestValidKey123"):
        with patch.object(GeminiAIService, "_get_client", return_value=mock_client):
            response = client.get(f"{settings.api_v1_prefix}/ai/test-connection")
            assert response.status_code == 200
            data = response.json()
            assert data["configured"] is True
            assert data["connected"] is True
            assert data["latency_ms"] is not None
            assert "successfully connected" in data["message"].lower()


def test_ai_connection_endpoint_when_provider_auth_fails(ai_auth_client):
    client, _ = ai_auth_client
    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = ClientError(
        401, {"error": {"code": 401, "message": "API_KEY_INVALID"}}, None
    )

    with patch.object(settings.gemini_api_key, "get_secret_value", return_value="AIzaSyBadKey"):
        with patch.object(GeminiAIService, "_get_client", return_value=mock_client):
            response = client.get(f"{settings.api_v1_prefix}/ai/test-connection")
            assert response.status_code == 200
            data = response.json()
            assert data["configured"] is True
            assert data["connected"] is False
            assert "invalid or unauthorized" in data["message"].lower()


def test_ai_provider_error_401_returns_safe_503(ai_auth_client):
    client, _ = ai_auth_client
    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = ClientError(
        401, {"error": {"code": 401, "message": "API_KEY_INVALID"}}, None
    )

    with patch.object(settings.gemini_api_key, "get_secret_value", return_value="AIzaSyBadKey"):
        with patch.object(GeminiAIService, "_get_client", return_value=mock_client):
            response = client.post(
                f"{settings.api_v1_prefix}/ai/rewrite",
                json={"original_text": "Valid original text for rewrite"},
            )
            assert response.status_code == 503
            assert "authentication failed" in response.json()["detail"].lower()


def test_ai_provider_error_429_returns_safe_503(ai_auth_client):
    client, _ = ai_auth_client
    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = ClientError(
        429, {"error": {"code": 429, "message": "RESOURCE_EXHAUSTED"}}, None
    )

    with patch.object(settings.gemini_api_key, "get_secret_value", return_value="AIzaSyExhaustedKey"):
        with patch.object(GeminiAIService, "_get_client", return_value=mock_client):
            response = client.post(
                f"{settings.api_v1_prefix}/ai/rewrite",
                json={"original_text": "Valid original text for rewrite"},
            )
            assert response.status_code == 503
            assert "quota is currently exhausted" in response.json()["detail"].lower()


def test_ai_provider_error_503_returns_safe_503(ai_auth_client):
    client, _ = ai_auth_client
    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = ServerError(
        503, {"error": {"code": 503, "message": "High upstream demand"}}, None
    )

    with patch.object(settings.gemini_api_key, "get_secret_value", return_value="AIzaSyValidKey"):
        with patch.object(GeminiAIService, "_get_client", return_value=mock_client):
            response = client.post(
                f"{settings.api_v1_prefix}/ai/rewrite",
                json={"original_text": "Valid original text for rewrite"},
            )
            assert response.status_code == 503
            assert "high upstream demand" in response.json()["detail"].lower()


def test_ai_writing_tools_work_without_resume_id_or_resume_text(ai_auth_client):
    client, _ = ai_auth_client

    with patch.object(
        GeminiAIService,
        "_execute_prompt",
        side_effect=[
            json.dumps({
                "email_type": "application",
                "subject_lines": ["Application for Backend Engineer"],
                "email_body": "Hello team, I am excited to apply.",
                "etiquette_tips": ["Follow up after 5 business days."],
            }),
            json.dumps({
                "target_role": "ML Engineer",
                "headline_options": ["ML Engineer | Python & PyTorch"],
                "optimized_about": "Building production ML systems.",
                "key_keywords_to_include": ["PyTorch", "MLOps"],
                "section_advice": ["Highlight deployed models."],
            }),
            json.dumps({
                "target_role": "Backend Engineer",
                "options": [
                    {
                        "tone": "Professional",
                        "summary_text": "Backend Engineer with 4+ years of experience.",
                        "target_audience": "Recruiters",
                    }
                ],
            }),
            json.dumps({
                "subject_line": "Application for Backend Engineer",
                "salutation": "Dear Hiring Team,",
                "opening_paragraph": "I am writing to apply.",
                "body_paragraphs": ["Experienced in FastAPI."],
                "closing_paragraph": "Thank you for your time.",
                "sign_off": "Sincerely,",
                "full_markdown": "Dear Hiring Team,\n\nI am writing to apply.",
            }),
            json.dumps({
                "full_name": "Alex",
                "bios": [
                    {
                        "context": "Short",
                        "bio_text": "Alex is a Software Engineer.",
                        "character_count": 28,
                    }
                ],
            }),
        ],
    ):
        r1 = client.post(
            f"{settings.api_v1_prefix}/ai/job-email",
            json={"email_type": "application", "company_name": "Acme", "job_title": "Backend Engineer"},
        )
        assert r1.status_code == 200, r1.text

        r2 = client.post(
            f"{settings.api_v1_prefix}/ai/linkedin-optimize",
            json={"target_role": "ML Engineer"},
        )
        assert r2.status_code == 200, r2.text

        r3 = client.post(
            f"{settings.api_v1_prefix}/ai/summary-generator",
            json={"target_role": "Backend Engineer", "years_of_experience": "4+ years"},
        )
        assert r3.status_code == 200, r3.text

        r4 = client.post(
            f"{settings.api_v1_prefix}/ai/cover-letter",
            json={
                "company_name": "Acme",
                "job_title": "Backend Engineer",
                "job_description": "Looking for a Python and FastAPI backend engineer to build APIs.",
            },
        )
        assert r4.status_code == 200, r4.text

        r5 = client.post(
            f"{settings.api_v1_prefix}/ai/bio-generator",
            json={"full_name": "Alex", "current_role": "Engineer", "background_highlights": "Python"},
        )
        assert r5.status_code == 200, r5.text

