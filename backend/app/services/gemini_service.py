import json
import logging
import time
from collections import defaultdict, deque
from typing import Any

from fastapi import HTTPException
from google import genai
from google.genai import types
from google.genai.errors import APIError, ClientError, ServerError

from app.core.config import settings
from app.schemas.ai import (
    AIBioGenRequest,
    AIBioGenResponse,
    AIBioOption,
    AIBulletVersion,
    AICareerRoadmapRequest,
    AICareerRoadmapResponse,
    AICoverLetterRequest,
    AICoverLetterResponse,
    AIGrammarCheckRequest,
    AIGrammarCheckResponse,
    AIGrammarIssue,
    AIImproveBulletRequest,
    AIImproveBulletResponse,
    AIImprovementSuggestion,
    AIInterviewFeedbackRequest,
    AIInterviewFeedbackResponse,
    AIInterviewQuestionItem,
    AIJobEmailRequest,
    AIJobEmailResponse,
    AIJobFitResponse,
    AILinkedInOptimizeRequest,
    AILinkedInOptimizeResponse,
    AIQuantifyBulletRequest,
    AIQuantifyBulletResponse,
    AIResumeImprovementsResponse,
    AIResumeQuestionsRequest,
    AIResumeQuestionsResponse,
    AIRewriteRequest,
    AIRewriteResponse,
    AIStatusResponse,
    AISummaryGenRequest,
    AISummaryGenResponse,
    AISummaryOption,
    RoadmapMilestone,
)

logger = logging.getLogger("resumez.ai")


def _clean_json_response(raw: str) -> str:
    cleaned = raw.strip()
    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]
    elif cleaned.startswith("```"):
        cleaned = cleaned[3:]
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    return cleaned.strip()


class GeminiAIService:
    """
    Production Gemini AI service using the official google-genai Python SDK.
    Integrates grounding guardrails, rate limiting, and structured response validation.
    """

    _rate_limit_windows: dict[int, deque[float]] = defaultdict(deque)

    @classmethod
    def is_available(cls) -> bool:
        """Returns True only when a non-empty GEMINI_API_KEY is configured."""
        key = settings.gemini_api_key.get_secret_value().strip()
        return bool(key)

    @classmethod
    def get_status(cls) -> AIStatusResponse:
        """Returns the current operational readiness of the AI integration."""
        from app.services.agent_router_service import AgentRouterService

        gemini_avail = cls.is_available()
        ar_avail = AgentRouterService.is_available()
        active_provider = AgentRouterService.get_active_provider()

        available = gemini_avail or ar_avail

        if active_provider == "agent_router":
            model_name = settings.agent_router_model
            msg = (
                f"ResumeZ AI ({model_name} via Agent Router) is active."
                if ar_avail
                else "Agent Router is not configured. Set AGENT_ROUTER_API_KEY in backend environment."
            )
        elif active_provider == "auto" and not gemini_avail and ar_avail:
            model_name = settings.agent_router_model
            msg = f"ResumeZ AI ({model_name} via Agent Router) is active."
        else:
            model_name = settings.gemini_model
            msg = (
                f"ResumeZ AI ({settings.gemini_model}) is configured and active."
                if gemini_avail
                else (
                    f"ResumeZ AI ({settings.agent_router_model} via Agent Router) is active."
                    if ar_avail
                    else "ResumeZ AI is not configured. Set GEMINI_API_KEY or AGENT_ROUTER_API_KEY."
                )
            )

        return AIStatusResponse(
            available=available,
            model=model_name,
            message=msg,
        )

    @classmethod
    def _clean_and_parse_json(cls, raw: str) -> dict[str, Any]:
        """Cleans markdown formatting and parses JSON response into a dict."""
        cleaned = _clean_json_response(raw)
        try:
            return json.loads(cleaned)
        except Exception:
            return {}

    @classmethod
    def _get_candidate_models(cls) -> list[str]:
        """
        Returns an ordered list of candidate models starting with the configured model,
        followed by active fallback models if the primary model is deprecated or unavailable.
        """
        primary = (settings.gemini_model or "gemini-3.5-flash-lite").strip()
        candidates = [primary]
        for fallback in ("gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.8-flash", "gemini-flash-latest"):
            if fallback not in candidates:
                candidates.append(fallback)
        return candidates

    @classmethod
    def test_connection(cls) -> dict[str, Any]:
        """
        Performs a genuine live connectivity check to the active AI provider.
        Never exposes API keys or raw credentials.
        """
        from app.services.agent_router_service import AgentRouterService

        active_provider = AgentRouterService.get_active_provider()
        if active_provider == "agent_router" or (not cls.is_available() and AgentRouterService.is_available()):
            return AgentRouterService.test_connection()

        if not cls.is_available():
            return {
                "configured": False,
                "connected": False,
                "model": settings.gemini_model,
                "latency_ms": None,
                "message": "Gemini API key is not configured in the backend environment.",
            }

        start_time = time.perf_counter()
        candidate_models = cls._get_candidate_models()
        last_err_msg = ""
        for model_idx, model_name in enumerate(candidate_models):
            is_last_model = (model_idx == len(candidate_models) - 1)
            try:
                client = cls._get_client()
                response = client.models.generate_content(
                    model=model_name,
                    contents="Ping. Reply with OK",
                    config=types.GenerateContentConfig(
                        max_output_tokens=50,
                        temperature=0.0,
                    ),
                )
                elapsed_ms = (time.perf_counter() - start_time) * 1000.0
                if response and (response.text or (response.candidates and response.candidates[0].finish_reason)):
                    model_note = model_name if model_name == settings.gemini_model else f"{model_name} (fallback from {settings.gemini_model})"
                    return {
                        "configured": True,
                        "connected": True,
                        "model": model_name,
                        "latency_ms": round(elapsed_ms, 2),
                        "message": f"Successfully connected to Gemini API ({model_note}) in {elapsed_ms:.1f}ms.",
                    }
            except (APIError, ClientError, ServerError) as api_err:
                api_code = getattr(api_err, "code", None)
                api_msg = str(getattr(api_err, "message", api_err) or "")
                if api_code in (401, 403) or "api_key" in api_msg.lower():
                    elapsed_ms = (time.perf_counter() - start_time) * 1000.0
                    return {
                        "configured": True,
                        "connected": False,
                        "model": settings.gemini_model,
                        "latency_ms": round(elapsed_ms, 2),
                        "message": "Authentication failed: GEMINI_API_KEY is invalid or unauthorized.",
                    }
                elif api_code == 404 or "not found" in api_msg.lower() or "no longer available" in api_msg.lower():
                    last_err_msg = f"Configured model '{model_name}' was not found or is deprecated by the provider."
                    if not is_last_model:
                        continue
                elif api_code == 429 or "quota" in api_msg.lower():
                    last_err_msg = "Gemini API quota is currently exhausted or rate limit reached."
                elif api_code in (500, 502, 503, 504) or "unavailable" in api_msg.lower():
                    last_err_msg = "Gemini API is temporarily experiencing high upstream demand."
                    if not is_last_model:
                        continue
                else:
                    last_err_msg = f"Gemini API returned error (code {api_code})."
            except Exception as exc:
                elapsed_ms = (time.perf_counter() - start_time) * 1000.0
                return {
                    "configured": True,
                    "connected": False,
                    "model": settings.gemini_model,
                    "latency_ms": round(elapsed_ms, 2),
                    "message": f"Connection check failed: {type(exc).__name__}",
                }

        # If Gemini check failed with quota/demand and Agent Router is available in auto mode, check fallback
        if active_provider == "auto" and AgentRouterService.is_available():
            ar_check = AgentRouterService.test_connection()
            if ar_check.get("connected"):
                return {
                    "configured": True,
                    "connected": True,
                    "model": f"{settings.agent_router_model} (Agent Router fallback)",
                    "latency_ms": ar_check.get("latency_ms"),
                    "message": f"Gemini exhausted ({last_err_msg}). Fallback to Agent Router connected successfully.",
                }

        elapsed_ms = (time.perf_counter() - start_time) * 1000.0
        return {
            "configured": True,
            "connected": False,
            "model": settings.gemini_model,
            "latency_ms": round(elapsed_ms, 2),
            "message": last_err_msg or "Gemini API responded with empty content.",
        }

    @classmethod
    def check_rate_limit(cls, user_id: int) -> None:
        """
        Enforces a per-user sliding window rate limit to prevent abuse or quota exhaustion.
        """
        now = time.time()
        window = cls._rate_limit_windows[user_id]
        one_minute_ago = now - 60.0

        # Purge timestamps older than 60 seconds
        while window and window[0] < one_minute_ago:
            window.popleft()

        if len(window) >= settings.gemini_rate_limit_per_minute:
            raise HTTPException(
                status_code=429,
                detail=(
                    f"ResumeZ AI request rate limit reached ({settings.gemini_rate_limit_per_minute} requests/min). "
                    "Please wait a minute before making another AI request."
                ),
            )

        window.append(now)

    @classmethod
    def _get_client(cls) -> genai.Client:
        key = settings.gemini_api_key.get_secret_value().strip()
        if not key:
            raise HTTPException(
                status_code=503,
                detail=(
                    "ResumeZ AI features are currently unavailable because GEMINI_API_KEY "
                    "is not configured in the backend environment."
                ),
            )
        timeout_ms = int(settings.gemini_timeout_seconds * 1000)
        return genai.Client(
            api_key=key,
            http_options=types.HttpOptions(timeout=timeout_ms),
        )

    @classmethod
    def _execute_prompt(cls, prompt: str, system_instruction: str) -> str:
        """
        Executes a prompt via google-genai Client or Agent Router with configurable
        provider selection and safe automatic fallback when Gemini is unavailable or rate-limited.
        """
        from app.services.agent_router_service import AgentRouterService

        provider = AgentRouterService.get_active_provider()

        # If Agent Router is explicitly chosen as primary provider
        if provider == "agent_router":
            return AgentRouterService._execute_prompt(prompt, system_instruction)

        # Provider is 'auto' (Gemini with Agent Router fallback) or 'gemini'
        can_fallback = (provider == "auto" and AgentRouterService.is_available())

        # If Gemini key is not configured at all, fallback directly if permitted
        if not cls.is_available():
            if can_fallback:
                logger.info("GEMINI_API_KEY not configured. Falling back to Agent Router.")
                return AgentRouterService._execute_prompt(prompt, system_instruction)
            raise HTTPException(
                status_code=503,
                detail="ResumeZ AI features are unavailable because neither GEMINI_API_KEY nor AGENT_ROUTER_API_KEY is configured.",
            )

        try:
            return cls._execute_gemini_prompt(prompt, system_instruction)
        except HTTPException as http_exc:
            # Safe Fallback Rules:
            # - ONLY fallback on 503 (upstream demand/unavailable) or 429 (quota exhausted)
            # - NEVER fallback on 401 (invalid key), 403, or 400 (bad user request)
            if can_fallback and http_exc.status_code in (503, 429):
                detail_lower = str(http_exc.detail).lower()
                if "authentication failed" not in detail_lower and "api_key" not in detail_lower:
                    logger.warning(
                        "Gemini temporarily unavailable/exhausted (%s). Safely delegating to Agent Router...",
                        http_exc.detail,
                    )
                    try:
                        return AgentRouterService._execute_prompt(prompt, system_instruction)
                    except Exception as fallback_exc:
                        logger.error("Agent Router fallback also failed: %s", fallback_exc)
                        raise http_exc
            raise http_exc

    @classmethod
    def _execute_gemini_prompt(cls, prompt: str, system_instruction: str) -> str:
        """
        Executes a prompt via google-genai Client with retry logic and JSON formatting.
        Automatically falls back to active alternative models if the primary configured model
        is deprecated or unavailable (e.g. 404).
        """
        client = cls._get_client()
        candidate_models = cls._get_candidate_models()
        max_retries = max(0, settings.gemini_max_retries)

        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
            response_mime_type="application/json",
            temperature=0.2,
        )

        last_error = None
        for model_idx, model_name in enumerate(candidate_models):
            is_last_model = (model_idx == len(candidate_models) - 1)
            for attempt in range(max_retries + 1):
                try:
                    response = client.models.generate_content(
                        model=model_name,
                        contents=prompt,
                        config=config,
                    )
                    if not response or not response.text:
                        raise ValueError("Gemini returned an empty response.")
                    return _clean_json_response(response.text)

                except (APIError, ClientError, ServerError) as api_err:
                    last_error = api_err
                    api_code = getattr(api_err, "code", None)
                    api_msg = str(getattr(api_err, "message", api_err) or "").lower()

                    # 1. Authentication / Permission errors (401, 403, or invalid API key)
                    if (
                        api_code in (401, 403)
                        or "api_key_invalid" in api_msg
                        or "api key not valid" in api_msg
                        or "unregistered" in api_msg
                        or "permission_denied" in api_msg
                        or "permission" in api_msg
                    ):
                        logger.error("Gemini API key rejected or unauthorized: %s (code: %s)", type(api_err).__name__, api_code)
                        raise HTTPException(
                            status_code=503,
                            detail="ResumeZ AI authentication failed. Please verify the configured GEMINI_API_KEY in the backend environment.",
                        ) from api_err

                    # 2. Model Deprecation / Model Not Found (404)
                    if (
                        api_code == 404
                        or "not found" in api_msg
                        or "no longer available" in api_msg
                        or "not supported" in api_msg
                    ):
                        logger.warning(
                            "Gemini AI model '%s' unavailable or deprecated (code %s): %s. %s",
                            model_name,
                            api_code,
                            api_err,
                            f"Trying fallback model '{candidate_models[model_idx + 1]}'..." if not is_last_model else "No further fallback models available.",
                        )
                        if not is_last_model:
                            break
                        raise HTTPException(
                            status_code=503,
                            detail=(
                                f"The configured AI model ('{settings.gemini_model}') is currently unavailable or deprecated. "
                                "Please check GEMINI_MODEL in the backend environment."
                            ),
                        ) from api_err

                    # 3. Quota / Rate limit exhaustion (429)
                    if (
                        api_code == 429
                        or "resource_exhausted" in api_msg
                        or "quota" in api_msg
                    ):
                        if attempt < max_retries:
                            time.sleep(1.0 * (attempt + 1))
                            continue
                        if not is_last_model:
                            logger.warning(
                                "Gemini AI model '%s' quota exhausted (429). Trying fallback model '%s'...",
                                model_name,
                                candidate_models[model_idx + 1],
                            )
                            break
                        logger.error("Gemini AI quota exhausted across all candidate models: %s", api_err)
                        raise HTTPException(
                            status_code=503,
                            detail="ResumeZ AI quota is currently exhausted or rate-limited. Please retry in a few moments.",
                        ) from api_err

                    # 4. Upstream Server High Demand / Temporary Unavailable (500, 502, 503, 504)
                    if (
                        api_code in (500, 502, 503, 504)
                        or "unavailable" in api_msg
                        or "high demand" in api_msg
                        or "temporary" in api_msg
                    ):
                        if attempt < max_retries:
                            time.sleep(0.75 * (attempt + 1))
                            continue
                        if not is_last_model:
                            logger.warning("Upstream %s on model '%s'. Trying fallback model '%s'...", api_code, model_name, candidate_models[model_idx + 1])
                            break
                        logger.error("Gemini AI upstream service unavailable: %s", api_err)
                        raise HTTPException(
                            status_code=503,
                            detail="ResumeZ AI is temporarily experiencing high upstream demand. Please retry in a few moments.",
                        ) from api_err

                    # 5. Non-retryable 4xx Client Error (e.g. 400 Invalid Argument or Content Policy)
                    if isinstance(api_err, ClientError) or (api_code and 400 <= api_code < 500):
                        logger.error("Gemini AI client error (code %s): %s", api_code, api_err)
                        raise HTTPException(
                            status_code=400,
                            detail="ResumeZ AI could not process this request due to input constraints or safety policies. Please adjust the input text.",
                        ) from api_err

                    # Retry transient server errors
                    if attempt < max_retries:
                        time.sleep(0.5 * (attempt + 1))
                        continue

                except Exception as e:
                    last_error = e
                    if attempt < max_retries:
                        time.sleep(0.5 * (attempt + 1))
                        continue
                    if not is_last_model:
                        break

        logger.error("Gemini AI request failed after retries: %s", type(last_error).__name__)
        raise HTTPException(
            status_code=503,
            detail="ResumeZ AI service is temporarily unavailable. Please try again later.",
        )

    # =========================================================================
    # AI FEATURE 1: Grounded Resume Improvement Suggestions
    # =========================================================================
    @classmethod
    def generate_resume_improvements(
        cls, resume_text: str, job_description: str | None = None
    ) -> AIResumeImprovementsResponse:
        system_instruction = (
            "You are a professional executive resume auditor for ResumeZ AI. "
            "Your suggestions must be grounded entirely in facts found in the resume. "
            "Never invent false qualifications, companies, degrees, or metrics. "
            "Output valid JSON matching: "
            "{'summary_assessment': str, 'suggestions': [{'category': str, 'current_weakness': str, 'suggested_change': str, 'rationale': str}]}"
        )

        prompt = f"""
Analyze the following resume text against the target job description (if provided).
Identify high-impact, realistic improvements to phrasing, scannability, and qualification alignment.

--- RESUME TEXT ---
{resume_text}

--- TARGET JOB DESCRIPTION ---
{job_description or "General industry standard for candidate's implied role."}

Generate 3 to 6 prioritized, concrete improvement suggestions.
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            suggestions = [
                AIImprovementSuggestion(
                    category=item.get("category", "General"),
                    current_weakness=item.get("current_weakness", ""),
                    suggested_change=item.get("suggested_change", ""),
                    rationale=item.get("rationale", ""),
                )
                for item in data.get("suggestions", [])
            ]
            return AIResumeImprovementsResponse(
                summary_assessment=data.get(
                    "summary_assessment",
                    "Resume analyzed against executive presentation and clarity standards.",
                ),
                suggestions=suggestions,
            )
        except Exception as e:
            logger.error("Failed to parse Gemini improvements JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI improvements response."
            )

    # =========================================================================
    # AI FEATURE 2: Section & Bullet Rewriting with Tone Control
    # =========================================================================
    @classmethod
    def rewrite_section(cls, request: AIRewriteRequest) -> AIRewriteResponse:
        system_instruction = (
            "You are an expert career copywriter for ResumeZ AI. "
            "Grounded Rewriting Rules:\n"
            "1. ONLY utilize the facts provided in 'original_text' and 'supporting_facts'.\n"
            "2. NEVER invent false metrics (e.g. do not invent 'increased sales by 40%' unless supplied by user).\n"
            "3. If metrics are missing to make the bullet exceptional, formulate 1-3 specific clarifying questions in 'missing_facts_needed'.\n"
            "4. Provide 2-3 polished, active-voice variants tailored to the requested tone.\n"
            "Output valid JSON: {'improved_versions': [str], 'missing_facts_needed': [str], 'explanation': str}"
        )

        prompt = f"""
Section Type: {request.section_type}
Requested Tone: {request.tone}
Target Role: {request.target_role or "Not specified"}

Original Text:
{request.original_text}

User Supporting Facts / Metrics:
{request.supporting_facts or "None provided by candidate"}
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            return AIRewriteResponse(
                original_text=request.original_text,
                improved_versions=data.get("improved_versions", []),
                missing_facts_needed=data.get("missing_facts_needed", []),
                explanation=data.get("explanation", "Grounded rewrite generated based on supplied context."),
            )
        except Exception as e:
            logger.error("Failed to parse Gemini rewrite JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI rewrite response."
            )

    # =========================================================================
    # AI FEATURE 3: Grounded Job-Fit Explanation
    # =========================================================================
    @classmethod
    def analyze_job_fit(cls, resume_text: str, job_description: str) -> AIJobFitResponse:
        system_instruction = (
            "You are an executive talent recruiter analyzing job fit for ResumeZ AI. "
            "Grounded Job Fit Rules:\n"
            "1. Base your evaluation strictly on the verifiable experience in the resume and the stated requirements in the job description.\n"
            "2. Do not invent qualifications.\n"
            "3. Separate demonstrated skills from transferable skills and missing/unclear requirements.\n"
            "Output valid JSON matching: "
            "{'match_overview': str, 'strongest_qualifications': [str], 'transferable_skills': [str], 'missing_or_unclear_requirements': [str], 'recommendations': [str]}"
        )

        prompt = f"""
Evaluate the candidate's verified background against the job description:

--- CANDIDATE RESUME ---
{resume_text}

--- TARGET JOB DESCRIPTION ---
{job_description}
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            return AIJobFitResponse(
                match_overview=data.get("match_overview", "Job alignment analysis complete."),
                strongest_qualifications=data.get("strongest_qualifications", []),
                transferable_skills=data.get("transferable_skills", []),
                missing_or_unclear_requirements=data.get("missing_or_unclear_requirements", []),
                recommendations=data.get("recommendations", []),
            )
        except Exception as e:
            logger.error("Failed to parse Gemini job-fit JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI job-fit response."
            )

    # =========================================================================
    # AI FEATURE 4: Measurable Achievements Assistance with Missing Fact Detection
    # =========================================================================
    @classmethod
    def quantify_bullet(cls, request: AIQuantifyBulletRequest) -> AIQuantifyBulletResponse:
        system_instruction = (
            "You are an achievement quantification specialist for ResumeZ AI. "
            "Anti-Hallucination & Metric Guardrails:\n"
            "1. IF the candidate has provided real facts or numbers in 'supporting_facts', synthesize them into a powerful quantified bullet ('quantified_bullet') and set 'has_sufficient_facts' = true.\n"
            "2. IF the candidate has NOT provided supporting numbers, facts, or scale: set 'quantified_bullet' = null, set 'has_sufficient_facts' = false, and generate 2-4 concrete, thought-provoking questions ('questions_to_quantify') to prompt the user for the real numbers.\n"
            "3. NEVER fabricate imaginary percentages (like 'boosted by 35%') or dollar amounts.\n"
            "Output valid JSON: {'quantified_bullet': str|null, 'has_sufficient_facts': bool, 'questions_to_quantify': [str], 'explanation': str}"
        )

        prompt = f"""
Original Bullet:
{request.bullet_text}

Target Role:
{request.target_role or "Not specified"}

Supporting Facts Provided by User:
{request.supporting_facts or "None"}
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            has_facts = bool(data.get("has_sufficient_facts", False))
            quantified = data.get("quantified_bullet") if has_facts else None

            return AIQuantifyBulletResponse(
                original_bullet=request.bullet_text,
                quantified_bullet=quantified,
                has_sufficient_facts=has_facts,
                questions_to_quantify=data.get("questions_to_quantify", []),
                explanation=data.get(
                    "explanation",
                    "Achievement quantification evaluated against candidate-supplied facts.",
                ),
            )
        except Exception as e:
            logger.error("Failed to parse Gemini quantify-bullet JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI quantification response."
            )

    # =========================================================================
    # AI FEATURE 5: Grammar Checker & Proofreader
    # =========================================================================
    @classmethod
    def check_grammar(cls, request: AIGrammarCheckRequest) -> AIGrammarCheckResponse:
        system_instruction = (
            "You are an expert career editor and proofreader for ResumeZ AI. "
            "Examine the text for grammatical mistakes, spelling errors, punctuation oversights, "
            "awkward phrasing, and passive voice. "
            "Provide the fully corrected text without altering facts or meaning. "
            "List every discrete issue found with its type, specific suggestion, and rationale. "
            "Output valid JSON: "
            "{'corrected_text': str, 'issues': [{'original_segment': str, 'issue_type': str, 'suggestion': str, 'explanation': str}], 'overall_quality_assessment': str}"
        )

        prompt = f"""
Context Type: {request.context_type}

Text to Proofread:
{request.text}
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            issues = [
                AIGrammarIssue(
                    original_segment=item.get("original_segment", ""),
                    issue_type=item.get("issue_type", "grammar"),
                    suggestion=item.get("suggestion", ""),
                    explanation=item.get("explanation", ""),
                )
                for item in data.get("issues", [])
            ]
            return AIGrammarCheckResponse(
                original_text=request.text,
                corrected_text=data.get("corrected_text", request.text),
                issues_count=len(issues),
                issues=issues,
                overall_quality_assessment=data.get(
                    "overall_quality_assessment",
                    "Proofreading complete. Review suggested refinements below.",
                ),
            )
        except Exception as e:
            logger.error("Failed to parse Gemini grammar JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI grammar response."
            )

    # =========================================================================
    # AI FEATURE 6: Professional Summary Generator
    # =========================================================================
    @classmethod
    def generate_summary(cls, request: AISummaryGenRequest, resume_text: str) -> AISummaryGenResponse:
        system_instruction = (
            "You are a professional executive resume writer for ResumeZ AI. "
            "Generate 3 distinct, high-impact resume summary options tailored to the target role. "
            "Base every option strictly on the candidate's real experience in their resume. "
            "Do NOT fabricate metrics, companies, or degrees. "
            "Options should span distinct tones: "
            "1. 'Executive / Strategic': Focused on leadership, vision, and organizational value. "
            "2. 'Metrics & Results-Driven': Highlighting tangible impact, efficiency, and scale. "
            "3. 'Concise & Technical': Clean, punchy, keyword-dense for modern engineering roles. "
            "Output valid JSON: "
            "{'target_role': str, 'options': [{'tone': str, 'summary_text': str, 'target_audience': str}]}"
        )

        prompt = f"""
Target Role: {request.target_role or "Senior Professional"}
Years of Experience: {request.years_of_experience or "Based on resume"}
Key Specialties: {', '.join(request.key_specialties) if request.key_specialties else "Extracted from background"}

Candidate Resume:
{resume_text}
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            options = [
                AISummaryOption(
                    tone=item.get("tone", "Professional"),
                    summary_text=item.get("summary_text", ""),
                    target_audience=item.get("target_audience", "Hiring Managers & Recruiters"),
                )
                for item in data.get("options", [])
            ]
            return AISummaryGenResponse(
                target_role=data.get("target_role", request.target_role or "Professional"),
                options=options,
            )
        except Exception as e:
            logger.error("Failed to parse Gemini summary JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI summary response."
            )

    # =========================================================================
    # AI FEATURE 7: Targeted Cover Letter Generator
    # =========================================================================
    @classmethod
    def generate_cover_letter(cls, request: AICoverLetterRequest, resume_text: str) -> AICoverLetterResponse:
        system_instruction = (
            "You are an executive talent advisor for ResumeZ AI. "
            "Generate an authentic, highly tailored cover letter connecting the candidate's verified achievements "
            "directly to the company's job requirements. "
            "Rules:\n"
            "1. Ground all accomplishments in the candidate's resume.\n"
            "2. Do NOT invent fake previous employers or unverified achievements.\n"
            "3. Structure: Subject line, proper Salutation, compelling Opening, 2-3 focused Body paragraphs citing relevant experience, confident Closing, and formal Sign-off.\n"
            "4. Also provide 'full_markdown' representing the complete formatted letter.\n"
            "Output valid JSON: "
            "{'subject_line': str, 'salutation': str, 'opening_paragraph': str, 'body_paragraphs': [str], 'closing_paragraph': str, 'sign_off': str, 'full_markdown': str}"
        )

        prompt = f"""
Company Name: {request.company_name}
Target Job Title: {request.job_title}
Hiring Manager: {request.hiring_manager or "Hiring Team"}
Tone: {request.tone}

Job Description:
{request.job_description}

Candidate Resume:
{resume_text}
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            return AICoverLetterResponse(
                subject_line=data.get("subject_line", f"Application for {request.job_title} - ResumeZ AI"),
                salutation=data.get("salutation", f"Dear Hiring Team at {request.company_name},"),
                opening_paragraph=data.get("opening_paragraph", ""),
                body_paragraphs=data.get("body_paragraphs", []),
                closing_paragraph=data.get("closing_paragraph", ""),
                sign_off=data.get("sign_off", "Sincerely,"),
                full_markdown=data.get("full_markdown", ""),
            )
        except Exception as e:
            logger.error("Failed to parse Gemini cover letter JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI cover letter response."
            )

    # =========================================================================
    # AI FEATURE 8: Job Application Email Generator
    # =========================================================================
    @classmethod
    def generate_job_email(cls, request: AIJobEmailRequest, resume_text: str) -> AIJobEmailResponse:
        system_instruction = (
            "You are a tech careers communication expert for ResumeZ AI. "
            "Draft a professional job application email tailored to the specific context. "
            "Types: 'application' (initial submission), 'follow_up' (status check 1-2 weeks later), "
            "'referral_request' (networking outreach for internal referral), 'thank_you' (post-interview follow-up), "
            "or 'cold_outreach' (direct message to engineering hiring manager). "
            "Include 3 punchy, high-open-rate subject lines, complete email body, and practical etiquette tips. "
            "Output valid JSON: "
            "{'email_type': str, 'subject_lines': [str], 'email_body': str, 'etiquette_tips': [str]}"
        )

        prompt = f"""
Email Type: {request.email_type}
Job Title: {request.job_title}
Company: {request.company_name}
Recipient Name: {request.recipient_name or "Hiring Team / Recruiter"}
Key Hook / Angle: {request.key_hook or "Relevant technical expertise and alignment"}

Candidate Background:
{resume_text[:4000]}
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            return AIJobEmailResponse(
                email_type=data.get("email_type", request.email_type),
                subject_lines=data.get("subject_lines", []),
                email_body=data.get("email_body", ""),
                etiquette_tips=data.get("etiquette_tips", []),
            )
        except Exception as e:
            logger.error("Failed to parse Gemini job email JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI email response."
            )

    # =========================================================================
    # AI FEATURE 9: LinkedIn Profile Optimizer
    # =========================================================================
    @classmethod
    def optimize_linkedin(cls, request: AILinkedInOptimizeRequest, resume_text: str) -> AILinkedInOptimizeResponse:
        system_instruction = (
            "You are a LinkedIn personal branding strategist for ResumeZ AI. "
            "Optimize the candidate's LinkedIn presence for search algorithms and recruiters. "
            "Rules:\n"
            "1. Generate 3-4 high-converting headline options (formula: Role | Niche / Tech Stack | Value Proposition / Impact).\n"
            "2. Generate an engaging 'About' summary with a strong hook, core competencies, highlighted achievements, and call to action.\n"
            "3. Identify 6-10 essential keywords recruiters search for in this target role.\n"
            "4. Provide 3-4 actionable tips for experience bullet framing and featured projects.\n"
            "Output valid JSON: "
            "{'target_role': str, 'headline_options': [str], 'optimized_about': str, 'key_keywords_to_include': [str], 'section_advice': [str]}"
        )

        prompt = f"""
Target Role: {request.target_role}
Current Headline: {request.current_headline or "None"}
Current About: {request.current_about or "None"}

Candidate Resume:
{resume_text}
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            return AILinkedInOptimizeResponse(
                target_role=data.get("target_role", request.target_role),
                headline_options=data.get("headline_options", []),
                optimized_about=data.get("optimized_about", ""),
                key_keywords_to_include=data.get("key_keywords_to_include", []),
                section_advice=data.get("section_advice", []),
            )
        except Exception as e:
            logger.error("Failed to parse Gemini LinkedIn JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI LinkedIn response."
            )

    # =========================================================================
    # AI FEATURE 10: Professional Bio Generator
    # =========================================================================
    @classmethod
    def generate_bio(cls, request: AIBioGenRequest) -> AIBioGenResponse:
        system_instruction = (
            "You are a professional biographer and communications advisor for ResumeZ AI. "
            "Craft professional bios tailored to different career media: "
            "1. 'Executive Summary': Concise 2-paragraph overview for proposals and board/leadership decks. "
            "2. 'Speaker / Conference Bio': Engaging 100-150 word bio highlighting expertise, passions, and background. "
            "3. 'Short / Social (X & GitHub)': Ultra-punchy 1-2 sentence profile under 280 characters. "
            "4. 'Personal Website / Portfolio': Warm, professional narrative in the requested perspective. "
            "Respect the requested perspective: 'first_person' (I / my) or 'third_person' (he/she/they or candidate name). "
            "Output valid JSON: "
            "{'full_name': str, 'bios': [{'context': str, 'bio_text': str, 'character_count': int}]}"
        )

        prompt = f"""
Full Name: {request.full_name}
Current Role: {request.current_role}
Perspective: {request.perspective}
Background Highlights:
{request.background_highlights}
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            bios = [
                AIBioOption(
                    context=item.get("context", "General"),
                    bio_text=item.get("bio_text", ""),
                    character_count=len(item.get("bio_text", "")),
                )
                for item in data.get("bios", [])
            ]
            return AIBioGenResponse(
                full_name=data.get("full_name", request.full_name),
                bios=bios,
            )
        except Exception as e:
            logger.error("Failed to parse Gemini bio JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI bio response."
            )

    # =========================================================================
    # AI FEATURE 11: AI Resume Bullet Improver (Action Verbs & Impact)
    # =========================================================================
    @classmethod
    def improve_bullet(cls, request: AIImproveBulletRequest) -> AIImproveBulletResponse:
        system_instruction = (
            "You are a resume bullet optimization specialist for ResumeZ AI. "
            "Transform weak, passive, or task-oriented bullets into powerful, high-impact achievements. "
            "Strict rules:\n"
            "1. Apply the Google XYZ formula: 'Accomplished [X], as measured by [Y], by doing [Z]'.\n"
            "2. Use compelling, precise action verbs (e.g. Architected, Spearheaded, Accelerated, Orchestrated, Streamlined).\n"
            "3. NEVER invent fake numbers or false achievements.\n"
            "4. Provide 3 distinct variants: 'High-Impact / Action-Oriented', 'Leadership & Ownership', and 'Technical Depth'.\n"
            "Output valid JSON: "
            "{'strengths_assessment': str, 'weaknesses_assessment': str, 'improved_versions': [{'style': str, 'text': str, 'action_verb_used': str, 'impact_rationale': str}]}"
        )

        prompt = f"""
Original Bullet:
{request.bullet_text}

Target Role: {request.target_role or "Engineering / Professional"}
Domain / Industry: {request.industry_or_domain or "Technology"}
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            versions = [
                AIBulletVersion(
                    style=item.get("style", "Enhanced"),
                    text=item.get("text", ""),
                    action_verb_used=item.get("action_verb_used", ""),
                    impact_rationale=item.get("impact_rationale", ""),
                )
                for item in data.get("improved_versions", [])
            ]
            return AIImproveBulletResponse(
                original_bullet=request.bullet_text,
                strengths_assessment=data.get("strengths_assessment", "Clear baseline intent."),
                weaknesses_assessment=data.get("weaknesses_assessment", "Lacks active power verbs and quantifiable outcome framing."),
                improved_versions=versions,
            )
        except Exception as e:
            logger.error("Failed to parse Gemini bullet improvement JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI bullet response."
            )

    # =========================================================================
    # AI FEATURE 12: Interview Practice Answer Feedback
    # =========================================================================
    @classmethod
    def give_interview_feedback(cls, request: AIInterviewFeedbackRequest) -> AIInterviewFeedbackResponse:
        system_instruction = (
            "You are a senior tech hiring manager and interview coach for ResumeZ AI. "
            "Evaluate candidate practice answers objectively against industry interview standards (e.g. STAR method). "
            "Score the response 1 to 10 based on structure, technical depth, clarity, and outcome communication. "
            "Highlight genuine strengths, identify areas for improvement and missing critical points, "
            "and craft an exemplary model answer. "
            "Output valid JSON: "
            "{'score_out_of_10': int, 'strengths': [str], 'areas_for_improvement': [str], 'missing_points': [str], 'improved_model_answer': str}"
        )

        prompt = f"""
Interview Question:
{request.question}

Candidate's Answer:
{request.user_answer}

Target Role: {request.target_role or "Software Engineer"}
Question Type: {request.interview_type}
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            return AIInterviewFeedbackResponse(
                score_out_of_10=int(data.get("score_out_of_10", 7)),
                strengths=data.get("strengths", []),
                areas_for_improvement=data.get("areas_for_improvement", []),
                missing_points=data.get("missing_points", []),
                improved_model_answer=data.get("improved_model_answer", ""),
            )
        except Exception as e:
            logger.error("Failed to parse Gemini interview feedback JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI interview feedback."
            )

    # =========================================================================
    # AI FEATURE 13: Resume-Based Interview Questions
    # =========================================================================
    @classmethod
    def generate_resume_interview_questions(
        cls, request: AIResumeQuestionsRequest, resume_text: str
    ) -> AIResumeQuestionsResponse:
        system_instruction = (
            "You are a technical interviewer for premier technology companies. "
            "Analyze the candidate's actual resume projects and experience. "
            "Generate 5 to 7 specific, realistic technical and behavioral interview questions "
            "derived directly from the technologies, projects, and architecture mentioned in their resume. "
            "For each question, cite the specific resume context and explain what the interviewer is evaluating. "
            "Output valid JSON: "
            "{'target_role': str, 'questions': [{'id': str, 'category': str, 'question': str, 'context_from_resume': str, 'what_interviewer_looks_for': str}]}"
        )

        prompt = f"""
Target Role: {request.target_role or "Software Engineer"}
Difficulty Level: {request.difficulty}

Candidate Resume:
{resume_text}
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            questions = [
                AIInterviewQuestionItem(
                    id=item.get("id", f"q-{idx}"),
                    category=item.get("category", "Technical Deep-Dive"),
                    question=item.get("question", ""),
                    context_from_resume=item.get("context_from_resume", ""),
                    what_interviewer_looks_for=item.get("what_interviewer_looks_for", ""),
                )
                for idx, item in enumerate(data.get("questions", []), 1)
            ]
            return AIResumeQuestionsResponse(
                target_role=data.get("target_role", request.target_role or "Software Engineer"),
                questions=questions,
            )
        except Exception as e:
            logger.error("Failed to parse Gemini resume questions JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI interview questions."
            )

    # =========================================================================
    # AI FEATURE 14: Career Roadmap & Progression Strategy
    # =========================================================================
    @classmethod
    def generate_career_roadmap(cls, request: AICareerRoadmapRequest) -> AICareerRoadmapResponse:
        system_instruction = (
            "You are a principal engineer and career mentor for ResumeZ AI. "
            "Construct a structured, realistic career roadmap guiding the candidate from their current role/level "
            "to their target role over the specified timeline. "
            "Break the journey down into 3-5 chronological milestone phases. "
            "Each phase must have a focus area, specific technical/system skills to master, "
            "portfolio-worthy project recommendations, and key deliverables. "
            "Output valid JSON: "
            "{'target_role': str, 'executive_strategy': str, 'milestones': [{'month': int, 'phase_title': str, 'focus_area': str, 'skills_to_acquire': [str], 'recommended_projects': [str], 'key_deliverables': [str]}], 'recommended_certifications': [str]}"
        )

        prompt = f"""
Current Role: {request.current_role}
Current Level: {request.current_level}
Target Role: {request.target_role}
Timeline: {request.target_timeline_months} months
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            data = json.loads(raw_json)
            milestones = [
                RoadmapMilestone(
                    month=item.get("month", idx + 1),
                    phase_title=item.get("phase_title", f"Phase {idx + 1}"),
                    focus_area=item.get("focus_area", ""),
                    skills_to_acquire=item.get("skills_to_acquire", []),
                    recommended_projects=item.get("recommended_projects", []),
                    key_deliverables=item.get("key_deliverables", []),
                )
                for idx, item in enumerate(data.get("milestones", []))
            ]
            return AICareerRoadmapResponse(
                target_role=data.get("target_role", request.target_role),
                executive_strategy=data.get(
                    "executive_strategy",
                    "A disciplined step-by-step engineering progression strategy.",
                ),
                milestones=milestones,
                recommended_certifications=data.get("recommended_certifications", []),
            )
        except Exception as e:
            logger.error("Failed to parse Gemini roadmap JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to validate structured AI roadmap response."
            )

    # =========================================================================
    # AI FEATURE 15: Document Resume Parser to Structured JSON
    # =========================================================================
    @classmethod
    def parse_resume_to_json(cls, extracted_text: str) -> dict[str, Any]:
        system_instruction = (
            "You are an AI resume parsing engine for ResumeZ AI. "
            "Parse the raw text extracted from a candidate's resume into a structured JSON schema. "
            "Ensure the output exactly matches: "
            "{"
            "'personal': {'fullName': str, 'headline': str, 'email': str, 'phone': str, 'location': str, 'website': str, 'linkedin': str, 'github': str}, "
            "'summary': str, "
            "'experience': [{'id': str, 'title': str, 'company': str, 'location': str, 'startDate': str, 'endDate': str, 'description': str}], "
            "'education': [{'id': str, 'degree': str, 'field': str, 'school': str, 'location': str, 'graduationDate': str, 'gpa': str}], "
            "'skills': [{'id': str, 'category': str, 'items': str}], "
            "'projects': [{'id': str, 'name': str, 'role': str, 'link': str, 'techStack': str, 'description': str}]"
            "} "
            "If a field is missing, use empty string '' or empty list []. "
            "Generate unique IDs for array items (e.g. 'exp-1', 'edu-1', 'skill-1', 'proj-1'). "
            "Do NOT hallucinate facts; only extract what is in the document text."
        )

        prompt = f"""
Parse the following extracted resume text into structured ResumeZ JSON:

--- EXTRACTED RESUME TEXT ---
{extracted_text[:30000]}
"""
        raw_json = cls._execute_prompt(prompt, system_instruction)
        try:
            parsed = json.loads(raw_json)
            # Ensure required top-level keys exist
            return {
                "personal": parsed.get("personal", {}),
                "summary": parsed.get("summary", ""),
                "experience": parsed.get("experience", []),
                "education": parsed.get("education", []),
                "skills": parsed.get("skills", []),
                "projects": parsed.get("projects", []),
            }
        except Exception as e:
            logger.error("Failed to parse Gemini resume JSON: %s", e)
            raise HTTPException(
                status_code=502, detail="Failed to parse resume into structured JSON format."
            )

