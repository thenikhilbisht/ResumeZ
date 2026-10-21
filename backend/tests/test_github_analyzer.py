import time
from unittest.mock import AsyncMock, MagicMock, patch
import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.security import create_access_token
from app.main import app
from app.models import User
from app.services.github_service import (
    GitHubAPIError,
    GitHubRateLimitExceededError,
    GitHubService,
    GitHubUserNotFoundError,
    github_service,
)

client = TestClient(app)


MOCK_USER_PROFILE = {
    "login": "testdev",
    "id": 12345,
    "name": "Test Developer",
    "avatar_url": "https://avatars.githubusercontent.com/u/12345?v=4",
    "html_url": "https://github.com/testdev",
    "bio": "Full stack software engineer passionate about open source and distributed systems.",
    "company": "@TestCorp",
    "location": "San Francisco, CA",
    "blog": "https://testdev.io",
    "public_repos": 4,
    "followers": 42,
    "following": 15,
    "created_at": "2021-04-10T12:00:00Z",
    "updated_at": "2026-10-15T08:30:00Z",
}

MOCK_REPOSITORIES = [
    {
        "id": 101,
        "name": "cloud-api-gateway",
        "full_name": "testdev/cloud-api-gateway",
        "html_url": "https://github.com/testdev/cloud-api-gateway",
        "description": "High-throughput async API gateway with rate limiting and JWT auth.",
        "language": "Python",
        "topics": ["fastapi", "redis", "docker", "testing", "microservices"],
        "stargazers_count": 28,
        "forks_count": 6,
        "fork": False,
        "license": {"name": "MIT License", "spdx_id": "MIT"},
        "pushed_at": "2026-10-18T10:00:00Z",
        "updated_at": "2026-10-18T10:00:00Z",
    },
    {
        "id": 102,
        "name": "realtime-dashboard",
        "full_name": "testdev/realtime-dashboard",
        "html_url": "https://github.com/testdev/realtime-dashboard",
        "description": "Modern WebSocket monitoring dashboard built with React and TypeScript.",
        "language": "TypeScript",
        "topics": ["react", "typescript", "vite", "ci-cd"],
        "stargazers_count": 14,
        "forks_count": 2,
        "fork": False,
        "license": {"name": "Apache License 2.0", "spdx_id": "Apache-2.0"},
        "pushed_at": "2026-10-12T14:20:00Z",
        "updated_at": "2026-10-12T14:20:00Z",
    },
    {
        "id": 103,
        "name": "data-pipeline-tools",
        "full_name": "testdev/data-pipeline-tools",
        "html_url": "https://github.com/testdev/data-pipeline-tools",
        "description": "Stream processing pipelines and ETL utilities using Go.",
        "language": "Go",
        "topics": ["golang", "kafka", "etl"],
        "stargazers_count": 5,
        "forks_count": 1,
        "fork": False,
        "license": None,
        "pushed_at": "2026-09-25T11:00:00Z",
        "updated_at": "2026-09-25T11:00:00Z",
    },
    {
        "id": 104,
        "name": "quick-scratchpad",
        "full_name": "testdev/quick-scratchpad",
        "html_url": "https://github.com/testdev/quick-scratchpad",
        "description": None,
        "language": "Python",
        "topics": [],
        "stargazers_count": 0,
        "forks_count": 0,
        "fork": False,
        "license": None,
        "pushed_at": "2026-08-01T09:00:00Z",
        "updated_at": "2026-08-01T09:00:00Z",
    },
]

MOCK_EVENTS = [
    {
        "id": "9901",
        "type": "PushEvent",
        "created_at": "2026-10-18T10:05:00Z",
        "repo": {"name": "testdev/cloud-api-gateway"},
    },
    {
        "id": "9902",
        "type": "PullRequestEvent",
        "created_at": "2026-10-15T15:20:00Z",
        "repo": {"name": "testdev/realtime-dashboard"},
    },
]

MOCK_README_CONTENT = """# Cloud API Gateway

A high-performance asynchronous API gateway built with Python and FastAPI.

## Installation & Setup

```bash
git clone https://github.com/testdev/cloud-api-gateway
cd cloud-api-gateway
pip install -r requirements.txt
docker-compose up -d
```

## Running Tests

```bash
pytest tests/
```
"""


def test_extract_username_valid_formats():
    svc = GitHubService()
    assert svc.extract_username("torvalds") == "torvalds"
    assert svc.extract_username("@torvalds") == "torvalds"
    assert svc.extract_username("https://github.com/torvalds") == "torvalds"
    assert svc.extract_username("https://github.com/torvalds/") == "torvalds"
    assert svc.extract_username("http://www.github.com/torvalds?tab=repositories") == "torvalds"
    assert svc.extract_username("github.com/torvalds#readme") == "torvalds"
    assert svc.extract_username("  alex-developer-123  ") == "alex-developer-123"


def test_extract_username_invalid_formats():
    svc = GitHubService()
    with pytest.raises(ValueError):
        svc.extract_username("")

    with pytest.raises(ValueError):
        svc.extract_username("-invalid-start")

    with pytest.raises(ValueError):
        svc.extract_username("invalid-end-")

    with pytest.raises(ValueError):
        svc.extract_username("invalid--consecutive")

    with pytest.raises(ValueError):
        svc.extract_username("invalid/name/path")


@pytest.mark.anyio
async def test_analyze_profile_successful_mocked():
    svc = GitHubService()
    svc._cache.clear()

    def mock_get(url, headers=None, **kwargs):
        req = httpx.Request("GET", url)
        if "/users/testdev/repos" in url:
            return httpx.Response(200, json=MOCK_REPOSITORIES, request=req)
        elif "/users/testdev/events/public" in url:
            return httpx.Response(200, json=MOCK_EVENTS, request=req)
        elif "/repos/testdev/cloud-api-gateway/readme" in url:
            return httpx.Response(200, text=MOCK_README_CONTENT, request=req)
        elif "/readme" in url:
            return httpx.Response(404, text="Not Found", request=req)
        elif "/users/testdev" in url:
            return httpx.Response(200, json=MOCK_USER_PROFILE, headers={"x-ratelimit-remaining": "58"}, request=req)
        return httpx.Response(404, text="Not Found", request=req)

    with patch("httpx.AsyncClient.get", side_effect=mock_get):
        result = await svc.analyze_profile("https://github.com/testdev", target_role="Backend Engineer")

        # Verify profile
        assert result.profile.username == "testdev"
        assert result.profile.name == "Test Developer"
        assert result.profile.public_repos == 4
        assert result.profile.followers == 42

        # Verify repositories & languages
        assert len(result.repositories) == 4
        assert len(result.language_distribution) >= 2
        lang_names = [l.language for l in result.language_distribution]
        assert "Python" in lang_names
        assert "TypeScript" in lang_names

        # Verify activity metrics
        assert result.activity.recent_public_events_count == 2
        assert result.activity.has_recent_activity is True
        assert "PushEvent" in result.activity.active_event_types

        # Verify heuristic score & rubric
        assert 0 <= result.heuristic_score.total_score <= 100
        assert result.heuristic_score.documentation_score > 0
        assert "documentation" in result.heuristic_score.rubric_explanation
        assert "engineering_rigour" in result.heuristic_score.rubric_explanation

        # Verify gaps and recommendations
        assert "quick-scratchpad" in result.portfolio_gaps.missing_descriptions
        assert len(result.recommendations) > 0
        assert result.disclaimer != ""


@pytest.mark.anyio
async def test_analyze_profile_user_not_found():
    svc = GitHubService()
    svc._cache.clear()

    def mock_get(url, headers=None, **kwargs):
        req = httpx.Request("GET", url)
        return httpx.Response(404, json={"message": "Not Found"}, request=req)

    with patch("httpx.AsyncClient.get", side_effect=mock_get):
        with pytest.raises(GitHubUserNotFoundError) as exc_info:
            await svc.analyze_profile("nonexistent_user_99999")
        assert "nonexistent_user_99999" in str(exc_info.value)


@pytest.mark.anyio
async def test_analyze_profile_rate_limit_exceeded():
    svc = GitHubService()
    svc._cache.clear()

    def mock_get(url, headers=None, **kwargs):
        req = httpx.Request("GET", url)
        return httpx.Response(
            403,
            json={"message": "API rate limit exceeded"},
            headers={"x-ratelimit-remaining": "0", "x-ratelimit-reset": "1700000000"},
            request=req,
        )

    with patch("httpx.AsyncClient.get", side_effect=mock_get):
        with pytest.raises(GitHubRateLimitExceededError):
            await svc.analyze_profile("rate_limited_user")


@pytest.mark.anyio
async def test_analyze_profile_caching():
    svc = GitHubService()
    svc._cache.clear()

    call_count = 0

    def mock_get(url, headers=None, **kwargs):
        nonlocal call_count
        call_count += 1
        req = httpx.Request("GET", url)
        if "/repos" in url or "/events" in url:
            return httpx.Response(200, json=[], request=req)
        return httpx.Response(200, json=MOCK_USER_PROFILE, request=req)

    with patch("httpx.AsyncClient.get", side_effect=mock_get):
        res1 = await svc.analyze_profile("testdev")
        assert res1.cached is False
        first_calls = call_count

        # Second call should return from cache
        res2 = await svc.analyze_profile("testdev")
        assert res2.cached is True
        assert call_count == first_calls  # No new network requests


def test_github_analyze_unauthenticated_rejected():
    response = client.post(
        "/api/v1/github/analyze",
        json={"username_or_url": "torvalds"},
    )
    assert response.status_code == 401


def test_github_analyze_endpoint_success():
    from app.api.deps import get_current_user
    mock_user = User(
        id=42,
        email="github_tester@example.com",
        is_active=True,
    )
    app.dependency_overrides[get_current_user] = lambda: mock_user

    def mock_get(url, headers=None, **kwargs):
        req = httpx.Request("GET", url)
        if "/users/testdev/repos" in url:
            return httpx.Response(200, json=MOCK_REPOSITORIES, request=req)
        elif "/users/testdev/events/public" in url:
            return httpx.Response(200, json=MOCK_EVENTS, request=req)
        elif "/readme" in url:
            return httpx.Response(200, text=MOCK_README_CONTENT, request=req)
        elif "/users/testdev" in url:
            return httpx.Response(200, json=MOCK_USER_PROFILE, headers={"x-ratelimit-remaining": "50"}, request=req)
        return httpx.Response(404, text="Not Found", request=req)

    try:
        with patch("httpx.AsyncClient.get", side_effect=mock_get):
            response = client.post(
                "/api/v1/github/analyze",
                json={"username_or_url": "testdev", "target_role": "Backend Engineer"},
            )

            assert response.status_code == 200
            data = response.json()
            assert data["profile"]["username"] == "testdev"
            assert "heuristic_score" in data
            assert data["heuristic_score"]["total_score"] > 0
            assert len(data["language_distribution"]) >= 2
            assert "disclaimer" in data
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_github_rate_limit_status_endpoint():
    def mock_get(url, headers=None, **kwargs):
        req = httpx.Request("GET", url)
        return httpx.Response(
            200,
            json={"rate": {"limit": 60, "remaining": 55, "reset": 1700000000}},
            request=req,
        )

    with patch("httpx.AsyncClient.get", side_effect=mock_get):
        response = client.get("/api/v1/github/rate-limit-status")
        assert response.status_code == 200
        data = response.json()
        assert data["limit"] == 60
        assert data["remaining"] == 55
        assert "reset_timestamp" in data


def test_per_user_rate_limiting():
    svc = GitHubService()
    user_id = 99999
    # Limit is 15
    for _ in range(15):
        svc.check_user_rate_limit(user_id)

    # 16th call should raise rate limit error
    with pytest.raises(GitHubRateLimitExceededError):
        svc.check_user_rate_limit(user_id)
