from typing import Any
from pydantic import BaseModel, Field


class ATSScoreRequest(BaseModel):
    resume_text: str | None = Field(default=None, max_length=50000)
    resume_id: int | None = None
    job_description: str | None = Field(default=None, max_length=20000)


class KeywordMatch(BaseModel):
    term: str
    count: int
    evidence: str


class MissingKeyword(BaseModel):
    term: str
    category: str


class SuggestionItem(BaseModel):
    id: str
    priority: str
    category: str
    message: str


class BulletExample(BaseModel):
    context: str
    before: str
    after: str
    rationale: str


class ATSAnalysisResponse(BaseModel):
    overall_score: int
    rating: str
    disclaimer: str
    categories: dict[str, Any]
    matched_keywords: list[KeywordMatch] = Field(default_factory=list)
    missing_keywords: list[MissingKeyword] = Field(default_factory=list)
    suggestions: list[SuggestionItem] = Field(default_factory=list)
    examples: list[BulletExample] = Field(default_factory=list)
    summary_metrics: dict[str, Any]
    filename: str | None = None
    resume_text: str | None = None
