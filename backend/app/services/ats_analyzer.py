import re
from typing import Any

# Curated lists of action verbs and common stopwords
ACTION_VERBS = {
    "accelerated", "accomplished", "achieved", "acquired", "adapted", "administered",
    "advanced", "analyzed", "architected", "automated", "boosted", "built", "centralized",
    "championed", "collaborated", "constructed", "coordinated", "created", "decreased",
    "delivered", "deployed", "designed", "developed", "directed", "eliminated",
    "enabled", "engineered", "enhanced", "established", "executed", "expanded",
    "expedited", "fabricated", "facilitated", "formulated", "generated", "guided",
    "implemented", "improved", "increased", "initiated", "innovated", "inspected",
    "instituted", "integrated", "introduced", "invented", "launched", "led",
    "leveraged", "managed", "maximized", "mentored", "migrated", "minimized",
    "modernized", "negotiated", "optimized", "orchestrated", "overhauled", "pioneered",
    "produced", "programmed", "promoted", "reduced", "reengineered", "resolved",
    "restructured", "revamped", "scaled", "simplified", "spearheaded", "standardized",
    "streamlined", "strengthened", "supervised", "surpassed", "transformed", "unified",
    "upgraded", "validated", "yielded",
}

SECTION_PATTERNS = {
    "experience": [
        r"\b(?:work\s+experience|professional\s+experience|employment\s+history|experience|work\s+history)\b"
    ],
    "education": [
        r"\b(?:education|academic\s+background|academic\s+history|qualifications|degrees?)\b"
    ],
    "skills": [
        r"\b(?:skills|technical\s+skills|core\s+competencies|technologies|proficiencies|tools\s+&\s+technologies)\b"
    ],
    "summary": [
        r"\b(?:professional\s+summary|executive\s+summary|summary|profile|about\s+me|career\s+objective|objective)\b"
    ],
    "projects": [
        r"\b(?:projects|key\s+projects|personal\s+projects|technical\s+projects|portfolio)\b"
    ],
}

STOPWORDS = {
    "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are",
    "as", "at", "be", "because", "been", "before", "being", "below", "between", "both", "but",
    "by", "can", "could", "did", "do", "does", "doing", "down", "during", "each", "few", "for",
    "from", "further", "had", "has", "have", "having", "he", "her", "here", "hers", "herself",
    "him", "himself", "his", "how", "i", "if", "in", "into", "is", "it", "its", "itself", "just",
    "me", "more", "most", "my", "myself", "no", "nor", "not", "now", "of", "off", "on", "once",
    "only", "or", "other", "our", "ours", "ourselves", "out", "over", "own", "same", "she",
    "should", "so", "some", "such", "than", "that", "the", "their", "theirs", "them", "themselves",
    "then", "there", "these", "they", "this", "those", "through", "to", "too", "under", "until",
    "up", "very", "was", "we", "were", "what", "when", "where", "which", "while", "who", "whom",
    "why", "with", "would", "you", "your", "yours", "yourself", "yourselves",
    # Common job description noise words
    "responsible", "duties", "including", "include", "candidate", "candidates", "opportunity",
    "role", "team", "work", "working", "requirements", "qualification", "qualifications",
    "skills", "experience", "ability", "strong", "preferred", "plus", "must", "job", "description",
    "company", "looking", "ideal", "join", "help", "years", "degree", "equal", "employment",
}


class ATSAnalyzer:
    """Deterministic, transparent ATS scoring and keyword analysis engine."""

    @classmethod
    def analyze(cls, resume_text: str, job_description: str | None = None) -> dict[str, Any]:
        text_lower = resume_text.lower()

        # 1. Contact Info Analysis (15 pts)
        contact_res = cls._analyze_contact_info(resume_text, text_lower)

        # 2. Section Completeness Analysis (25 pts)
        section_res = cls._analyze_sections(text_lower)

        # 3. Measurable Impact & Action Verbs (25 pts)
        impact_res = cls._analyze_measurable_impact(resume_text, text_lower)

        # 4. Readability & Formatting (15 pts)
        readability_res = cls._analyze_readability(resume_text)

        # 5. Job Relevance & Keywords (20 pts)
        job_res = cls._analyze_job_relevance(text_lower, job_description)

        # Aggregate Overall Score
        total_score = (
            contact_res["score"]
            + section_res["score"]
            + impact_res["score"]
            + readability_res["score"]
            + job_res["score"]
        )
        total_score = max(0, min(100, round(total_score)))

        # Determine qualitative tier
        if total_score >= 85:
            rating = "Excellent ATS Readiness"
        elif total_score >= 70:
            rating = "Good ATS Readiness"
        elif total_score >= 50:
            rating = "Moderate ATS Readiness"
        else:
            rating = "Needs Significant Optimization"

        # Generate prioritized recommendations
        suggestions = cls._generate_suggestions(
            contact_res, section_res, impact_res, readability_res, job_res
        )

        # Generate before / after examples
        examples = cls._generate_bullet_examples(impact_res["metrics_count"])

        return {
            "overall_score": total_score,
            "rating": rating,
            "disclaimer": (
                "This score is calculated using our transparent baseline rubric and deterministic parsing signals. "
                "It is not an official score from any third-party ATS vendor (e.g. Workday, Greenhouse, Lever)."
            ),
            "categories": {
                "contact_info": contact_res,
                "section_completeness": section_res,
                "measurable_achievements": impact_res,
                "readability_formatting": readability_res,
                "job_relevance": job_res,
            },
            "matched_keywords": job_res["matched_keywords"],
            "missing_keywords": job_res["missing_keywords"],
            "suggestions": suggestions,
            "examples": examples,
            "summary_metrics": {
                "word_count": readability_res["word_count"],
                "action_verbs_count": impact_res["verbs_count"],
                "measurable_metrics_count": impact_res["metrics_count"],
                "sections_detected": len(section_res["detected_sections"]),
                "keyword_match_ratio": job_res["match_ratio"],
            },
        }

    @staticmethod
    def _analyze_contact_info(text: str, text_lower: str) -> dict[str, Any]:
        # Regex checks
        email_match = re.search(r"[\w.+-]+@[\w-]+\.[\w.-]+", text)
        phone_match = re.search(
            r"(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}", text
        )
        linkedin_match = re.search(r"linkedin\.com/in/[\w-]+", text_lower)
        github_match = re.search(r"github\.com/[\w-]+", text_lower)
        web_match = re.search(r"https?://(?:www\.)?[\w-]+\.[\w./]+", text_lower)
        location_match = re.search(
            r"\b[A-Z][a-zA-Z\s]+,\s*(?:[A-Z]{2}|[A-Za-z\s]+)\b", text
        )

        score = 0
        checks = []

        if email_match:
            score += 5
            checks.append({"item": "Email Address", "status": "present", "detail": email_match.group(0)})
        else:
            checks.append({"item": "Email Address", "status": "missing", "detail": "Valid email not detected"})

        if phone_match:
            score += 4
            checks.append({"item": "Phone Number", "status": "present", "detail": phone_match.group(0)})
        else:
            checks.append({"item": "Phone Number", "status": "missing", "detail": "Standard phone format not detected"})

        if location_match:
            score += 3
            checks.append({"item": "Location / City", "status": "present", "detail": location_match.group(0)})
        else:
            checks.append({"item": "Location / City", "status": "missing", "detail": "City, State/Country not found"})

        if linkedin_match or github_match or web_match:
            score += 3
            link_found = (
                (linkedin_match and "LinkedIn")
                or (github_match and "GitHub")
                or "Portfolio link"
            )
            checks.append({"item": "Professional Link", "status": "present", "detail": link_found})
        else:
            checks.append({"item": "Professional Link", "status": "missing", "detail": "LinkedIn or GitHub link missing"})

        return {
            "score": score,
            "max_score": 15,
            "percentage": round((score / 15) * 100),
            "rubric_explanation": "Checks for direct contact channels: email (5pts), phone (4pts), location (3pts), and professional links (3pts).",
            "checks": checks,
        }

    @staticmethod
    def _analyze_sections(text_lower: str) -> dict[str, Any]:
        detected = []
        missing = []
        score = 0

        section_weights = {
            "experience": (7, "Work Experience / History"),
            "education": (6, "Education / Academics"),
            "skills": (6, "Skills / Competencies"),
            "summary": (3, "Professional Summary / Profile"),
            "projects": (3, "Key Projects / Portfolio"),
        }

        for sec_key, (weight, label) in section_weights.items():
            patterns = SECTION_PATTERNS[sec_key]
            is_present = any(re.search(pat, text_lower) for pat in patterns)
            if is_present:
                score += weight
                detected.append(label)
            else:
                missing.append(label)

        return {
            "score": score,
            "max_score": 25,
            "percentage": round((score / 25) * 100),
            "rubric_explanation": "Evaluates presence of standard ATS heading conventions: Experience (7pts), Education (6pts), Skills (6pts), Summary (3pts), and Projects (3pts).",
            "detected_sections": detected,
            "missing_sections": missing,
        }

    @staticmethod
    def _analyze_measurable_impact(text: str, text_lower: str) -> dict[str, Any]:
        # 1. Action verbs detection
        tokens = re.findall(r"\b[a-z]{3,}\b", text_lower)
        found_verbs = set(tokens).intersection(ACTION_VERBS)
        verbs_count = len(found_verbs)

        # Action verbs score (max 12 pts): 6+ verbs earns full marks
        verb_score = min(12, round((verbs_count / 6) * 12))

        # 2. Measurable metrics detection (numbers with %, $, or magnitude qualifiers)
        metric_matches = re.findall(
            r"(?:\b\d+%|\$\d+[\d,.]*(?:k|m|b)?|\b\d+x\b|\b\d+\+?\s*(?:k|m|b|million|billion|users|clients|engineers|requests|percent|hours|features|projects|teams)\b|\b(?:reduced|increased|boosted|saved|grew|cut|scaled)\s+(?:\w+\s+){0,3}(?:by\s+)?(?:\$|\d+))",
            text_lower,
        )
        metrics_count = len(metric_matches)

        # Metrics score (max 13 pts): 4+ metrics earns full marks
        metric_score = min(13, round((metrics_count / 4) * 13))

        total_impact_score = verb_score + metric_score

        return {
            "score": total_impact_score,
            "max_score": 25,
            "percentage": round((total_impact_score / 25) * 100),
            "rubric_explanation": "Evaluates impact quantification: metrics/KPIs (13pts) and strong action verbs (12pts).",
            "verbs_count": verbs_count,
            "verbs_sample": sorted(list(found_verbs))[:8],
            "metrics_count": metrics_count,
            "metrics_sample": metric_matches[:5],
        }

    @staticmethod
    def _analyze_readability(text: str) -> dict[str, Any]:
        words = text.split()
        word_count = len(words)

        # Word count scoring (max 6 pts)
        if 350 <= word_count <= 1100:
            wc_score = 6
            wc_feedback = "Optimal length for a standard 1-2 page executive resume."
        elif 180 <= word_count < 350:
            wc_score = 5
            wc_feedback = "Concise and focused; consider expanding on key technical achievements."
        elif 60 <= word_count < 180:
            wc_score = 4
            wc_feedback = "Brief summary; consider expanding with additional project or role depth."
        elif 1100 < word_count <= 1500:
            wc_score = 4
            wc_feedback = "Slightly long; ensure concise phrasing without repetitive filler."
        elif word_count > 1500:
            wc_score = 2
            wc_feedback = "Excessive length (>1500 words). Highly recommended to condense to 1-2 focused pages."
        else:
            wc_score = 2
            wc_feedback = "Very brief document. In danger of being filtered out by automated screeners."

        # Bullet point density (max 5 pts)
        bullet_count = len(re.findall(r"(?:^[•\-\*]|\n\s*[•\-\*]|\d+\.\s)", text))
        if bullet_count >= 4:
            bullet_score = 5
            bullet_feedback = "Good bullet point density for scannability."
        elif bullet_count >= 1:
            bullet_score = 4
            bullet_feedback = "Bullet points detected; maintain structured lists for experience."
        else:
            bullet_score = 1
            bullet_feedback = "Few or no bullet points detected. Large paragraph blocks fail rapid recruiter scans."

        # Sentence / line length balance (max 4 pts)
        lines = [line.strip() for line in text.split("\n") if len(line.strip()) > 30]
        avg_line_words = sum(len(line.split()) for line in lines) / max(1, len(lines))
        if 8 <= avg_line_words <= 26:
            balance_score = 4
            balance_feedback = "Clean bullet length balance."
        else:
            balance_score = 2
            balance_feedback = "Sentences may be too terse or overly complex run-ons."

        total_readability = wc_score + bullet_score + balance_score

        return {
            "score": total_readability,
            "max_score": 15,
            "percentage": round((total_readability / 15) * 100),
            "rubric_explanation": "Measures document length (6pts), bulleted scannability (5pts), and concise sentence density (4pts).",
            "word_count": word_count,
            "bullet_count": bullet_count,
            "feedback": f"{wc_feedback} {bullet_feedback} {balance_feedback}",
        }

    @classmethod
    def _analyze_job_relevance(
        cls, text_lower: str, job_description: str | None
    ) -> dict[str, Any]:
        if not job_description or len(job_description.strip()) < 30:
            # Baseline scoring without job description
            return {
                "score": 14,
                "max_score": 20,
                "percentage": 70,
                "rubric_explanation": "Baseline relevancy. Paste a specific Job Description to unlock precision keyword alignment.",
                "has_job_description": False,
                "matched_keywords": [],
                "missing_keywords": [],
                "match_ratio": 0.0,
            }

        jd_lower = job_description.lower()
        jd_terms = cls._extract_candidate_keywords(jd_lower)

        if not jd_terms:
            return {
                "score": 14,
                "max_score": 20,
                "percentage": 70,
                "rubric_explanation": "Could not identify distinct qualification keywords in provided text.",
                "has_job_description": True,
                "matched_keywords": [],
                "missing_keywords": [],
                "match_ratio": 0.0,
            }

        matched = []
        missing = []

        for term in jd_terms:
            pattern = r"\b" + re.escape(term) + r"\b"
            matches = list(re.finditer(pattern, text_lower))
            if matches:
                # Find brief sentence evidence
                match_start = matches[0].start()
                start_idx = max(0, text_lower.rfind(".", 0, match_start) + 1)
                end_idx = text_lower.find(".", match_start)
                if end_idx == -1:
                    end_idx = min(len(text_lower), match_start + 80)
                snippet = text_lower[start_idx:end_idx].strip()
                matched.append({
                    "term": term,
                    "count": len(matches),
                    "evidence": snippet[:120],
                })
            else:
                missing.append({
                    "term": term,
                    "category": "Target Qualification",
                })

        total_terms = len(jd_terms)
        match_ratio = len(matched) / total_terms if total_terms > 0 else 0.0

        # Score (max 20 pts)
        score = min(20, round(match_ratio * 20))

        return {
            "score": score,
            "max_score": 20,
            "percentage": round(match_ratio * 100),
            "rubric_explanation": f"Keyword coverage against supplied Job Description ({len(matched)} of {total_terms} target terms matched).",
            "has_job_description": True,
            "matched_keywords": matched,
            "missing_keywords": missing[:15],
            "match_ratio": round(match_ratio, 2),
        }

    @staticmethod
    def _extract_candidate_keywords(jd_text: str) -> list[str]:
        """Extracts key technical, architectural, and qualification tokens from JD, ignoring stop words."""
        # Find multi-word technical phrases first
        known_phrases = [
            "system design", "distributed systems", "machine learning", "deep learning",
            "ci/cd", "ci / cd", "rest api", "restful api", "graphql", "microservices",
            "object-oriented", "data structures", "cloud computing", "agile",
            "continuous integration", "test-driven development", "unit testing",
        ]
        extracted = []
        cleaned_jd = jd_text

        for phrase in known_phrases:
            if phrase in cleaned_jd:
                extracted.append(phrase)
                cleaned_jd = cleaned_jd.replace(phrase, " ")

        # Extract remaining single-word tokens (letters/numbers, length >= 3)
        tokens = re.findall(r"\b[a-zA-Z0-9#+.-]{3,}\b", cleaned_jd)
        for token in tokens:
            token_clean = token.strip(".,;:()[]")
            if (
                token_clean
                and token_clean not in STOPWORDS
                and not token_clean.isdigit()
                and len(token_clean) >= 3
                and token_clean not in extracted
            ):
                extracted.append(token_clean)

        # Prioritize top 25 terms to avoid treating every word as required
        return extracted[:25]

    @staticmethod
    def _generate_suggestions(
        contact: dict, sections: dict, impact: dict, readability: dict, job: dict
    ) -> list[dict[str, str]]:
        suggestions = []

        # High Priority
        if contact["score"] < 12:
            missing_items = [c["item"] for c in contact.get("checks", []) if c["status"] == "missing"]
            suggestions.append({
                "id": "sug-contact",
                "priority": "High",
                "category": "Contact Details",
                "message": f"Add missing essential contact channels: {', '.join(missing_items)}. Recruiters and automated ATS filters require direct email and location.",
            })

        if "Work Experience / History" in sections.get("missing_sections", []):
            suggestions.append({
                "id": "sug-exp",
                "priority": "High",
                "category": "Section Architecture",
                "message": "Missing standard 'Work Experience' heading. Automated parsers fail to classify your career chronology without clear semantic headers.",
            })

        if impact["metrics_count"] < 3:
            suggestions.append({
                "id": "sug-metrics",
                "priority": "High",
                "category": "Measurable Impact",
                "message": "Inject quantifiable metrics (percentages, numbers, latency reductions, user volume) into your bullet points. Resumes with numbers see 40%+ higher interview conversion.",
            })

        if job.get("has_job_description") and job.get("missing_keywords"):
            top_missing = [k["term"] for k in job["missing_keywords"][:5]]
            suggestions.append({
                "id": "sug-keywords",
                "priority": "High",
                "category": "Target Role Alignment",
                "message": f"Target job mentions: {', '.join(top_missing)}. If you have experience with these competencies, incorporate them naturally into your bullet points.",
            })

        # Medium Priority
        if "Professional Summary / Profile" in sections.get("missing_sections", []):
            suggestions.append({
                "id": "sug-summary",
                "priority": "Medium",
                "category": "Section Architecture",
                "message": "Add a concise 2-3 sentence Professional Summary at the top to highlight your core domain expertise and years of experience.",
            })

        if impact["verbs_count"] < 6:
            suggestions.append({
                "id": "sug-verbs",
                "priority": "Medium",
                "category": "Action Verbs",
                "message": "Replace passive language ('helped with', 'responsible for') with dynamic action verbs ('architected', 'spearheaded', 'orchestrated', 'streamlined').",
            })

        # Low Priority
        if readability["bullet_count"] < 4:
            suggestions.append({
                "id": "sug-bullets",
                "priority": "Low",
                "category": "Readability",
                "message": "Break dense paragraphs into bullet points (3-5 bullets per position) for faster human review.",
            })

        if not job.get("has_job_description"):
            suggestions.append({
                "id": "sug-jd-prompt",
                "priority": "Low",
                "category": "Tailoring",
                "message": "Paste the specific target Job Description into the scanner to unlock detailed missing keyword analysis and competency matching.",
            })

        return suggestions

    @staticmethod
    def _generate_bullet_examples(metrics_count: int) -> list[dict[str, str]]:
        return [
            {
                "context": "Feature Development & API Architecture",
                "before": "Helped team build website features and fixed backend database bugs.",
                "after": "Architected 14 responsive web features and optimized PostgreSQL queries, reducing 99th-percentile API response latency by 35%.",
                "rationale": "Replaced weak passive verbs with 'Architected' and added specific technical scope (PostgreSQL) and a quantified metric (35% latency reduction).",
            },
            {
                "context": "CI/CD & DevOps Automation",
                "before": "Worked on deployment pipelines and Docker containers.",
                "after": "Spearheaded CI/CD automation pipeline using GitHub Actions and Docker, accelerating release cycle from 2 hours to 8 minutes.",
                "rationale": "Demonstrated initiative ('Spearheaded'), identified tools (GitHub Actions, Docker), and proved measurable business impact (2h to 8m).",
            },
            {
                "context": "Collaboration & Leadership",
                "before": "Responsible for helping newer team members with their code.",
                "after": "Mentored 5 mid-level engineers on automated testing and clean microservices architecture, achieving 92% team code-coverage standard.",
                "rationale": "Quantified team size (5 engineers) and concrete quality benchmark (92% test coverage) without inventing fictitious achievements.",
            },
        ]
