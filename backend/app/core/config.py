from pathlib import Path

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    app_name: str = "ResumeZ AI API"
    app_version: str = "1.0.0"
    environment: str = "development"
    api_v1_prefix: str = "/api/v1"
    frontend_origin: str = "http://localhost:3000"
    cors_origins: str = ""

    database_url: str = ""
    # Gemini AI Settings
    gemini_api_key: SecretStr = SecretStr("")
    gemini_model: str = "gemini-3.5-flash-lite"
    gemini_timeout_seconds: float = 20.0
    gemini_max_retries: int = 2
    gemini_rate_limit_per_minute: int = 15

    # Agent Router Settings (Alternative & Fallback AI Provider)
    agent_router_api_key: SecretStr = SecretStr("")
    agent_router_api_keys: str = ""  # Multi-key support (comma-separated list)
    agent_router_base_url: str = "https://agentrouter.org/v1"
    agent_router_model: str = "deepseek-v4-flash"
    agent_router_timeout_seconds: float = 25.0
    agent_router_max_retries: int = 2

    # Global AI Provider Selection: 'auto' (Gemini with Agent Router fallback), 'gemini', or 'agent_router'
    ai_provider: str = "auto"

    jwt_secret_key: SecretStr = SecretStr("")

    # GitHub Profile Analyzer Settings
    github_token: SecretStr = SecretStr("")
    github_cache_ttl_seconds: int = 900
    github_rate_limit_per_minute: int = 15

    # Admin Portal Settings
    admin_email: str = ""
    admin_password_hash: SecretStr = SecretStr("")
    admin_password: SecretStr = SecretStr("")
    admin_session_expire_minutes: int = 60
    admin_rate_limit_max_attempts: int = 5
    admin_rate_limit_window_minutes: int = 15

    @property
    def allowed_origins(self) -> list[str]:
        origins = set()
        is_prod = self.environment.strip().lower() == "production"

        if self.frontend_origin:
            for item in self.frontend_origin.split(","):
                cleaned = item.strip().rstrip("/")
                if cleaned and not (is_prod and cleaned == "http://localhost:3000"):
                    origins.add(cleaned)

        if self.cors_origins:
            for item in self.cors_origins.split(","):
                cleaned = item.strip().rstrip("/")
                if cleaned:
                    origins.add(cleaned)

        if not is_prod:
            origins.add("http://localhost:5173")
            origins.add("http://127.0.0.1:5173")
            origins.add("http://localhost:3000")
            origins.add("http://127.0.0.1:3000")

        return sorted(list(origins))

    @model_validator(mode="after")
    def validate_production_configuration(self) -> "Settings":
        if self.environment.strip().lower() == "production":
            jwt_secret = self.jwt_secret_key.get_secret_value().strip()
            if not jwt_secret:
                raise ValueError("JWT_SECRET_KEY must be configured in production.")
            if len(jwt_secret) < 32:
                raise ValueError("JWT_SECRET_KEY must be at least 32 characters in production.")
            if not self.database_url.strip():
                raise ValueError("DATABASE_URL must be configured in production.")
        return self

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()