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
    agent_router_configured: bool = False
    ai_provider: str = "auto"


# ---------------------------------------------------------------------------
# Admin AI Provider & Key Management Schemas
# ---------------------------------------------------------------------------
class AdminAIKeyItem(BaseModel):
    index: int
    masked_key: str
    is_active: bool


class AdminAIKeysResponse(BaseModel):
    keys: list[AdminAIKeyItem]
    active_provider: str
    model: str
    base_url: str
    total_keys: int


class AdminAddKeyRequest(BaseModel):
    key: str = Field(min_length=5, max_length=512)
    set_as_active: bool = False


class AdminSetActiveKeyRequest(BaseModel):
    index: int = Field(ge=0)


class AdminSetProviderRequest(BaseModel):
    provider: str = Field(pattern="^(auto|gemini|agent_router)$")


class AdminCheckExhaustedRequest(BaseModel):
    key_index: int | None = None


class AdminCheckExhaustedResponse(BaseModel):
    valid: bool
    exhausted: bool
    status: str
    latency_ms: float | None = None
    message: str
    target_model: str | None = None
    details: str | None = None
    masked_key: str | None = None

