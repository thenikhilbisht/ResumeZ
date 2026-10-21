import math
import time
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.core.config import settings
from app.core.database import engine, get_db
from app.core.security import (
    admin_rate_limiter,
    create_admin_access_token,
    token_revocation_store,
    verify_admin_credentials,
)
from app.models import Resume, User
from app.schemas.admin import (
    AdminLoginRequest,
    AdminOverviewStats,
    AdminProfileResponse,
    AdminSystemStatus,
    AdminTokenResponse,
    AdminUserItem,
    AdminUsersResponse,
)

admin_router = APIRouter(prefix="/admin", tags=["admin"])

SERVER_START_TIME = time.time()


# ---------------------------------------------------------------------------
# Admin Authentication Endpoints
# ---------------------------------------------------------------------------
@admin_router.post(
    "/auth/login",
    response_model=AdminTokenResponse,
    summary="Private administrator login",
)
def admin_login(
    payload: AdminLoginRequest,
    request: Request,
):
    """
    Authenticate administrator credentials.
    Protected by rate limiting against brute-force attacks.
    """
    client_ip = (
        request.client.host
        if request.client and request.client.host
        else "unknown"
    )
    normalized_email = payload.email.strip().lower()
    rate_key = f"{client_ip}:{normalized_email}"

    # 1. Enforce rate limiting / brute-force protection
    is_limited, retry_after = admin_rate_limiter.is_rate_limited(rate_key)
    if is_limited:
        raise HTTPException(
            status_code=429,
            detail=f"Too many failed login attempts. Please try again after {retry_after} seconds.",
            headers={"Retry-After": str(retry_after)},
        )

    # 2. Verify administrator credentials
    is_valid, error_code = verify_admin_credentials(
        normalized_email,
        payload.password,
    )

    if error_code == "NOT_CONFIGURED":
        # Fail securely: do not expose internal details
        raise HTTPException(
            status_code=503,
            detail="Administrator access is unconfigured on this server.",
        )

    if not is_valid:
        admin_rate_limiter.record_failure(rate_key)
        raise HTTPException(
            status_code=401,
            detail="Invalid administrator email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # 3. Successful login: clear failure tracking and issue admin token
    admin_rate_limiter.record_success(rate_key)
    token = create_admin_access_token(normalized_email)

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": "admin",
        "email": normalized_email,
    }


@admin_router.post(
    "/auth/logout",
    summary="Admin logout and token revocation",
)
def admin_logout(
    current_admin: dict = Depends(get_current_admin),
):
    """
    Revoke administrator token to immediately invalidate current session.
    """
    token_id = current_admin.get("jti") or current_admin.get("token")
    if token_id:
        token_revocation_store.revoke(token_id)

    return {"message": "Administrator logged out successfully."}


@admin_router.get(
    "/auth/me",
    response_model=AdminProfileResponse,
    summary="Current administrator profile",
)
def admin_profile(
    current_admin: dict = Depends(get_current_admin),
):
    return {
        "email": current_admin["email"],
        "role": current_admin["role"],
    }


# ---------------------------------------------------------------------------
# Admin Dashboard Analytics & Overview (Real Database Data Only)
# ---------------------------------------------------------------------------
@admin_router.get(
    "/stats/overview",
    response_model=AdminOverviewStats,
    summary="Dashboard overview metrics",
)
def get_overview_stats(
    current_admin: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_resumes = db.query(func.count(Resume.id)).scalar() or 0

    now = datetime.now(timezone.utc)
    seven_days_ago = now - timedelta(days=7)
    thirty_days_ago = now - timedelta(days=30)

    recent_7d = (
        db.query(func.count(User.id))
        .filter(User.created_at >= seven_days_ago)
        .scalar()
        or 0
    )
    recent_30d = (
        db.query(func.count(User.id))
        .filter(User.created_at >= thirty_days_ago)
        .scalar()
        or 0
    )

    # Live database connectivity test
    db_connected = False
    db_latency_ms = None
    try:
        t0 = time.perf_counter()
        db.execute(text("SELECT 1")).scalar_one()
        db_latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        db_connected = True
    except Exception:
        db_connected = False

    backend_health = {
        "status": "healthy" if db_connected else "degraded",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "uptime_seconds": round(time.time() - SERVER_START_TIME, 1),
    }

    return {
        "total_users": total_users,
        "total_resumes": total_resumes,
        "recent_registrations_7d": recent_7d,
        "recent_registrations_30d": recent_30d,
        "database_connected": db_connected,
        "database_latency_ms": db_latency_ms,
        "backend_health": backend_health,
    }


# ---------------------------------------------------------------------------
# Admin User Management (Paginated, Searchable, No Password Leaks)
# ---------------------------------------------------------------------------
@admin_router.get(
    "/users",
    response_model=AdminUsersResponse,
    summary="Paginated user management list",
)
def list_users(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    search: str | None = Query(default=None),
    current_admin: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    base_query = db.query(User)

    if search and search.strip():
        cleaned_search = search.strip().lower()
        base_query = base_query.filter(
            func.lower(User.email).contains(cleaned_search)
        )

    total_count = base_query.count()
    total_pages = max(1, math.ceil(total_count / page_size))

    # Efficiently aggregate resumes count per user
    resume_count_subq = (
        db.query(
            Resume.user_id,
            func.count(Resume.id).label("resumes_count"),
        )
        .group_by(Resume.user_id)
        .subquery()
    )

    query = (
        base_query
        .outerjoin(resume_count_subq, User.id == resume_count_subq.c.user_id)
        .add_columns(
            func.coalesce(resume_count_subq.c.resumes_count, 0).label(
                "resumes_count"
            )
        )
        .order_by(User.created_at.desc(), User.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    rows = query.all()

    items = [
        AdminUserItem(
            id=row[0].id,
            email=row[0].email,
            is_active=row[0].is_active,
            created_at=row[0].created_at,
            resumes_count=int(row[1]),
        )
        for row in rows
    ]

    return {
        "items": items,
        "total": total_count,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


# ---------------------------------------------------------------------------
# Admin System Status & Diagnostics
# ---------------------------------------------------------------------------
@admin_router.get(
    "/system/status",
    response_model=AdminSystemStatus,
    summary="System and infrastructure health diagnostics",
)
def get_system_status(
    current_admin: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    db_connected = False
    db_latency_ms = None
    dialect_name = "postgresql"

    try:
        t0 = time.perf_counter()
        db.execute(text("SELECT 1")).scalar_one()
        db_latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        db_connected = True
        if engine is not None:
            dialect_name = engine.dialect.name
    except Exception:
        db_connected = False

    return {
        "database_connected": db_connected,
        "database_latency_ms": db_latency_ms,
        "database_dialect": dialect_name,
        "backend_service": settings.app_name,
        "backend_version": settings.app_version,
        "environment": settings.environment,
        "uptime_seconds": round(time.time() - SERVER_START_TIME, 1),
        "server_time": datetime.now(timezone.utc),
        "gemini_configured": bool(settings.gemini_api_key.get_secret_value().strip()),
        "github_configured": bool(settings.github_token.get_secret_value().strip()),
    }
