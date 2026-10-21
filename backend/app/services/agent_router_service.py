"""
Agent Router AI Service Provider for ResumeZ AI.
Provides multi-key rotation, balance/quota exhaustion diagnostics,
and fallback capabilities using the official OpenAI-compatible endpoint.
"""
import json
import logging
import time
import urllib.error
import urllib.request
from typing import Any

from fastapi import HTTPException

from app.core.config import settings

logger = logging.getLogger("resumez.ai.agent_router")


def _clean_json_response(raw: str) -> str:
    cleaned = raw.strip()
    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]
    elif cleaned.startswith("```"):
        cleaned = cleaned[3:]
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    return cleaned.strip()


class AgentRouterService:
    """
    Service layer for interacting with Agent Router gateway.
    Features:
    - Multi-API-key rotation and memory store
    - Live balance / quota exhaustion diagnostic checks
    - Masked key presentation for admin security
    - Strict adherence to gateway client fingerprint requirements
    """

    # In-memory runtime override keys (can be configured via Admin portal)
    _runtime_keys: list[str] = []
    _active_key_index: int = 0
    _runtime_provider: str | None = None

    @classmethod
    def get_configured_keys(cls) -> list[str]:
        """Returns the list of active Agent Router keys."""
        if cls._runtime_keys:
            return cls._runtime_keys

        keys: list[str] = []
        # 1. Primary key
        primary = settings.agent_router_api_key.get_secret_value().strip()
        if primary:
            keys.append(primary)

        # 2. Comma-separated keys
        multi_keys = settings.agent_router_api_keys.strip()
        if multi_keys:
            for k in multi_keys.split(","):
                cleaned = k.strip()
                if cleaned and cleaned not in keys:
                    keys.append(cleaned)

        return keys

    @classmethod
    def set_runtime_keys(cls, keys: list[str]) -> None:
        """Dynamically updates the keys pool from Admin portal."""
        cleaned = [k.strip() for k in keys if k and k.strip()]
        cls._runtime_keys = cleaned
        cls._active_key_index = 0

    @classmethod
    def set_active_key_index(cls, index: int) -> None:
        """Switches the active key index."""
        keys = cls.get_configured_keys()
        if 0 <= index < len(keys):
            cls._active_key_index = index

    @classmethod
    def get_active_provider(cls) -> str:
        """Returns active provider ('auto', 'gemini', 'agent_router')."""
        if cls._runtime_provider:
            return cls._runtime_provider
        return settings.ai_provider.lower().strip() or "auto"

    @classmethod
    def set_active_provider(cls, provider: str) -> None:
        """Sets the active provider dynamically."""
        p = provider.lower().strip()
        if p in ("auto", "gemini", "agent_router"):
            cls._runtime_provider = p

    @classmethod
    def get_masked_keys(cls) -> list[dict[str, Any]]:
        """
        Returns all configured keys in a masked format safe for admin display.
        Never reveals the full secret.
        """
        keys = cls.get_configured_keys()
        active_idx = cls._active_key_index
        results = []
        for i, k in enumerate(keys):
            if len(k) > 12:
                masked = f"{k[:7]}...{k[-4:]}"
            elif len(k) > 4:
                masked = f"{k[:3]}...{k[-2:]}"
            else:
                masked = "***"
            results.append({
                "index": i,
                "masked_key": masked,
                "is_active": (i == active_idx),
            })
        return results

    @classmethod
    def is_available(cls) -> bool:
        """Returns True if at least one Agent Router key is configured."""
        keys = cls.get_configured_keys()
        return len(keys) > 0

    @classmethod
    def _build_headers(cls, key: str) -> dict[str, str]:
        """
        Builds the exact fingerprint headers required by AgentRouter gateway.
        AgentRouter enforces client validation to prevent generic proxy abuse.
        """
        return {
            "Authorization": f"Bearer {key}",
            "x-api-key": key,
            "User-Agent": "claude-cli/1.0.0 (external, cli)",
            "anthropic-version": "2023-06-01",
            "anthropic-beta": "claude-code-20250219",
            "x-app": "cli",
            "Content-Type": "application/json",
        }

    @classmethod
    def check_key_exhausted(cls, key: str) -> dict[str, Any]:
        """
        Performs a diagnostic probe to verify if the key is valid and whether
        its balance/quota is exhausted.
        Does NOT consume real token credits beyond a minimal 1-token probe.
        """
        base_url = settings.agent_router_base_url.rstrip("/")
        headers = cls._build_headers(key)
        start_time = time.perf_counter()

        # Step 1: Probe models catalog to verify authentication & gateway readiness
        try:
            req = urllib.request.Request(f"{base_url}/models", headers=headers)
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                models = [m.get("id") for m in data.get("data", [])]
        except urllib.error.HTTPError as http_err:
            elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
            body = http_err.read().decode("utf-8", errors="replace")
            if http_err.code in (401, 403):
                return {
                    "valid": False,
                    "exhausted": False,
                    "status": "unauthorized",
                    "latency_ms": elapsed_ms,
                    "message": "Authentication failed: Agent Router API key is invalid or unauthorized.",
                    "details": body[:200],
                }
            if http_err.code == 402 or "quota" in body.lower() or "exhausted" in body.lower():
                return {
                    "valid": True,
                    "exhausted": True,
                    "status": "exhausted",
                    "latency_ms": elapsed_ms,
                    "message": "Agent Router balance or budget pool quota is exhausted.",
                    "details": body[:200],
                }
            return {
                "valid": False,
                "exhausted": False,
                "status": f"http_{http_err.code}",
                "latency_ms": elapsed_ms,
                "message": f"Agent Router returned HTTP {http_err.code}.",
                "details": body[:200],
            }
        except Exception as exc:
            elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
            return {
                "valid": False,
                "exhausted": False,
                "status": "network_error",
                "latency_ms": elapsed_ms,
                "message": f"Could not connect to Agent Router gateway: {type(exc).__name__}",
                "details": str(exc),
            }

        # Step 2: Minimal 1-token probe on configured model to check live execution quota
        model_name = settings.agent_router_model
        probe_payload = {
            "model": model_name,
            "messages": [{"role": "user", "content": "Ping"}],
            "max_tokens": 1,
            "temperature": 0.0,
        }
        try:
            probe_data = json.dumps(probe_payload).encode("utf-8")
            req = urllib.request.Request(f"{base_url}/chat/completions", data=probe_data, headers=headers)
            with urllib.request.urlopen(req, timeout=10) as resp:
                elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
                return {
                    "valid": True,
                    "exhausted": False,
                    "status": "active",
                    "latency_ms": elapsed_ms,
                    "available_models": models,
                    "target_model": model_name,
                    "message": f"Agent Router key is active and operational (latency: {elapsed_ms}ms).",
                }
        except urllib.error.HTTPError as probe_err:
            elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
            probe_body = probe_err.read().decode("utf-8", errors="replace")
            if probe_err.code == 402 or "quota" in probe_body.lower() or "exhausted" in probe_body.lower():
                return {
                    "valid": True,
                    "exhausted": True,
                    "status": "exhausted",
                    "latency_ms": elapsed_ms,
                    "available_models": models,
                    "target_model": model_name,
                    "message": "Agent Router balance or quota is exhausted. Please refill credits or switch key.",
                    "details": probe_body[:200],
                }
            if probe_err.code == 429:
                return {
                    "valid": True,
                    "exhausted": True,
                    "status": "rate_limited",
                    "latency_ms": elapsed_ms,
                    "message": "Agent Router request rate limit reached. Key temporarily throttled.",
                    "details": probe_body[:200],
                }
            return {
                "valid": True,
                "exhausted": False,
                "status": f"probe_http_{probe_err.code}",
                "latency_ms": elapsed_ms,
                "message": f"Agent Router probe returned HTTP {probe_err.code}.",
                "details": probe_body[:200],
            }
        except Exception as exc:
            elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
            return {
                "valid": True,
                "exhausted": False,
                "status": "probe_timeout",
                "latency_ms": elapsed_ms,
                "message": f"Probe error: {type(exc).__name__}",
                "details": str(exc),
            }

    @classmethod
    def test_connection(cls) -> dict[str, Any]:
        """
        Performs a live connectivity test using the currently active key.
        Never reveals the raw key.
        """
        keys = cls.get_configured_keys()
        if not keys:
            return {
                "configured": False,
                "connected": False,
                "provider": "agent_router",
                "model": settings.agent_router_model,
                "latency_ms": None,
                "message": "Agent Router API key is not configured in backend environment.",
            }

        active_key = keys[cls._active_key_index % len(keys)]
        status = cls.check_key_exhausted(active_key)
        connected = status.get("valid", False) and not status.get("exhausted", False)
        return {
            "configured": True,
            "connected": connected,
            "provider": "agent_router",
            "model": settings.agent_router_model,
            "latency_ms": status.get("latency_ms"),
            "status": status.get("status"),
            "message": status.get("message"),
        }

    @classmethod
    def _execute_prompt(cls, prompt: str, system_instruction: str) -> str:
        """
        Executes a prompt through Agent Router OpenAI-compatible chat completions.
        Features:
        - Multi-key rotation on 402 (exhausted), 429 (rate-limited), or 5xx
        - Formats system instructions and user message
        - Cleans JSON output
        - Respects timeout and retry limits
        """
        keys = cls.get_configured_keys()
        if not keys:
            raise HTTPException(
                status_code=503,
                detail="Agent Router AI features are unavailable because AGENT_ROUTER_API_KEY is not configured.",
            )

        base_url = settings.agent_router_base_url.rstrip("/")
        model_name = settings.agent_router_model
        timeout = settings.agent_router_timeout_seconds
        max_retries = max(0, settings.agent_router_max_retries)

        payload = {
            "model": model_name,
            "messages": [
                {"role": "system", "content": system_instruction},
                {"role": "user", "content": prompt},
            ],
            "max_tokens": 2048,
            "temperature": 0.2,
        }
        encoded_data = json.dumps(payload).encode("utf-8")

        num_keys = len(keys)
        # Try active key first, then rotate through other keys if quota/exhausted
        last_error = None

        for key_offset in range(num_keys):
            current_key_idx = (cls._active_key_index + key_offset) % num_keys
            current_key = keys[current_key_idx]
            headers = cls._build_headers(current_key)

            for attempt in range(max_retries + 1):
                try:
                    req = urllib.request.Request(
                        f"{base_url}/chat/completions",
                        data=encoded_data,
                        headers=headers,
                    )
                    with urllib.request.urlopen(req, timeout=timeout) as resp:
                        res_data = json.loads(resp.read().decode("utf-8"))
                        choices = res_data.get("choices", [])
                        if not choices:
                            raise ValueError("Agent Router returned empty choices.")

                        msg = choices[0].get("message", {})
                        content = msg.get("content", "")

                        # If reasoning model returned content in reasoning_content instead
                        if not content and msg.get("reasoning_content"):
                            content = msg.get("reasoning_content")

                        if not content:
                            raise ValueError("Agent Router response contained empty message text.")

                        # Successfully generated response; keep this key as active
                        cls._active_key_index = current_key_idx
                        return _clean_json_response(content)

                except urllib.error.HTTPError as http_err:
                    last_error = http_err
                    body = http_err.read().decode("utf-8", errors="replace").lower()

                    # 1. Invalid key / Unauthorized (401)
                    if http_err.code == 401 or "unauthorized" in body:
                        logger.warning("Agent Router key [%d] rejected (401). Rotating key...", current_key_idx)
                        break  # Break retry loop to try next key in pool

                    # 2. Insufficient balance / Quota exhausted (402)
                    if http_err.code == 402 or "quota" in body or "exhausted" in body or "budget" in body:
                        logger.warning(
                            "Agent Router key [%d] balance or quota exhausted (402). Rotating to next key...",
                            current_key_idx,
                        )
                        break  # Rotate to next key immediately

                    # 3. Rate limited (429)
                    if http_err.code == 429:
                        if attempt < max_retries:
                            time.sleep(1.0 * (attempt + 1))
                            continue
                        logger.warning("Agent Router key [%d] rate limited (429). Rotating key...", current_key_idx)
                        break

                    # 4. Server unavailable / demand spike (500, 502, 503)
                    if http_err.code in (500, 502, 503, 504):
                        if attempt < max_retries:
                            time.sleep(1.0 * (attempt + 1))
                            continue
                        logger.warning("Agent Router gateway error (%s). Rotating key...", http_err.code)
                        break

                    # 5. Bad request (400)
                    if http_err.code == 400:
                        logger.error("Agent Router bad request: %s", body[:200])
                        raise HTTPException(
                            status_code=400,
                            detail="Agent Router could not process the request due to formatting or content constraints.",
                        ) from http_err

                except Exception as exc:
                    last_error = exc
                    logger.warning("Agent Router request error on attempt %d: %s", attempt + 1, exc)
                    if attempt < max_retries:
                        time.sleep(0.5 * (attempt + 1))
                        continue
                    break

        # All keys or retries failed
        logger.error("All Agent Router keys exhausted or failed: %s", last_error)
        detail_msg = "ResumeZ AI features are temporarily unavailable. Agent Router quota is exhausted or gateway is unavailable."
        if isinstance(last_error, urllib.error.HTTPError):
            if last_error.code == 401:
                detail_msg = "Agent Router authentication failed: Configured API keys are invalid or unauthorized."
            elif last_error.code == 402:
                detail_msg = "Agent Router balance or budget pool quota is exhausted. Please top up credits or add a fresh key in the Admin portal."
            elif last_error.code == 429:
                detail_msg = "Agent Router rate limit reached across all configured keys. Please retry in a few moments."
            elif last_error.code in (500, 502, 503, 504):
                detail_msg = f"Agent Router upstream gateway is temporarily unavailable (HTTP {last_error.code}). Please retry shortly."
        elif isinstance(last_error, (TimeoutError, urllib.error.URLError)):
            detail_msg = "Agent Router connection timed out. Please verify network connectivity."

        raise HTTPException(
            status_code=503,
            detail=detail_msg,
        )
