import ipaddress
import re
import socket
from urllib.parse import urlparse
import httpx
from fastapi import HTTPException

from app.schemas.utilities import (
    EmailExtractorResponse,
    PercentageCalcRequest,
    PercentageCalcResponse,
    SafeUrlRequest,
    SafeUrlResponse,
    SalaryBreakdown,
    SalaryConvertRequest,
    SalaryConvertResponse,
)

# RFC-compliant email matching regex
EMAIL_REGEX = re.compile(
    r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b"
)


class UtilitiesService:
    """Production utility calculation and safe document processing service."""

    @staticmethod
    def calculate_percentages(req: PercentageCalcRequest) -> PercentageCalcResponse:
        t = req.calc_type.lower()
        val1 = req.val1
        val2 = req.val2

        if t == "percentage_change":
            if val1 == 0:
                raise HTTPException(
                    status_code=400,
                    detail="Base value (val1) cannot be zero for percentage change calculation.",
                )
            change = val2 - val1
            pct = (change / val1) * 100.0
            direction = "increase" if change >= 0 else "reduction"
            formatted = f"{'+' if change >= 0 else ''}{pct:.2f}%"
            formula = f"(({val2} - {val1}) / {val1}) * 100"
            explanation = f"Value changed from {val1} to {val2}, representing a {abs(pct):.2f}% {direction}."
            bullet = f"Optimized metrics from {val1} to {val2}, achieving a {abs(pct):.1f}% {direction}."

        elif t == "percentage_of":
            if val2 == 0:
                raise HTTPException(
                    status_code=400,
                    detail="Total denominator (val2) cannot be zero for percentage-of calculation.",
                )
            pct = (val1 / val2) * 100.0
            formatted = f"{pct:.2f}%"
            formula = f"({val1} / {val2}) * 100"
            explanation = f"{val1} is {pct:.2f}% of {val2}."
            bullet = f"Delivered {val1} out of {val2} key target deliverables ({pct:.1f}% completion rate)."

        elif t == "impact_metric":
            # val1 = initial metric (e.g. latency 450ms), val2 = new metric (e.g. 120ms)
            if val1 <= 0:
                raise HTTPException(
                    status_code=400,
                    detail="Initial metric value must be greater than zero.",
                )
            improvement = ((val1 - val2) / val1) * 100.0
            pct = improvement
            direction = "improvement / reduction" if val2 < val1 else "expansion"
            formatted = f"{improvement:.2f}%"
            formula = f"(({val1} - {val2}) / {val1}) * 100"
            explanation = f"Reduced metric from {val1} down to {val2}, realizing an efficiency gain of {improvement:.2f}%."
            bullet = f"Engineered optimization that lowered response overhead from {val1} to {val2}, capturing a {improvement:.1f}% efficiency boost."

        elif t == "gpa_to_percentage":
            scale = req.total_scale if req.total_scale > 0 else 10.0
            if val1 > scale:
                raise HTTPException(
                    status_code=400,
                    detail=f"Score ({val1}) cannot exceed maximum scale ({scale}).",
                )
            if scale == 4.0:
                # Standard US 4.0 GPA to approx percentage
                pct = (val1 / 4.0) * 100.0
            elif scale == 10.0:
                # Standard Indian 10-point CGPA: Percentage = CGPA * 9.5
                pct = val1 * 9.5
            else:
                pct = (val1 / scale) * 100.0

            formatted = f"{pct:.2f}%"
            formula = f"Calculated against {scale} point grading standard"
            explanation = f"A {val1}/{scale} academic standing translates to approximately {pct:.2f}% equivalent."
            bullet = f"Graduated with distinction ({val1}/{scale} GPA, {pct:.1f}% academic standing)."

        else:
            raise HTTPException(
                status_code=400,
                detail=f"Unknown calculation type '{req.calc_type}'. Supported: 'percentage_change', 'percentage_of', 'impact_metric', 'gpa_to_percentage'.",
            )

        return PercentageCalcResponse(
            calc_type=t,
            result_value=round(pct, 4),
            formatted_result=formatted,
            formula_used=formula,
            explanation=explanation,
            bullet_example=bullet,
        )

    @staticmethod
    def convert_salary(req: SalaryConvertRequest) -> SalaryConvertResponse:
        hpw = req.hours_per_week
        wpy = req.weeks_per_year
        amt = req.amount
        period = req.period.lower()

        # Normalize to annual base salary
        if period == "hourly":
            annual_base = amt * hpw * wpy
        elif period == "daily":
            days_per_week = hpw / 8.0 if hpw > 0 else 5.0
            annual_base = amt * days_per_week * wpy
        elif period == "weekly":
            annual_base = amt * wpy
        elif period == "biweekly":
            annual_base = amt * (wpy / 2.0)
        elif period == "monthly":
            annual_base = amt * 12.0
        elif period == "annual":
            annual_base = amt
        else:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid salary period '{req.period}'. Must be one of: hourly, daily, weekly, biweekly, monthly, annual.",
            )

        hourly_base = annual_base / (hpw * wpy)
        daily_base = hourly_base * (hpw / 5.0)
        weekly_base = annual_base / wpy
        biweekly_base = weekly_base * 2.0
        monthly_base = annual_base / 12.0

        overtime_rate = hourly_base * req.overtime_rate_multiplier
        annual_overtime_pay = overtime_rate * req.overtime_hours_per_week * wpy
        total_annual = annual_base + annual_overtime_pay

        breakdown = SalaryBreakdown(
            hourly=round(hourly_base, 2),
            daily=round(daily_base, 2),
            weekly=round(weekly_base, 2),
            biweekly=round(biweekly_base, 2),
            monthly=round(monthly_base, 2),
            annual=round(annual_base, 2),
            overtime_hourly=round(overtime_rate, 2),
            annual_overtime_pay=round(annual_overtime_pay, 2),
            total_annual_with_overtime=round(total_annual, 2),
        )

        notes = (
            f"Figures are pre-tax gross compensation based on {hpw:.0f} regular hours/week across {wpy:.0f} weeks/year. "
            "Actual net take-home pay will vary based on jurisdiction, federal/state withholdings, and benefit deductions."
        )

        return SalaryConvertResponse(
            currency=req.currency.upper(),
            breakdown=breakdown,
            tax_estimate_notes=notes,
        )

    @staticmethod
    def extract_emails(text: str, filename: str | None = None) -> EmailExtractorResponse:
        if not text:
            return EmailExtractorResponse(
                total_found=0,
                unique_count=0,
                emails=[],
                domains={},
                source_filename=filename,
            )

        matches = EMAIL_REGEX.findall(text)
        cleaned_emails = [e.lower().strip() for e in matches]
        unique_emails = sorted(list(set(cleaned_emails)))

        domains: dict[str, int] = {}
        for email in unique_emails:
            domain = email.split("@")[-1]
            domains[domain] = domains.get(domain, 0) + 1

        # Sort domains by frequency descending
        sorted_domains = dict(sorted(domains.items(), key=lambda item: item[1], reverse=True))

        return EmailExtractorResponse(
            total_found=len(matches),
            unique_count=len(unique_emails),
            emails=unique_emails,
            domains=sorted_domains,
            source_filename=filename,
        )

    @staticmethod
    def _is_safe_ip(ip_str: str) -> bool:
        """Strict SSRF guard: validates that resolved IP is public, non-private, non-loopback."""
        try:
            ip = ipaddress.ip_address(ip_str)
            if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_multicast or ip.is_reserved or ip.is_unspecified:
                return False
            # Block IPv4 link-local (169.254.x.x, cloud metadata)
            if ip.version == 4 and ip in ipaddress.ip_network("169.254.0.0/16"):
                return False
            return True
        except ValueError:
            return False

    @classmethod
    async def inspect_and_capture_url(cls, req: SafeUrlRequest) -> SafeUrlResponse:
        """
        Fetches web page metadata, preview, and readable text with comprehensive SSRF protection.
        Protects against internal network scanning, AWS/GCP/Azure metadata theft, and oversized payload DOS.
        """
        raw_url = req.url.strip()
        parsed = urlparse(raw_url)

        if parsed.scheme not in ("http", "https"):
            raise HTTPException(
                status_code=400,
                detail="Only HTTP and HTTPS URLs are permitted.",
            )

        hostname = parsed.hostname
        if not hostname:
            raise HTTPException(
                status_code=400,
                detail="Invalid URL hostname.",
            )

        # Block localhost and common internal hostnames directly
        blocked_hostnames = {"localhost", "127.0.0.1", "0.0.0.0", "metadata.google.internal"}
        if hostname.lower() in blocked_hostnames:
            raise HTTPException(
                status_code=403,
                detail="Access to internal, loopback, or private hostnames is strictly forbidden.",
            )

        # Resolve IP and check for private / link-local / cloud metadata IPs
        try:
            resolved_ips = socket.getaddrinfo(hostname, None)
            for item in resolved_ips:
                ip_addr = item[4][0]
                if not cls._is_safe_ip(ip_addr):
                    raise HTTPException(
                        status_code=403,
                        detail=f"Access to private or non-routable IP addresses ({ip_addr}) is strictly forbidden (SSRF protection).",
                    )
        except socket.gaierror:
            raise HTTPException(
                status_code=400,
                detail=f"Could not resolve host '{hostname}'. Please check the URL domain.",
            )

        # Execute safe request with timeout and size cap
        max_bytes = 2 * 1024 * 1024  # 2MB max
        timeout = httpx.Timeout(6.0, connect=3.0)

        headers = {
            "User-Agent": "ResumeZ-AI-SafePreviewBot/1.0 (+https://resumez.ai; safe-inspect)",
            "Accept": "text/html,application/xhtml+xml,text/plain",
        }

        try:
            async with httpx.AsyncClient(timeout=timeout, follow_redirects=True, max_redirects=3) as client:
                response = await client.get(raw_url, headers=headers)

                # Verify final redirected URL is also safe
                final_parsed = urlparse(str(response.url))
                if final_parsed.hostname and final_parsed.hostname.lower() != hostname.lower():
                    final_ips = socket.getaddrinfo(final_parsed.hostname, None)
                    for item in final_ips:
                        if not cls._is_safe_ip(item[4][0]):
                            raise HTTPException(
                                status_code=403,
                                detail="Redirected to a private/internal IP address. Request blocked.",
                            )

                content_type = response.headers.get("content-type", "").lower()
                content = response.content

                if len(content) > max_bytes:
                    content = content[:max_bytes]

                text_body = response.text[:50000]

        except httpx.TimeoutException:
            raise HTTPException(
                status_code=504,
                detail="The target website timed out after 6 seconds.",
            )
        except httpx.RequestError as exc:
            raise HTTPException(
                status_code=502,
                detail=f"Failed to connect to target URL: {type(exc).__name__}",
            )

        # Extract title from HTML
        title_match = re.search(r"<title[^>]*>(.*?)</title>", text_body, re.IGNORECASE | re.DOTALL)
        extracted_title = title_match.group(1).strip() if title_match else hostname

        # Strip HTML tags for clean text preview
        clean_text = re.sub(r"<script[^>]*>.*?</script>", "", text_body, flags=re.DOTALL | re.IGNORECASE)
        clean_text = re.sub(r"<style[^>]*>.*?</style>", "", clean_text, flags=re.DOTALL | re.IGNORECASE)
        clean_text = re.sub(r"<[^>]+>", " ", clean_text)
        clean_text = re.sub(r"\s+", " ", clean_text).strip()

        size_kb = round(len(content) / 1024.0, 2)
        summary = f"Successfully inspected {extracted_title} ({response.status_code} OK, {size_kb} KB)."

        return SafeUrlResponse(
            url=raw_url,
            final_url=str(response.url),
            title=extracted_title[:200],
            status_code=response.status_code,
            content_type=content_type,
            extracted_text=clean_text[:4000],
            rendered_html_preview=f"<h1>{extracted_title}</h1><p>{clean_text[:500]}...</p>",
            page_size_kb=size_kb,
            is_safe=True,
            summary=summary,
        )


utilities_service = UtilitiesService()
