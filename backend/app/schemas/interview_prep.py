from datetime import datetime
from typing import Any
from pydantic import BaseModel, Field, field_validator


class PlannerConfigRequest(BaseModel):
    company: str = Field(..., min_length=1, max_length=100, description="Target company, e.g. Google, Amazon, TCS")
    target_role: str = Field(..., min_length=1, max_length=100, description="Target role, e.g. SDE I, Backend Engineer")
    experience_level: str = Field(..., description="Experience level: Entry Level, Mid Level, Senior")
    current_dsa_level: str = Field(..., description="Current DSA level: Beginner, Intermediate, Advanced")
    hours_per_week: int = Field(..., ge=1, le=80, description="Available preparation hours per week")
    target_date: str = Field(..., description="Target preparation date (YYYY-MM-DD)")
    weak_topics: list[str] = Field(default_factory=list, description="User-identified weak topics")

    @field_validator("company")
    @classmethod
    def validate_company(cls, v: str) -> str:
        clean = v.strip()
        if not clean:
            raise ValueError("Company name cannot be blank.")
        return clean

    @field_validator("target_role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        clean = v.strip()
        if not clean:
            raise ValueError("Target role cannot be blank.")
        return clean

    @field_validator("target_date")
    @classmethod
    def validate_target_date(cls, v: str) -> str:
        try:
            parsed = datetime.strptime(v.strip(), "%Y-%m-%d").date()
        except ValueError:
            raise ValueError("Target date must be a valid date in YYYY-MM-DD format.")
        
        today = datetime.now().date()
        if parsed <= today:
            raise ValueError("Target preparation date must be in the future.")
        return v.strip()

    @field_validator("experience_level")
    @classmethod
    def validate_exp_level(cls, v: str) -> str:
        allowed = {"entry level", "mid level", "senior", "student", "experienced"}
        if v.strip().lower() not in allowed:
            raise ValueError(f"Invalid experience level. Allowed: Entry Level, Mid Level, Senior.")
        return v.strip().title()

    @field_validator("current_dsa_level")
    @classmethod
    def validate_dsa_level(cls, v: str) -> str:
        allowed = {"beginner", "intermediate", "advanced"}
        if v.strip().lower() not in allowed:
            raise ValueError(f"Invalid DSA level. Allowed: Beginner, Intermediate, Advanced.")
        return v.strip().title()


class ProblemProgressUpdate(BaseModel):
    status: str = Field(..., description="'solved', 'attempted', 'needs_revision', or 'not_started'")
    notes: str | None = Field(default="", max_length=5000, description="User's personal study or complexity notes")
    selected_option: int | None = Field(default=None, description="Selected option index for objective MCQs")
    is_correct: bool | None = Field(default=None, description="Whether the selected option was correct")

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        normalized = v.strip().lower()
        allowed = {"solved", "attempted", "needs_revision", "not_started"}
        if normalized not in allowed:
            raise ValueError(f"Invalid problem status '{v}'. Allowed values: {', '.join(allowed)}")
        return normalized


class DSACuratedProblem(BaseModel):
    id: str
    title: str
    topic: str
    difficulty: str
    summary: str
    source: str
    practice_url: str
    company_tags: list[str] = Field(default_factory=list)
    company_source_notes: str = ""
    is_company_reported: bool = False


class DSATopicDetail(BaseModel):
    slug: str
    name: str
    why_it_matters: str
    real_world_use_case: str
    role_relevance: str
    estimated_study_hours: int
    total_problems: int = 0


class CurriculumResponse(BaseModel):
    topics: list[DSATopicDetail]
    problems: list[DSACuratedProblem]
    credible_sources_notice: str
    disclaimer: str


class WeeklyTaskMilestone(BaseModel):
    week_number: int
    phase_name: str
    focus_topics: list[str]
    target_problems_count: int
    recommended_problem_ids: list[str]
    revision_goal: str


class PersonalizedRecommendation(BaseModel):
    target_company: str
    target_role: str
    experience_level: str
    current_dsa_level: str
    weeks_remaining: int
    total_available_hours: int
    recommended_problems_per_week: int
    suggested_daily_minutes: int
    primary_focus_topics: list[str]
    recommended_difficulty_split: dict[str, int]
    rationale: str
    disclaimer: str
    weekly_milestones: list[WeeklyTaskMilestone]
    revision_strategy: str


class InterviewProgressResponse(BaseModel):
    has_plan: bool
    planner_config: dict[str, Any] | None = None
    problem_status: dict[str, Any] = Field(default_factory=dict)
    weak_topics: list[str] = Field(default_factory=list)
    stats: dict[str, int] = Field(default_factory=dict)
    recommendations: PersonalizedRecommendation | None = None
    updated_at: str | None = None
