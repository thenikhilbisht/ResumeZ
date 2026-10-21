from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ResumeCreate(BaseModel):
    title: str = Field(
        default="Untitled Resume",
        min_length=1,
        max_length=150,
    )
    target_job: str | None = Field(default=None, max_length=150)
    resume_data: dict[str, Any] = Field(default_factory=dict)


class ResumeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    target_job: str | None
    resume_data: dict[str, Any]
    is_public: bool = False
    public_slug: str | None = None
    public_view_count: int = 0
    created_at: datetime
    updated_at: datetime


class ResumePublishRequest(BaseModel):
    is_public: bool
    custom_slug: str | None = Field(default=None, max_length=100)


class PublicResumeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    title: str
    target_job: str | None
    resume_data: dict[str, Any]
    public_slug: str
    view_count: int
    updated_at: datetime

