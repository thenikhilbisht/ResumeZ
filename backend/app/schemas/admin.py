from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class AdminLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=256)


class AdminTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str = "admin"
    email: str


class AdminProfileResponse(BaseModel):
    email: str
    role: str = "admin"


class AdminUserItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    is_active: bool
    created_at: datetime
    resumes_count: int = 0


class AdminUsersResponse(BaseModel):
    items: list[AdminUserItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminOverviewStats(BaseModel):
    total_users: int
    total_resumes: int
    recent_registrations_7d: int
    recent_registrations_30d: int
    database_connected: bool
    database_latency_ms: float | None = None
    backend_health: dict


class AdminSystemStatus(BaseModel):
    database_connected: bool
    database_latency_ms: float | None = None
    database_dialect: str
    backend_service: str
    backend_version: str
    environment: str
    uptime_seconds: float
    server_time: datetime
    gemini_configured: bool
    github_configured: bool
