import json
from unittest.mock import MagicMock, patch
import urllib.error

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.security import create_admin_access_token
from app.main import app
from app.services.agent_router_service import AgentRouterService
from app.services.gemini_service import GeminiAIService


@pytest.fixture(autouse=True)
def reset_agent_router_state():
    """Ensures each test starts with pristine AgentRouterService state."""
    AgentRouterService._runtime_keys = []
    AgentRouterService._active_key_index = 0
    AgentRouterService._runtime_provider = None
    yield
    AgentRouterService._runtime_keys = []
    AgentRouterService._active_key_index = 0
    AgentRouterService._runtime_provider = None


@pytest.fixture
def admin_client():
    client = TestClient(app)
    token = create_admin_access_token("admin@resumez.ai")
    client.headers.update({"Authorization": f"Bearer {token}"})
    return client


# ---------------------------------------------------------------------------
# Unit Tests: Headers & Security Masking
# ---------------------------------------------------------------------------
def test_build_headers_includes_required_client_fingerprint():
    headers = AgentRouterService._build_headers("sk-test-key-123")
    assert headers["Authorization"] == "Bearer sk-test-key-123"
    assert headers["x-api-key"] == "sk-test-key-123"
    assert headers["User-Agent"] == "claude-cli/1.0.0 (external, cli)"
    assert headers["anthropic-version"] == "2023-06-01"
    assert headers["anthropic-beta"] == "claude-code-20250219"
    assert headers["x-app"] == "cli"


def test_get_masked_keys_protects_secrets():
    AgentRouterService.set_runtime_keys([
        "sk-U4ZKYNVzYXjzGzmvcgP3MUBjEG2Zh0gRbcRNvkrEpB7N2r3v",
        "sk-YSKVcKa8aXUdkraHE9XKc80Yz0zOn41QHPhGzD0ivBj3ZJz4",
    ])
    masked = AgentRouterService.get_masked_keys()
    assert len(masked) == 2
    assert masked[0]["masked_key"] == "sk-U4ZK...2r3v"
    assert masked[0]["is_active"] is True
    assert masked[1]["masked_key"] == "sk-YSKV...ZJz4"
    assert masked[1]["is_active"] is False


# ---------------------------------------------------------------------------
# Unit Tests: Mocked Chat Completion & Multi-Key Rotation
# ---------------------------------------------------------------------------
def test_execute_prompt_successful_mock():
    AgentRouterService.set_runtime_keys(["sk-valid-key-1"])
    mock_response_data = {
        "choices": [
            {
                "index": 0,
                "message": {
                    "role": "assistant",
                    "content": json.dumps({"skills": ["FastAPI", "Python"]}),
                },
            }
        ]
    }

    mock_resp = MagicMock()
    mock_resp.__enter__.return_value = mock_resp
    mock_resp.read.return_value = json.dumps(mock_response_data).encode("utf-8")

    with patch("urllib.request.urlopen", return_value=mock_resp):
        res = AgentRouterService._execute_prompt("Extract skills", "Return JSON")
        parsed = json.loads(res)
        assert parsed["skills"] == ["FastAPI", "Python"]


def test_execute_prompt_rotates_key_on_402_exhausted():
    """Tests automatic key rotation when primary key runs out of balance."""
    AgentRouterService.set_runtime_keys(["sk-exhausted-key", "sk-backup-key"])

    # First call throws HTTP 402 quota exhausted, second succeeds
    mock_fp = MagicMock()
    mock_fp.read.return_value = b'{"error":{"message":"Budget pool quota has been exhausted"}}'
    err_402 = urllib.error.HTTPError(
        url="https://agentrouter.org/v1/chat/completions",
        code=402,
        msg="Budget pool quota has been exhausted",
        hdrs={},
        fp=mock_fp,
    )

    success_data = {
        "choices": [
            {
                "message": {
                    "role": "assistant",
                    "content": json.dumps({"status": "rotated_successfully"}),
                }
            }
        ]
    }
    mock_success_resp = MagicMock()
    mock_success_resp.__enter__.return_value = mock_success_resp
    mock_success_resp.read.return_value = json.dumps(success_data).encode("utf-8")

    with patch("urllib.request.urlopen", side_effect=[err_402, mock_success_resp]):
        res = AgentRouterService._execute_prompt("Prompt", "Instruction")
        parsed = json.loads(res)
        assert parsed["status"] == "rotated_successfully"
        # Key index should now be shifted to backup key
        assert AgentRouterService._active_key_index == 1


# ---------------------------------------------------------------------------
# Unit Tests: Gemini to Agent Router Safe Fallback
# ---------------------------------------------------------------------------
def test_gemini_fallback_to_agent_router_on_quota_exhausted():
    """
    When provider is 'auto' and Gemini returns 429 quota exhausted,
    the service safely falls back to Agent Router without crashing.
    """
    AgentRouterService.set_runtime_keys(["sk-agent-router-key"])
    AgentRouterService.set_active_provider("auto")

    # Mock Gemini throwing quota 429
    with patch.object(
        GeminiAIService,
        "_execute_gemini_prompt",
        side_effect=HTTPException(status_code=503, detail="Gemini AI quota is currently exhausted or rate-limited."),
    ):
        with patch.object(
            AgentRouterService,
            "_execute_prompt",
            return_value=json.dumps({"provider": "agent_router_fallback"}),
        ) as mock_ar:
            res = GeminiAIService._execute_prompt("Prompt", "Instruction")
            assert json.loads(res)["provider"] == "agent_router_fallback"
            mock_ar.assert_called_once()


def test_gemini_does_not_fallback_on_auth_error():
    """
    Invalid Gemini API key (401 / authentication failure) should NOT repeatedly retry
    or fall back to Agent Router.
    """
    AgentRouterService.set_runtime_keys(["sk-agent-router-key"])
    AgentRouterService.set_active_provider("auto")

    auth_err = HTTPException(status_code=503, detail="ResumeZ AI authentication failed. Please verify the configured GEMINI_API_KEY.")
    with patch.object(GeminiAIService, "_execute_gemini_prompt", side_effect=auth_err):
        with patch.object(AgentRouterService, "_execute_prompt") as mock_ar:
            with pytest.raises(HTTPException) as exc_info:
                GeminiAIService._execute_prompt("Prompt", "Instruction")
            assert exc_info.value.status_code == 503
            assert "authentication failed" in exc_info.value.detail.lower()
            mock_ar.assert_not_called()


# ---------------------------------------------------------------------------
# Integration Tests: Admin Endpoints
# ---------------------------------------------------------------------------
def test_admin_get_ai_keys_endpoint(admin_client):
    AgentRouterService.set_runtime_keys(["sk-U4ZKYNVzYXjzGzmvcgP3MUBjEG2Zh0gRbcRNvkrEpB7N2r3v"])
    response = admin_client.get(f"{settings.api_v1_prefix}/admin/ai/keys")
    assert response.status_code == 200
    data = response.json()
    assert data["total_keys"] == 1
    assert data["keys"][0]["masked_key"] == "sk-U4ZK...2r3v"
    assert data["keys"][0]["is_active"] is True
    assert data["model"] == settings.agent_router_model


def test_admin_add_ai_key_endpoint_with_validation(admin_client):
    with patch.object(
        AgentRouterService,
        "check_key_exhausted",
        return_value={"valid": True, "exhausted": False, "status": "active", "message": "Key active"},
    ):
        response = admin_client.post(
            f"{settings.api_v1_prefix}/admin/ai/keys",
            json={"key": "sk-new-valid-key-9999", "set_as_active": True},
        )
        assert response.status_code == 200
        data = response.json()
        assert any(k["masked_key"] == "sk-new-...9999" for k in data["keys"])


def test_admin_check_exhausted_endpoint(admin_client):
    AgentRouterService.set_runtime_keys(["sk-test-key-probe"])
    with patch.object(
        AgentRouterService,
        "check_key_exhausted",
        return_value={"valid": True, "exhausted": False, "status": "active", "latency_ms": 140.2, "message": "Active"},
    ):
        response = admin_client.post(
            f"{settings.api_v1_prefix}/admin/ai/check-exhausted",
            json={"key_index": 0},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["exhausted"] is False
        assert data["status"] == "active"
        assert data["latency_ms"] == 140.2


def test_admin_set_provider_mode(admin_client):
    response = admin_client.post(
        f"{settings.api_v1_prefix}/admin/ai/provider",
        json={"provider": "agent_router"},
    )
    assert response.status_code == 200
    assert response.json()["active_provider"] == "agent_router"
    assert AgentRouterService.get_active_provider() == "agent_router"
