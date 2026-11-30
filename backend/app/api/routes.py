import copy
from fastapi.security import OAuth2PasswordRequestForm
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
)
from app.models import Resume, User
from app.schemas.auth import (
    UserRegister,
    UserLogin,
    UserResponse,
    TokenResponse,
)
from app.schemas.resume import (
    ResumeCreate,
    ResumeResponse,
    ResumePublishRequest,
    PublicResumeResponse,
)
from app.schemas.responses import (
    HomeResponse,
    HealthResponse,
    InfoResponse,
    ResumeRequest,
)
from app.schemas.analysis import ATSScoreRequest, ATSAnalysisResponse
from app.schemas.ai import (
    AIStatusResponse,
    AIConnectionTestResponse,
    AIResumeImprovementsRequest,
    AIResumeImprovementsResponse,
    AIRewriteRequest,
    AIRewriteResponse,
    AIJobFitRequest,
    AIJobFitResponse,
    AIQuantifyBulletRequest,
    AIQuantifyBulletResponse,
    AIGrammarCheckRequest,
    AIGrammarCheckResponse,
    AISummaryGenRequest,
    AISummaryGenResponse,
    AICoverLetterRequest,
    AICoverLetterResponse,
    AIJobEmailRequest,
    AIJobEmailResponse,
    AILinkedInOptimizeRequest,
    AILinkedInOptimizeResponse,
    AIBioGenRequest,
    AIBioGenResponse,
    AIImproveBulletRequest,
    AIImproveBulletResponse,
    AIInterviewFeedbackRequest,
    AIInterviewFeedbackResponse,
    AIResumeQuestionsRequest,
    AIResumeQuestionsResponse,
    AICareerRoadmapRequest,
    AICareerRoadmapResponse,
)
from app.schemas.utilities import (
    PercentageCalcRequest,
    PercentageCalcResponse,
    SalaryConvertRequest,
    SalaryConvertResponse,
    EmailExtractorResponse,
    SafeUrlRequest,
    SafeUrlResponse,
)
import re
import secrets
import time
from app.services.document_parser import DocumentParser
from app.services.ats_analyzer import ATSAnalyzer
from app.services.gemini_service import GeminiAIService
from app.services.utilities_service import utilities_service
from app.services.ats_analyzer import ATSAnalyzer
from app.services.gemini_service import GeminiAIService
from app.schemas.github import (
    GitHubAnalyzeRequest,
    GitHubAnalysisResponse,
    GitHubRateLimitResponse,
)
from app.services.github_service import (
    github_service,
    GitHubUserNotFoundError,
    GitHubRateLimitExceededError,
    GitHubAPIError,
)
from app.schemas.interview_prep import (
    CurriculumResponse,
    PersonalizedRecommendation,
    PlannerConfigRequest,
    ProblemProgressUpdate,
    InterviewProgressResponse,
)
from app.services.interview_prep_service import interview_prep_service

router = APIRouter()


# --------------------------------------------------
# Home and system information
# --------------------------------------------------

@router.get("/", response_model=HomeResponse)
def home():
    return {
        "message": "Welcome to ResumeZ AI",
        "status": "running",
    }


@router.get(
    f"{settings.api_v1_prefix}/health",
    response_model=HealthResponse,
)
def health_check():
    return {
        "status": "healthy",
        "service": "resumez-ai-backend",
        "environment": settings.environment,
    }


@router.get(
    f"{settings.api_v1_prefix}/info",
    response_model=InfoResponse,
)
def api_info():
    return {
        "project": "ResumeZ AI",
        "backend": "FastAPI",
        "version": settings.app_version,
        "features": [
            "Resume Builder",
            "AI Resume Improvement",
            "Resume Analysis",
            "PDF Export",
        ],
    }


@router.post("/api/v1/validation-demo")
def validate_resume_request(payload: ResumeRequest):
    return {
        "message": "Request validated successfully",
        "full_name": payload.full_name,
        "target_role": payload.target_role,
        "skills_count": len(payload.skills),
    }


@router.get("/db-check")
def database_check(db: Session = Depends(get_db)):
    result = db.execute(text("SELECT 1")).scalar_one()

    return {
        "database_connected": result == 1,
        "message": "Database query successful",
    }


# --------------------------------------------------
# Protected resume endpoints
# --------------------------------------------------

@router.post(
    f"{settings.api_v1_prefix}/resumes",
    response_model=ResumeResponse,
    status_code=201,
)
def create_resume(
    payload: ResumeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resume = Resume(
        user_id=current_user.id,
        title=payload.title,
        target_job=payload.target_job,
        resume_data=payload.resume_data,
    )

    db.add(resume)
    db.commit()
    db.refresh(resume)

    return resume


@router.get(
    f"{settings.api_v1_prefix}/resumes",
    response_model=list[ResumeResponse],
)
def list_resumes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.id.desc())
        .all()
    )


@router.get(
    f"{settings.api_v1_prefix}/resumes/{'{'}resume_id{'}'}",
    response_model=ResumeResponse,
)
def get_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resume = (
        db.query(Resume)
        .filter(
            Resume.id == resume_id,
            Resume.user_id == current_user.id,
        )
        .first()
    )

    if resume is None:
        raise HTTPException(
            status_code=404,
            detail="Resume not found",
        )

    return resume


@router.put(
    f"{settings.api_v1_prefix}/resumes/{'{'}resume_id{'}'}",
    response_model=ResumeResponse,
)
def update_resume(
    resume_id: int,
    payload: ResumeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resume = (
        db.query(Resume)
        .filter(
            Resume.id == resume_id,
            Resume.user_id == current_user.id,
        )
        .first()
    )

    if resume is None:
        raise HTTPException(
            status_code=404,
            detail="Resume not found",
        )

    resume.title = payload.title
    resume.target_job = payload.target_job
    resume.resume_data = payload.resume_data

    db.commit()
    db.refresh(resume)

    return resume


@router.delete(
    f"{settings.api_v1_prefix}/resumes/{'{'}resume_id{'}'}",
)
def delete_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resume = (
        db.query(Resume)
        .filter(
            Resume.id == resume_id,
            Resume.user_id == current_user.id,
        )
        .first()
    )

    if resume is None:
        raise HTTPException(
            status_code=404,
            detail="Resume not found",
        )

    db.delete(resume)
    db.commit()

    return {
        "message": "Resume deleted successfully",
        "resume_id": resume_id,
    }


@router.post(
    f"{settings.api_v1_prefix}/resumes/{'{'}resume_id{'}'}/duplicate",
    response_model=ResumeResponse,
    status_code=201,
)
def duplicate_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    original = (
        db.query(Resume)
        .filter(
            Resume.id == resume_id,
            Resume.user_id == current_user.id,
        )
        .first()
    )

    if original is None:
        raise HTTPException(
            status_code=404,
            detail="Resume not found",
        )

    cloned_data = copy.deepcopy(original.resume_data)
    cloned_title = f"{original.title} (Copy)"
    if len(cloned_title) > 150:
        cloned_title = cloned_title[:143] + " (Copy)"

    duplicate = Resume(
        user_id=current_user.id,
        title=cloned_title,
        target_job=original.target_job,
        resume_data=cloned_data,
    )

    db.add(duplicate)
    db.commit()
    db.refresh(duplicate)

    return duplicate


def _generate_slug(title: str, resume_id: int) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "-", title.lower()).strip("-")
    if not cleaned:
        cleaned = "resume"
    random_suffix = secrets.token_hex(3)
    return f"{cleaned[:40]}-{resume_id}-{random_suffix}"


@router.put(
    f"{settings.api_v1_prefix}/resumes/{{resume_id}}/publish",
    response_model=ResumeResponse,
)
def update_resume_publishing(
    resume_id: int,
    payload: ResumePublishRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Toggles public sharing status and manages the public web slug for a resume.
    Ensures strict ownership verification and privacy controls.
    """
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if resume is None:
        raise HTTPException(status_code=404, detail="Resume not found")

    resume.is_public = payload.is_public

    if payload.is_public:
        if payload.custom_slug and payload.custom_slug.strip():
            slug_cand = payload.custom_slug.strip().lower()
            if not re.match(r"^[a-z0-9_-]{3,80}$", slug_cand):
                raise HTTPException(
                    status_code=400,
                    detail="Public slug may only contain letters, numbers, hyphens, and underscores (3-80 chars).",
                )
            existing = (
                db.query(Resume)
                .filter(Resume.public_slug == slug_cand, Resume.id != resume.id)
                .first()
            )
            if existing:
                raise HTTPException(
                    status_code=409,
                    detail="This public URL slug is already taken. Please choose another.",
                )
            resume.public_slug = slug_cand
        elif not resume.public_slug:
            resume.public_slug = _generate_slug(resume.title, resume.id)

    db.commit()
    db.refresh(resume)
    return resume


@router.get(
    f"{settings.api_v1_prefix}/public/resumes/{{slug}}",
    response_model=PublicResumeResponse,
)
def get_public_resume(
    slug: str,
    db: Session = Depends(get_db),
):
    """
    Publicly accessible endpoint to view a user's explicitly published resume.
    Returns sanitized data only if the owner has enabled is_public.
    """
    resume = (
        db.query(Resume)
        .filter(Resume.public_slug == slug.lower().strip(), Resume.is_public == True)
        .first()
    )
    if resume is None:
        raise HTTPException(
            status_code=404,
            detail="Public resume not found or private access has been restored by the owner.",
        )

    resume.public_view_count = (resume.public_view_count or 0) + 1
    db.commit()

    return {
        "title": resume.title,
        "target_job": resume.target_job,
        "resume_data": resume.resume_data or {},
        "public_slug": resume.public_slug,
        "view_count": resume.public_view_count,
        "updated_at": resume.updated_at,
    }


@router.post(
    f"{settings.api_v1_prefix}/resumes/parse-upload",
)
async def parse_uploaded_resume_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """
    Extracts text from PDF/DOCX and uses Gemini AI to parse contact info,
    summary, work experience, education, skills, and projects into structured JSON.
    """
    GeminiAIService.check_rate_limit(current_user.id)
    extracted = await DocumentParser.validate_and_extract(file)
    parsed_json = GeminiAIService.parse_resume_to_json(extracted["text"])
    return {
        "filename": extracted["filename"],
        "resume_data": parsed_json,
        "word_count": extracted.get("word_count", 0),
    }




# --------------------------------------------------
# User registration
# --------------------------------------------------

@router.post(
    f"{settings.api_v1_prefix}/auth/register",
    response_model=UserResponse,
    status_code=201,
)
def register_user(
    payload: UserRegister,
    db: Session = Depends(get_db),
):
    normalized_email = str(payload.email).lower()

    existing_user = (
        db.query(User)
        .filter(User.email == normalized_email)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        )

    user = User(
        email=normalized_email,
        hashed_password=hash_password(payload.password),
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


# --------------------------------------------------
# User login
# --------------------------------------------------

@router.post(
    f"{settings.api_v1_prefix}/auth/login",
    response_model=TokenResponse,
)
def login_user(
    payload: UserLogin,
    db: Session = Depends(get_db),
):
    normalized_email = str(payload.email).lower()

    user = (
        db.query(User)
        .filter(User.email == normalized_email)
        .first()
    )

    if (
        user is None
        or not user.is_active
        or not verify_password(
            payload.password,
            user.hashed_password,
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(str(user.id))

    return {
        "access_token": token,
        "token_type": "bearer",
    }


# --------------------------------------------------
# OAuth2 login for Swagger Authorize
# --------------------------------------------------

@router.post(
    f"{settings.api_v1_prefix}/auth/token",
    response_model=TokenResponse,
)
def oauth2_login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    normalized_email = form_data.username.strip().lower()

    user = (
        db.query(User)
        .filter(User.email == normalized_email)
        .first()
    )

    if (
        user is None
        or not user.is_active
        or not verify_password(
            form_data.password,
            user.hashed_password,
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return {
        "access_token": create_access_token(str(user.id)),
        "token_type": "bearer",
    }


# --------------------------------------------------
# Current user profile
# --------------------------------------------------

@router.get(
    f"{settings.api_v1_prefix}/auth/me",
    response_model=UserResponse,
)
def get_current_user_profile(
    current_user: User = Depends(get_current_user),
):
    return current_user


# --------------------------------------------------
# Resume Scanner & ATS Analyzer Endpoints
# --------------------------------------------------

def _resume_data_to_text(data: dict) -> str:
    """Helper to convert structured resume_data JSON into readable text for ATS scoring."""
    lines = []
    personal = data.get("personal", {})
    if personal:
        name = personal.get("fullName", "")
        headline = personal.get("headline", "")
        email = personal.get("email", "")
        phone = personal.get("phone", "")
        location = personal.get("location", "")
        links = [
            personal.get("linkedin", ""),
            personal.get("github", ""),
            personal.get("website", ""),
        ]
        lines.append(f"{name} - {headline}")
        contact_line = " | ".join(
            filter(None, [email, phone, location] + [lnk for lnk in links if lnk])
        )
        if contact_line:
            lines.append(contact_line)

    summary = data.get("summary", "")
    if summary and summary.strip():
        lines.append("\nPROFESSIONAL SUMMARY")
        lines.append(summary.strip())

    experience = data.get("experience", [])
    if experience:
        lines.append("\nWORK EXPERIENCE")
        for exp in experience:
            title = exp.get("title", "")
            company = exp.get("company", "")
            loc = exp.get("location", "")
            dates = f"{exp.get('startDate', '')} - {exp.get('endDate', '')}"
            lines.append(f"{title} at {company} ({loc}) | {dates}")
            desc = exp.get("description", "")
            if desc:
                lines.append(desc)

    projects = data.get("projects", [])
    if projects:
        lines.append("\nKEY PROJECTS")
        for p in projects:
            p_name = p.get("name", "")
            role = p.get("role", "")
            tech = p.get("techStack", "")
            lines.append(f"{p_name} | {role} | Tech: {tech}")
            p_desc = p.get("description", "")
            if p_desc:
                lines.append(p_desc)

    education = data.get("education", [])
    if education:
        lines.append("\nEDUCATION")
        for edu in education:
            deg = edu.get("degree", "")
            school = edu.get("school", "")
            field = edu.get("field", "")
            grad = edu.get("graduationDate", "")
            lines.append(f"{deg} in {field} - {school} ({grad})")

    skills = data.get("skills", [])
    if skills:
        lines.append("\nSKILLS & COMPETENCIES")
        for s in skills:
            cat = s.get("category", "Skills")
            items = s.get("items", "")
            lines.append(f"{cat}: {items}")

    return "\n".join(lines)


@router.post(
    f"{settings.api_v1_prefix}/analysis/scan-and-analyze",
    response_model=ATSAnalysisResponse,
)
async def scan_and_analyze_resume_file(
    file: UploadFile = File(...),
    job_description: str | None = Form(default=None),
    current_user: User = Depends(get_current_user),
):
    """
    Accepts an uploaded PDF or DOCX file, validates file size and format,
    extracts text in memory, and performs ATS readiness and keyword analysis.
    """
    extracted = await DocumentParser.validate_and_extract(file)
    analysis = ATSAnalyzer.analyze(extracted["text"], job_description)
    analysis["filename"] = extracted["filename"]
    analysis["resume_text"] = extracted["text"]
    return analysis


@router.post(
    f"{settings.api_v1_prefix}/analysis/score",
    response_model=ATSAnalysisResponse,
)
def analyze_resume_text_or_record(
    payload: ATSScoreRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Evaluates ATS score from either an existing user resume record ID or provided plain text.
    """
    if payload.resume_id:
        resume = (
            db.query(Resume)
            .filter(
                Resume.id == payload.resume_id,
                Resume.user_id == current_user.id,
            )
            .first()
        )
        if resume is None:
            raise HTTPException(status_code=404, detail="Resume record not found.")

        text_content = _resume_data_to_text(resume.resume_data or {})
        if len(text_content.strip()) < 20:
            raise HTTPException(
                status_code=400,
                detail="The selected resume contains insufficient content for ATS evaluation.",
            )
        analysis = ATSAnalyzer.analyze(text_content, payload.job_description)
        analysis["filename"] = resume.title
        analysis["resume_text"] = text_content
        return analysis

    elif payload.resume_text:
        if len(payload.resume_text.strip()) < 20:
            raise HTTPException(
                status_code=400,
                detail="Provided text contains fewer than 20 readable characters.",
            )
        analysis = ATSAnalyzer.analyze(payload.resume_text, payload.job_description)
        analysis["resume_text"] = payload.resume_text
        return analysis

    else:
        raise HTTPException(
            status_code=400,
            detail="Either 'resume_id' or 'resume_text' must be provided.",
        )


def _extract_optional_text_for_ai(
    db: Session,
    user_id: int,
    resume_id: int | None,
    resume_text: str | None,
    fallback_context: str = "",
) -> str:
    """
    Extracts candidate resume text when resume_id or resume_text is provided,
    and falls back to structured prompt context when neither is supplied.
    """
    if resume_id:
        resume = (
            db.query(Resume)
            .filter(Resume.id == resume_id, Resume.user_id == user_id)
            .first()
        )
        if not resume:
            raise HTTPException(status_code=404, detail="Resume record not found.")
        text_content = _resume_data_to_text(resume.resume_data or {})
        if text_content.strip():
            return text_content

    if resume_text and resume_text.strip():
        return resume_text.strip()

    return fallback_context.strip() or "No separate resume provided; rely on the user's supplied role and prompt details."


# --------------------------------------------------
# Gemini AI Assistant Endpoints
# --------------------------------------------------

def _extract_text_for_ai(
    db: Session, user_id: int, resume_id: int | None, resume_text: str | None
) -> str:
    if resume_id:
        resume = (
            db.query(Resume)
            .filter(Resume.id == resume_id, Resume.user_id == user_id)
            .first()
        )
        if not resume:
            raise HTTPException(status_code=404, detail="Resume record not found.")
        text_content = _resume_data_to_text(resume.resume_data or {})
        if len(text_content.strip()) < 20:
            raise HTTPException(
                status_code=400,
                detail="The selected resume contains insufficient content for AI evaluation.",
            )
        return text_content
    elif resume_text:
        if len(resume_text.strip()) < 20:
            raise HTTPException(
                status_code=400,
                detail="Provided text contains fewer than 20 readable characters.",
            )
        return resume_text
    else:
        raise HTTPException(
            status_code=400,
            detail="Either 'resume_id' or 'resume_text' must be provided.",
        )


def _extract_optional_text_for_ai(
    db: Session,
    user_id: int,
    resume_id: int | None,
    resume_text: str | None,
    fallback_context: str = "",
) -> str:
    """
    Extracts candidate resume text when resume_id or resume_text is provided,
    and falls back to structured prompt context when neither is supplied.
    """
    if resume_id:
        resume = (
            db.query(Resume)
            .filter(Resume.id == resume_id, Resume.user_id == user_id)
            .first()
        )
        if not resume:
            raise HTTPException(status_code=404, detail="Resume record not found.")
        text_content = _resume_data_to_text(resume.resume_data or {})
        if text_content.strip():
            return text_content

    if resume_text and resume_text.strip():
        return resume_text.strip()

    return fallback_context.strip() or "No separate resume provided; rely on the user's supplied role and prompt details."


@router.get(
    f"{settings.api_v1_prefix}/ai/status",
    response_model=AIStatusResponse,
)
def get_ai_status():
    """Returns whether Gemini AI is configured and ready."""
    return GeminiAIService.get_status()


@router.get(
    f"{settings.api_v1_prefix}/ai/test-connection",
    response_model=AIConnectionTestResponse,
)
def test_ai_connection(current_user: User = Depends(get_current_user)):
    """Performs a live connectivity check against Gemini API without revealing secrets."""
    return GeminiAIService.test_connection()



@router.post(
    f"{settings.api_v1_prefix}/ai/suggestions",
    response_model=AIResumeImprovementsResponse,
)
def get_ai_resume_suggestions(
    payload: AIResumeImprovementsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Generates grounded resume improvement suggestions using Gemini AI.
    """
    GeminiAIService.check_rate_limit(current_user.id)
    text_content = _extract_text_for_ai(db, current_user.id, payload.resume_id, payload.resume_text)
    return GeminiAIService.generate_resume_improvements(text_content, payload.job_description)


@router.post(
    f"{settings.api_v1_prefix}/ai/rewrite",
    response_model=AIRewriteResponse,
)
def rewrite_resume_section(
    payload: AIRewriteRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Provides grounded rewrites for summaries, bullets, and project descriptions.
    """
    GeminiAIService.check_rate_limit(current_user.id)
    return GeminiAIService.rewrite_section(payload)


@router.post(
    f"{settings.api_v1_prefix}/ai/job-fit",
    response_model=AIJobFitResponse,
)
def explain_job_fit(
    payload: AIJobFitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Generates grounded job-fit explanations comparing resume to target job description.
    """
    GeminiAIService.check_rate_limit(current_user.id)
    text_content = _extract_text_for_ai(db, current_user.id, payload.resume_id, payload.resume_text)
    return GeminiAIService.analyze_job_fit(text_content, payload.job_description)


@router.post(
    f"{settings.api_v1_prefix}/ai/quantify-bullet",
    response_model=AIQuantifyBulletResponse,
)
def quantify_bullet_achievement(
    payload: AIQuantifyBulletRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Synthesizes real metrics if provided by user; otherwise prompts for missing numbers.
    """
    GeminiAIService.check_rate_limit(current_user.id)
    return GeminiAIService.quantify_bullet(payload)


# --------------------------------------------------
# GitHub Profile Analyzer Endpoints (Stage 4)
# --------------------------------------------------

@router.post(
    f"{settings.api_v1_prefix}/github/analyze",
    response_model=GitHubAnalysisResponse,
)
async def analyze_github_profile(
    payload: GitHubAnalyzeRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Fetches real public GitHub profile, repository, language distribution,
    and recent activity data via official GitHub REST API and calculates
    source-backed heuristic portfolio health metrics.
    """
    try:
        return await github_service.analyze_profile(
            username_or_url=payload.username_or_url,
            target_role=payload.target_role,
            user_id=current_user.id,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except GitHubUserNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except GitHubRateLimitExceededError as e:
        raise HTTPException(
            status_code=429,
            detail=e.message,
            headers={"Retry-After": str(max(1, e.reset_timestamp - int(time.time())))},
        )
    except GitHubAPIError as e:
        raise HTTPException(status_code=502, detail=f"GitHub API error: {e.message}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to analyze GitHub profile: {str(e)}")


@router.get(
    f"{settings.api_v1_prefix}/github/rate-limit-status",
    response_model=GitHubRateLimitResponse,
)
async def get_github_rate_limit():
    """Returns the current remaining GitHub API rate limit from GitHub's official endpoint."""
    return await github_service.get_rate_limit_status()


# --------------------------------------------------
# Interview Preparation & DSA Practice Planner Routes
# --------------------------------------------------

@router.get(
    f"{settings.api_v1_prefix}/interview-prep/curriculum",
    response_model=CurriculumResponse,
)
async def get_interview_prep_curriculum(
    current_user: User = Depends(get_current_user),
):
    """
    Returns the curated 14-topic roadmap, engineering justifications ('why it matters'),
    and verified problem bank with credible public company interview tags.
    """
    return interview_prep_service.get_curriculum()


@router.get(
    f"{settings.api_v1_prefix}/interview-prep/questions",
)
async def get_practice_questions(
    current_user: User = Depends(get_current_user),
):
    """
    Returns the complete categorized question library for Aptitude, Logical Reasoning,
    and Data Structures & Algorithms.
    """
    return interview_prep_service.get_practice_questions()


@router.post(
    f"{settings.api_v1_prefix}/interview-prep/recommendations",
    response_model=PersonalizedRecommendation,
)
async def get_interview_prep_recommendations(
    payload: PlannerConfigRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Generates a personalized DSA practice recommendation and weekly milestone roadmap
    based on company, role, level, and hours per week.
    """
    try:
        return interview_prep_service.generate_recommendations(payload)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get(
    f"{settings.api_v1_prefix}/interview-prep/progress",
    response_model=InterviewProgressResponse,
)
async def get_interview_prep_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves the authenticated user's saved practice plan, problem tracking status,
    weak topics, and aggregate progress statistics.
    """
    return interview_prep_service.get_user_progress(db=db, user_id=current_user.id)


@router.post(
    f"{settings.api_v1_prefix}/interview-prep/progress",
    response_model=InterviewProgressResponse,
)
async def save_interview_prep_progress(
    payload: PlannerConfigRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Saves or updates the authenticated user's practice planner configuration and weak topics.
    """
    try:
        return interview_prep_service.save_planner_config(
            db=db,
            user_id=current_user.id,
            config=payload,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put(
    f"{settings.api_v1_prefix}/interview-prep/progress/problem/{{problem_id}}",
    response_model=InterviewProgressResponse,
)
async def update_problem_status(
    problem_id: str,
    payload: ProblemProgressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Updates the solve status ('solved', 'attempted', 'needs_revision', 'not_started')
    and study notes for a specific curated problem.
    """
    try:
        return interview_prep_service.update_problem_progress(
            db=db,
            user_id=current_user.id,
            problem_id=problem_id,
            update=payload,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# --------------------------------------------------
# Advanced AI Writing & Career Preparation Endpoints
# --------------------------------------------------

@router.post(
    f"{settings.api_v1_prefix}/ai/grammar-check",
    response_model=AIGrammarCheckResponse,
)
def grammar_check_and_proofread(
    payload: AIGrammarCheckRequest,
    current_user: User = Depends(get_current_user),
):
    """Identifies grammar, spelling, punctuation, and clarity issues with grounded corrections."""
    GeminiAIService.check_rate_limit(current_user.id)
    return GeminiAIService.check_grammar(payload)


@router.post(
    f"{settings.api_v1_prefix}/ai/summary-generator",
    response_model=AISummaryGenResponse,
)
def generate_resume_summaries(
    payload: AISummaryGenRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generates 3 grounded resume summaries across strategic, metrics-driven, and technical tones."""
    GeminiAIService.check_rate_limit(current_user.id)
    fallback_parts = [
        f"Target Role: {payload.target_role}" if payload.target_role else "",
        f"Years of Experience: {payload.years_of_experience}" if payload.years_of_experience else "",
        f"Key Specialties: {', '.join(payload.key_specialties)}" if payload.key_specialties else "",
    ]
    text_content = _extract_optional_text_for_ai(
        db,
        current_user.id,
        payload.resume_id,
        payload.resume_text,
        fallback_context="\n".join(p for p in fallback_parts if p),
    )
    return GeminiAIService.generate_summary(payload, text_content)


@router.post(
    f"{settings.api_v1_prefix}/ai/cover-letter",
    response_model=AICoverLetterResponse,
)
def generate_targeted_cover_letter(
    payload: AICoverLetterRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generates an authentic, job-specific cover letter linking verified candidate achievements to requirements."""
    GeminiAIService.check_rate_limit(current_user.id)
    fallback_context = (
        f"Applying for {payload.job_title} at {payload.company_name}. "
        f"Tailor the letter to the job description requirements without inventing fake employers."
    )
    text_content = _extract_optional_text_for_ai(
        db,
        current_user.id,
        payload.resume_id,
        payload.resume_text,
        fallback_context=fallback_context,
    )
    return GeminiAIService.generate_cover_letter(payload, text_content)


@router.post(
    f"{settings.api_v1_prefix}/ai/job-email",
    response_model=AIJobEmailResponse,
)
def generate_job_application_email(
    payload: AIJobEmailRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Creates compelling subject lines and professional drafts for applications, follow-ups, and referrals."""
    GeminiAIService.check_rate_limit(current_user.id)
    fallback_parts = [
        f"Target Job Title: {payload.job_title}",
        f"Company: {payload.company_name}",
        f"Key Hook / Angle: {payload.key_hook}" if payload.key_hook else "",
    ]
    text_content = _extract_optional_text_for_ai(
        db,
        current_user.id,
        payload.resume_id,
        payload.resume_text,
        fallback_context="\n".join(p for p in fallback_parts if p),
    )
    return GeminiAIService.generate_job_email(payload, text_content)


@router.post(
    f"{settings.api_v1_prefix}/ai/linkedin-optimize",
    response_model=AILinkedInOptimizeResponse,
)
def optimize_linkedin_profile(
    payload: AILinkedInOptimizeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generates high-converting headlines, an engaging About section, and essential search keywords."""
    GeminiAIService.check_rate_limit(current_user.id)
    fallback_parts = [
        f"Target Role: {payload.target_role}",
        f"Current Headline: {payload.current_headline}" if payload.current_headline else "",
        f"Current About: {payload.current_about}" if payload.current_about else "",
    ]
    text_content = _extract_optional_text_for_ai(
        db,
        current_user.id,
        payload.resume_id,
        payload.resume_text,
        fallback_context="\n".join(p for p in fallback_parts if p),
    )
    return GeminiAIService.optimize_linkedin(payload, text_content)


@router.post(
    f"{settings.api_v1_prefix}/ai/bio-generator",
    response_model=AIBioGenResponse,
)
def generate_professional_bios(
    payload: AIBioGenRequest,
    current_user: User = Depends(get_current_user),
):
    """Crafts executive, speaker, social, and website bios in first- or third-person perspective."""
    GeminiAIService.check_rate_limit(current_user.id)
    return GeminiAIService.generate_bio(payload)


@router.post(
    f"{settings.api_v1_prefix}/ai/improve-bullet",
    response_model=AIImproveBulletResponse,
)
def improve_resume_bullet(
    payload: AIImproveBulletRequest,
    current_user: User = Depends(get_current_user),
):
    """Transforms weak bullets into Google XYZ formula achievements using strong action verbs."""
    GeminiAIService.check_rate_limit(current_user.id)
    return GeminiAIService.improve_bullet(payload)


@router.post(
    f"{settings.api_v1_prefix}/interview-prep/feedback",
    response_model=AIInterviewFeedbackResponse,
)
def get_interview_answer_feedback(
    payload: AIInterviewFeedbackRequest,
    current_user: User = Depends(get_current_user),
):
    """Evaluates candidate interview practice answers with structured scores, feedback, and model answers."""
    GeminiAIService.check_rate_limit(current_user.id)
    return GeminiAIService.give_interview_feedback(payload)


@router.post(
    f"{settings.api_v1_prefix}/interview-prep/resume-questions",
    response_model=AIResumeQuestionsResponse,
)
def generate_resume_interview_questions(
    payload: AIResumeQuestionsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generates authentic technical and behavioral interview questions derived from the user's actual resume."""
    GeminiAIService.check_rate_limit(current_user.id)
    text_content = _extract_text_for_ai(db, current_user.id, payload.resume_id, payload.resume_text)
    return GeminiAIService.generate_resume_interview_questions(payload, text_content)


@router.post(
    f"{settings.api_v1_prefix}/career/roadmap",
    response_model=AICareerRoadmapResponse,
)
def generate_career_progression_roadmap(
    payload: AICareerRoadmapRequest,
    current_user: User = Depends(get_current_user),
):
    """Constructs a phased engineering career milestone progression roadmap."""
    GeminiAIService.check_rate_limit(current_user.id)
    return GeminiAIService.generate_career_roadmap(payload)


# --------------------------------------------------
# Utility Tools Endpoints
# --------------------------------------------------

@router.post(
    f"{settings.api_v1_prefix}/utilities/percentage-calc",
    response_model=PercentageCalcResponse,
)
def calculate_percentages(
    payload: PercentageCalcRequest,
    current_user: User = Depends(get_current_user),
):
    """Calculates percentage changes, completion rates, metric efficiency gains, and GPA conversions."""
    return utilities_service.calculate_percentages(payload)


@router.post(
    f"{settings.api_v1_prefix}/utilities/salary-convert",
    response_model=SalaryConvertResponse,
)
def convert_salary_structure(
    payload: SalaryConvertRequest,
    current_user: User = Depends(get_current_user),
):
    """Converts salary across hourly, daily, weekly, monthly, and annual with overtime and tax context."""
    return utilities_service.convert_salary(payload)


@router.post(
    f"{settings.api_v1_prefix}/utilities/extract-emails",
    response_model=EmailExtractorResponse,
)
def extract_emails_from_text(
    payload: dict,
    current_user: User = Depends(get_current_user),
):
    """Scans provided text and extracts validated RFC-compliant emails with domain frequency analysis."""
    text = payload.get("text", "")
    return utilities_service.extract_emails(text)


@router.post(
    f"{settings.api_v1_prefix}/utilities/extract-emails-file",
    response_model=EmailExtractorResponse,
)
async def extract_emails_from_uploaded_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """Safely extracts text from uploaded PDF or DOCX file entirely in memory and extracts all valid emails."""
    extracted = await DocumentParser.validate_and_extract(file)
    return utilities_service.extract_emails(extracted["text"], filename=extracted["filename"])


@router.post(
    f"{settings.api_v1_prefix}/utilities/safe-url",
    response_model=SafeUrlResponse,
)
async def inspect_safe_webpage_url(
    payload: SafeUrlRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Safely inspects a webpage URL with strict SSRF protections:
    blocks private/local IPs, cloud metadata endpoints, validates DNS, and enforces size/timeouts.
    """
    return await utilities_service.inspect_and_capture_url(payload)





