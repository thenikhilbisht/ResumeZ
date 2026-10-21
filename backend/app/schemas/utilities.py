from typing import Any
from pydantic import BaseModel, Field, HttpUrl


class PercentageCalcRequest(BaseModel):
    calc_type: str = Field(
        default="percentage_change",
        description="One of: 'percentage_change', 'percentage_of', 'impact_metric', 'gpa_to_percentage'",
    )
    val1: float = Field(..., description="First value or base value")
    val2: float = Field(default=0.0, description="Second value or target value")
    total_scale: float = Field(default=100.0, description="Total scale, e.g. 4.0 or 10.0 for GPA")


class PercentageCalcResponse(BaseModel):
    calc_type: str
    result_value: float
    formatted_result: str
    formula_used: str
    explanation: str
    bullet_example: str | None = None


class SalaryConvertRequest(BaseModel):
    amount: float = Field(..., gt=0, description="Base earnings amount")
    period: str = Field(
        default="annual",
        description="One of: 'hourly', 'daily', 'weekly', 'biweekly', 'monthly', 'annual'",
    )
    hours_per_week: float = Field(default=40.0, gt=0, le=168)
    weeks_per_year: float = Field(default=52.0, gt=0, le=52)
    overtime_hours_per_week: float = Field(default=0.0, ge=0)
    overtime_rate_multiplier: float = Field(default=1.5, ge=1.0)
    currency: str = Field(default="USD", max_length=10)


class SalaryBreakdown(BaseModel):
    hourly: float
    daily: float
    weekly: float
    biweekly: float
    monthly: float
    annual: float
    overtime_hourly: float
    annual_overtime_pay: float
    total_annual_with_overtime: float


class SalaryConvertResponse(BaseModel):
    currency: str
    breakdown: SalaryBreakdown
    tax_estimate_notes: str


class EmailExtractorRequest(BaseModel):
    text: str | None = Field(default=None, max_length=500000)


class EmailExtractorResponse(BaseModel):
    total_found: int
    unique_count: int
    emails: list[str]
    domains: dict[str, int]
    source_filename: str | None = None


class SafeUrlRequest(BaseModel):
    url: str = Field(..., min_length=10, max_length=2000, description="Target webpage URL")
    render_mode: str = Field(
        default="pdf_readable",
        description="One of: 'pdf_readable', 'screenshot_preview', 'text_extract'",
    )


class SafeUrlResponse(BaseModel):
    url: str
    final_url: str
    title: str
    status_code: int
    content_type: str
    extracted_text: str | None = None
    rendered_html_preview: str | None = None
    page_size_kb: float
    is_safe: bool
    summary: str | None = None
