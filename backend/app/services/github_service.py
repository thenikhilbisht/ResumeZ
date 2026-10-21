import datetime
import re
import time
from typing import Any
import httpx

from app.core.config import settings
from app.schemas.github import (
    GitHubActivityMetrics,
    GitHubAIPortfolioInsights,
    GitHubAnalysisResponse,
    GitHubLanguageDistribution,
    GitHubPortfolioGaps,
    GitHubRateLimitResponse,
    GitHubRepositorySummary,
    GitHubScoreBreakdown,
    GitHubUserProfile,
)
from app.services.gemini_service import GeminiAIService


class GitHubUserNotFoundError(Exception):
    def __init__(self, username: str):
        super().__init__(f"GitHub user '{username}' was not found.")
        self.username = username


class GitHubRateLimitExceededError(Exception):
    def __init__(self, reset_timestamp: int, message: str):
        super().__init__(message)
        self.reset_timestamp = reset_timestamp
        self.message = message


class GitHubAPIError(Exception):
    def __init__(self, status_code: int, message: str):
        super().__init__(f"GitHub API error ({status_code}): {message}")
        self.status_code = status_code
        self.message = message


# Standard role keywords mapping for heuristic alignment
ROLE_STACK_KEYWORDS = {
    "backend": [
        "python", "go", "golang", "java", "c#", "rust", "c++", "node", "nodejs",
        "fastapi", "django", "flask", "spring", "express", "sql", "postgresql",
        "mysql", "redis", "mongodb", "graphql", "rest", "docker", "microservices"
    ],
    "frontend": [
        "javascript", "typescript", "react", "nextjs", "vue", "angular", "html",
        "css", "tailwind", "sass", "redux", "webpack", "vite", "ui", "ux", "web"
    ],
    "full stack": [
        "javascript", "typescript", "python", "react", "node", "nextjs", "sql",
        "postgresql", "docker", "fastapi", "django", "express", "mongodb", "rest"
    ],
    "devops": [
        "docker", "kubernetes", "k8s", "terraform", "ansible", "aws", "gcp",
        "azure", "ci/cd", "github-actions", "actions", "prometheus", "grafana",
        "linux", "bash", "helm", "devops", "cloud"
    ],
    "data": [
        "python", "sql", "pandas", "numpy", "pytorch", "tensorflow", "spark",
        "machine-learning", "ml", "ai", "scikit-learn", "data", "deep-learning", "jupyter"
    ],
    "mobile": [
        "swift", "kotlin", "flutter", "react-native", "android", "ios", "dart", "mobile"
    ],
}


class GitHubService:
    def __init__(self):
        self._cache: dict[str, tuple[float, GitHubAnalysisResponse]] = {}
        self._user_rate_limits: dict[int, list[float]] = {}

    def extract_username(self, input_str: str) -> str:
        """Extract and validate GitHub username from raw username or profile URL."""
        if not input_str:
            raise ValueError("GitHub username or profile URL cannot be empty.")

        cleaned = input_str.strip()
        # Remove query parameters and fragments
        cleaned = re.sub(r"[?#].*$", "", cleaned)
        # Remove protocol and domain if full or partial URL was provided
        cleaned = re.sub(r"^(https?://)?(www\.)?github\.com/", "", cleaned, flags=re.IGNORECASE)
        # Remove leading/trailing slashes and @ symbols
        cleaned = cleaned.strip("/").lstrip("@").strip()

        # GitHub usernames: 1-39 chars, alphanumeric + hyphens/underscores, no start/end with hyphen, no '--'
        if len(cleaned) == 1:
            valid = cleaned.isalnum()
        else:
            valid = (
                bool(re.match(r"^[a-zA-Z0-9_][a-zA-Z0-9_-]{0,37}[a-zA-Z0-9_]$", cleaned))
                and "--" not in cleaned
            )

        if not valid:
            raise ValueError(
                f"'{input_str}' is not a valid GitHub username or profile URL. "
                "Usernames must be 1-39 characters, contain only alphanumeric characters, hyphens or underscores, "
                "and cannot begin or end with a hyphen or contain consecutive hyphens."
            )

        return cleaned

    def check_user_rate_limit(self, user_id: int) -> None:
        """Sliding-window per-user rate limit."""
        now = time.time()
        window = 60.0
        limit = settings.github_rate_limit_per_minute

        history = self._user_rate_limits.setdefault(user_id, [])
        self._user_rate_limits[user_id] = [t for t in history if now - t < window]

        if len(self._user_rate_limits[user_id]) >= limit:
            raise GitHubRateLimitExceededError(
                reset_timestamp=int(now + 60),
                message=f"Rate limit exceeded. You may analyze up to {limit} GitHub profiles per minute. Please try again shortly.",
            )

        self._user_rate_limits[user_id].append(now)

    def _get_headers(self) -> dict[str, str]:
        headers = {
            "Accept": "application/vnd.github+json",
            "User-Agent": "ResumeZ-AI-Portfolio-Analyzer/1.0",
        }
        token = settings.github_token.get_secret_value().strip()
        if token:
            headers["Authorization"] = f"Bearer {token}"
        return headers

    async def get_rate_limit_status(self) -> GitHubRateLimitResponse:
        """Check current GitHub API rate limit from official endpoint."""
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get("https://api.github.com/rate_limit", headers=self._get_headers())
            if resp.status_code == 200:
                data = resp.json().get("rate", {})
                limit = data.get("limit", 60)
                remaining = data.get("remaining", 60)
                reset_ts = data.get("reset", int(time.time() + 3600))
                reset_utc = datetime.datetime.fromtimestamp(
                    reset_ts, tz=datetime.timezone.utc
                ).strftime("%Y-%m-%d %H:%M:%S UTC")
                return GitHubRateLimitResponse(
                    limit=limit,
                    remaining=remaining,
                    reset_timestamp=reset_ts,
                    reset_time_utc=reset_utc,
                )
            return GitHubRateLimitResponse(
                limit=60,
                remaining=60,
                reset_timestamp=int(time.time() + 3600),
                reset_time_utc="1 hour from now",
            )

    async def analyze_profile(
        self, username_or_url: str, target_role: str | None = None, user_id: int | None = None
    ) -> GitHubAnalysisResponse:
        """Fetch real data from GitHub official REST API and calculate heuristic portfolio metrics."""
        username = self.extract_username(username_or_url)

        if user_id is not None:
            self.check_user_rate_limit(user_id)

        # Check in-memory cache
        cache_key = f"{username.lower()}:{(target_role or '').strip().lower()}"
        now = time.time()
        if cache_key in self._cache:
            cached_time, cached_res = self._cache[cache_key]
            if now - cached_time < settings.github_cache_ttl_seconds:
                # Return cached copy with cached=True
                res_dict = cached_res.model_dump()
                res_dict["cached"] = True
                return GitHubAnalysisResponse(**res_dict)

        headers = self._get_headers()

        async with httpx.AsyncClient(timeout=12.0) as client:
            # 1. Fetch User Profile
            profile_url = f"https://api.github.com/users/{username}"
            resp_user = await client.get(profile_url, headers=headers)

            # Check rate limit headers
            rate_limit_rem = resp_user.headers.get("x-ratelimit-remaining")
            rate_limit_reset = resp_user.headers.get("x-ratelimit-reset")
            rem_count = int(rate_limit_rem) if rate_limit_rem and rate_limit_rem.isdigit() else None

            if resp_user.status_code == 404:
                raise GitHubUserNotFoundError(username)
            elif resp_user.status_code in (403, 429):
                reset_ts = int(rate_limit_reset) if rate_limit_reset and rate_limit_reset.isdigit() else int(now + 3600)
                raise GitHubRateLimitExceededError(
                    reset_timestamp=reset_ts,
                    message=(
                        f"GitHub API public rate limit reached. Access resets at timestamp {reset_ts}. "
                        "Configure a GITHUB_TOKEN in backend environment to increase the rate limit to 5,000 req/hr."
                    ),
                )
            elif resp_user.status_code != 200:
                raise GitHubAPIError(resp_user.status_code, resp_user.text)

            user_data = resp_user.json()

            # 2. Fetch Public Repositories (sort by updated, up to 30)
            repos_url = f"https://api.github.com/users/{username}/repos?sort=updated&per_page=30&type=owner"
            resp_repos = await client.get(repos_url, headers=headers)
            raw_repos = resp_repos.json() if resp_repos.status_code == 200 else []

            # 3. Fetch Public Events (for recent activity signals)
            events_url = f"https://api.github.com/users/{username}/events/public?per_page=30"
            resp_events = await client.get(events_url, headers=headers)
            raw_events = resp_events.json() if resp_events.status_code == 200 else []

            # 4. Deep Inspection of Top Repositories (READMEs, test/CI signals)
            # Filter non-forked repos first, prioritize by stars and recency
            non_forks = [r for r in raw_repos if not r.get("fork", False)]
            top_candidates = sorted(
                non_forks if non_forks else raw_repos,
                key=lambda x: (x.get("stargazers_count", 0), x.get("updated_at", "")),
                reverse=True,
            )[:6]

            # Inspect READMEs for top candidates
            readme_data: dict[str, dict[str, Any]] = {}
            readme_headers = dict(headers)
            readme_headers["Accept"] = "application/vnd.github.raw+json"

            for candidate in top_candidates:
                c_name = candidate.get("name")
                if not c_name:
                    continue
                try:
                    c_readme_url = f"https://api.github.com/repos/{username}/{c_name}/readme"
                    c_resp = await client.get(c_readme_url, headers=readme_headers)
                    if c_resp.status_code == 200:
                        content = c_resp.text
                        readme_data[c_name] = {
                            "has_readme": True,
                            "length": len(content),
                            "snippet": content[:350].strip() if content else None,
                            "has_setup": bool(
                                re.search(
                                    r"(install|installation|usage|getting started|how to run|quickstart|setup|docker run|npm run|pip install)",
                                    content,
                                    re.IGNORECASE,
                                )
                            ),
                            "has_tests_in_readme": bool(
                                re.search(
                                    r"(npm test|pytest|cargo test|go test|run tests|unit tests|integration tests)",
                                    content,
                                    re.IGNORECASE,
                                )
                            ),
                        }
                    else:
                        readme_data[c_name] = {
                            "has_readme": False,
                            "length": 0,
                            "snippet": None,
                            "has_setup": False,
                            "has_tests_in_readme": False,
                        }
                except Exception:
                    readme_data[c_name] = {
                        "has_readme": False,
                        "length": 0,
                        "snippet": None,
                        "has_setup": False,
                        "has_tests_in_readme": False,
                    }

        # Build Structured Output
        profile = GitHubUserProfile(
            username=user_data.get("login", username),
            name=user_data.get("name"),
            avatar_url=user_data.get("avatar_url", ""),
            html_url=user_data.get("html_url", f"https://github.com/{username}"),
            bio=user_data.get("bio"),
            company=user_data.get("company"),
            location=user_data.get("location"),
            blog=user_data.get("blog"),
            public_repos=user_data.get("public_repos", len(raw_repos)),
            followers=user_data.get("followers", 0),
            following=user_data.get("following", 0),
            created_at=user_data.get("created_at", ""),
            updated_at=user_data.get("updated_at", ""),
        )

        # Process Repositories
        repo_summaries: list[GitHubRepositorySummary] = []
        language_counts: dict[str, int] = {}

        for r in raw_repos:
            r_name = r.get("name", "")
            r_lang = r.get("language")
            if r_lang:
                language_counts[r_lang] = language_counts.get(r_lang, 0) + 1

            r_topics = r.get("topics", [])
            r_license = r.get("license") or {}
            has_license = bool(r_license and r_license.get("name"))

            # Inspect testing and CI indicators
            r_rd = readme_data.get(r_name, {})
            has_readme = r_rd.get("has_readme", False)
            readme_snip = r_rd.get("snippet")

            has_tests = bool(
                r_rd.get("has_tests_in_readme", False)
                or any(t in ("test", "testing", "pytest", "jest", "tests", "vitest", "tdd") for t in r_topics)
                or "test" in (r.get("description") or "").lower()
            )

            has_ci = bool(
                any(t in ("ci", "cd", "ci-cd", "github-actions", "actions", "automation") for t in r_topics)
                or "github actions" in (r.get("description") or "").lower()
                or "ci/cd" in (r.get("description") or "").lower()
            )

            summary = GitHubRepositorySummary(
                id=r.get("id", 0),
                name=r_name,
                full_name=r.get("full_name", f"{username}/{r_name}"),
                html_url=r.get("html_url", f"https://github.com/{username}/{r_name}"),
                description=r.get("description"),
                language=r_lang,
                topics=r_topics,
                stargazers_count=r.get("stargazers_count", 0),
                forks_count=r.get("forks_count", 0),
                is_fork=r.get("fork", False),
                has_readme=has_readme,
                has_tests=has_tests,
                has_ci=has_ci,
                has_license=has_license,
                license_name=r_license.get("name") if has_license else None,
                pushed_at=r.get("pushed_at"),
                readme_snippet=readme_snip,
            )
            repo_summaries.append(summary)

        # Language distribution percentages
        total_lang_repos = sum(language_counts.values()) or 1
        language_dist = [
            GitHubLanguageDistribution(
                language=lang,
                repo_count=cnt,
                percentage=round((cnt / total_lang_repos) * 100, 1),
            )
            for lang, cnt in sorted(language_counts.items(), key=lambda x: x[1], reverse=True)
        ]

        # Activity Metrics from Events
        event_types = list({e.get("type") for e in raw_events if e.get("type")})
        last_event_date = raw_events[0].get("created_at") if raw_events else None
        has_recent = False
        if last_event_date:
            try:
                evt_dt = datetime.datetime.fromisoformat(last_event_date.replace("Z", "+00:00"))
                now_dt = datetime.datetime.now(datetime.timezone.utc)
                has_recent = (now_dt - evt_dt).days <= 90
            except Exception:
                has_recent = True

        activity_metrics = GitHubActivityMetrics(
            recent_public_events_count=len(raw_events),
            last_active_date=last_event_date,
            active_event_types=event_types[:6],
            has_recent_activity=has_recent,
        )

        # Top Repositories (non-forks prioritized, max 6)
        top_repos = [r for r in repo_summaries if not r.is_fork]
        if not top_repos:
            top_repos = repo_summaries
        top_repos = sorted(
            top_repos,
            key=lambda x: (x.stargazers_count, x.pushed_at or ""),
            reverse=True,
        )[:6]

        # Portfolio Gaps Identification
        missing_desc = [r.name for r in repo_summaries if not r.is_fork and not r.description]
        missing_readmes = [
            r.name for r in top_repos if not r.has_readme
        ]
        missing_tests = [
            r.name for r in top_repos if not r.has_tests and not r.has_ci
        ]
        missing_licenses = [
            r.name for r in top_repos if not r.has_license
        ]

        portfolio_gaps = GitHubPortfolioGaps(
            missing_descriptions=missing_desc[:5],
            missing_readmes=missing_readmes[:5],
            missing_tests_or_ci=missing_tests[:5],
            missing_licenses=missing_licenses[:5],
        )

        # Calculate Heuristic Score & Rubric (0-100)
        score_breakdown, recommendations = self._calculate_heuristic_score(
            profile=profile,
            repos=repo_summaries,
            top_repos=top_repos,
            activity=activity_metrics,
            readme_data=readme_data,
            target_role=target_role,
        )

        # Role Alignment Summary
        role_alignment_summary = None
        if target_role:
            role_alignment_summary = self._build_role_alignment_summary(
                target_role=target_role,
                languages=language_counts,
                top_repos=top_repos,
            )

        # Optional Gemini AI Portfolio Insights (when available)
        ai_insights = None
        if GeminiAIService.is_available():
            try:
                ai_insights = await self._generate_ai_portfolio_insights(
                    profile=profile,
                    repos=top_repos,
                    languages=language_dist,
                    target_role=target_role,
                    score=score_breakdown.total_score,
                )
            except Exception:
                ai_insights = None

        analyzed_at_str = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

        result = GitHubAnalysisResponse(
            profile=profile,
            repositories=repo_summaries,
            top_repositories=top_repos,
            language_distribution=language_dist,
            activity=activity_metrics,
            heuristic_score=score_breakdown,
            portfolio_gaps=portfolio_gaps,
            recommendations=recommendations,
            target_role=target_role,
            role_alignment_summary=role_alignment_summary,
            ai_insights=ai_insights,
            analyzed_at=analyzed_at_str,
            cached=False,
            rate_limit_remaining=rem_count,
        )

        # Store in cache
        self._cache[cache_key] = (now, result)
        return result

    def _calculate_heuristic_score(
        self,
        profile: GitHubUserProfile,
        repos: list[GitHubRepositorySummary],
        top_repos: list[GitHubRepositorySummary],
        activity: GitHubActivityMetrics,
        readme_data: dict[str, dict[str, Any]],
        target_role: str | None,
    ) -> tuple[GitHubScoreBreakdown, list[str]]:
        """Compute transparent, documented heuristic portfolio health score (0-100)."""
        recs: list[str] = []
        rubric: dict[str, str] = {}

        # 1. Documentation Quality (25 pts)
        non_fork_repos = [r for r in repos if not r.is_fork]
        total_non_fork = len(non_fork_repos)

        doc_score = 0
        if total_non_fork > 0:
            repos_with_desc = sum(1 for r in non_fork_repos if r.description and len(r.description) > 10)
            desc_ratio = repos_with_desc / total_non_fork
            doc_score += int(round(desc_ratio * 10))

            readmes_count = sum(1 for r in top_repos if r.has_readme)
            top_ratio = readmes_count / len(top_repos) if top_repos else 0
            doc_score += int(round(top_ratio * 10))

            has_setup_any = any(
                readme_data.get(r.name, {}).get("has_setup", False) for r in top_repos
            )
            if has_setup_any:
                doc_score += 5
            else:
                recs.append("Add installation and usage quickstart sections to your primary repository README files.")
        else:
            doc_score = 5
            recs.append("Publish original (non-fork) public repositories with clear project descriptions.")

        doc_score = min(25, max(0, doc_score))
        rubric["documentation"] = (
            f"Score {doc_score}/25: Evaluates repository descriptions (10 pts), README presence on top projects (10 pts), "
            "and setup/installation instructions (5 pts)."
        )

        # 2. Code & Language Breadth (25 pts)
        breadth_score = 0
        distinct_langs = {r.language for r in repos if r.language}
        if len(distinct_langs) >= 3:
            breadth_score += 15
        elif len(distinct_langs) >= 1:
            breadth_score += 10
        else:
            recs.append("Explicitly specify or commit files in standard languages so GitHub detects project stacks.")

        if total_non_fork >= 3:
            breadth_score += 10
        elif total_non_fork >= 1:
            breadth_score += 6
        else:
            breadth_score += 2

        breadth_score = min(25, max(0, breadth_score))
        rubric["code_breadth"] = (
            f"Score {breadth_score}/25: Evaluates language diversity across repositories (15 pts) "
            "and original project count (10 pts)."
        )

        # 3. Engineering & Testing Rigour (20 pts)
        rigour_score = 0
        has_tests_any = any(r.has_tests for r in top_repos)
        has_ci_any = any(r.has_ci for r in top_repos)
        has_license_any = any(r.has_license for r in top_repos)

        if has_tests_any:
            rigour_score += 8
        else:
            recs.append("Add automated test suites (e.g. pytest, jest) to key repositories to showcase software quality.")

        if has_ci_any:
            rigour_score += 6
        else:
            recs.append("Add GitHub Actions CI/CD workflows to run tests and builds automatically on push.")

        if has_license_any:
            rigour_score += 6
        else:
            recs.append("Add open source licenses (e.g. MIT, Apache 2.0) to your public repositories.")

        rigour_score = min(20, max(0, rigour_score))
        rubric["engineering_rigour"] = (
            f"Score {rigour_score}/20: Rewards presence of automated test suites (8 pts), "
            "CI/CD workflows (6 pts), and standard open-source licenses (6 pts)."
        )

        # 4. Recent Activity & Consistency (15 pts)
        activity_score = 0
        if activity.has_recent_activity and activity.recent_public_events_count >= 5:
            activity_score += 10
        elif activity.has_recent_activity:
            activity_score += 6
        else:
            activity_score += 2
            recs.append("Demonstrate active public maintenance with recent commits or pull request reviews.")

        if profile.created_at:
            activity_score += 5

        activity_score = min(15, max(0, activity_score))
        rubric["recent_activity"] = (
            f"Score {activity_score}/15: Rewards recent public GitHub events/commits (10 pts) and established profile presence (5 pts)."
        )

        # 5. Role Alignment & Presentation (15 pts)
        role_score = 0
        if target_role:
            target_lower = target_role.lower()
            matched_role_key = None
            for key in ROLE_STACK_KEYWORDS:
                if key in target_lower:
                    matched_role_key = key
                    break

            if matched_role_key:
                expected_kw = set(ROLE_STACK_KEYWORDS[matched_role_key])
                repo_tokens = set()
                for r in repos:
                    if r.language:
                        repo_tokens.add(r.language.lower())
                    for t in r.topics:
                        repo_tokens.add(t.lower())
                    if r.description:
                        for word in r.description.lower().split():
                            repo_tokens.add(word.strip(".,;:()[]"))

                matches = expected_kw.intersection(repo_tokens)
                if len(matches) >= 4:
                    role_score += 12
                elif len(matches) >= 2:
                    role_score += 8
                elif len(matches) >= 1:
                    role_score += 5
                else:
                    role_score += 2
                    recs.append(
                        f"Target role '{target_role}' typically emphasizes technologies like {', '.join(list(expected_kw)[:5])}. "
                        "Highlight or build projects demonstrating these tools."
                    )
            else:
                role_score += 8
        else:
            # General profile presentation if no target role
            role_score += 8

        # Profile bio, blog, location bonus
        if profile.bio and profile.location:
            role_score += 3
        elif profile.bio or profile.location:
            role_score += 2

        role_score = min(15, max(0, role_score))
        rubric["role_alignment"] = (
            f"Score {role_score}/15: Assesses alignment between repositories/topics and target role competencies (12 pts) "
            "plus complete profile presentation details (3 pts)."
        )

        total = doc_score + breadth_score + rigour_score + activity_score + role_score

        # Grade & Rating Label
        if total >= 85:
            grade = "A"
            rating = "Exceptional Engineering Showcase"
        elif total >= 70:
            grade = "B"
            rating = "Strong Engineering Portfolio"
        elif total >= 50:
            grade = "C"
            rating = "Developing Portfolio with Growth Opportunities"
        elif total >= 35:
            grade = "D"
            rating = "Early Stage / Limited Documentation"
        else:
            grade = "F"
            rating = "Minimal Public Footprint"

        score_breakdown = GitHubScoreBreakdown(
            documentation_score=doc_score,
            code_breadth_score=breadth_score,
            testing_rigour_score=rigour_score,
            recent_activity_score=activity_score,
            role_alignment_score=role_score,
            total_score=total,
            grade=grade,
            rating_label=rating,
            rubric_explanation=rubric,
        )
        # Gap-driven actionable recommendations
        missing_desc = [r.name for r in repos if not r.is_fork and not r.description]
        if missing_desc:
            recs.append(f"Add clear overview descriptions to: {', '.join(missing_desc[:3])}.")

        missing_readmes = [r.name for r in top_repos if not r.has_readme]
        if missing_readmes:
            recs.append(f"Add comprehensive README.md documentation to: {', '.join(missing_readmes[:3])}.")

        missing_licenses = [r.name for r in top_repos if not r.has_license]
        if missing_licenses:
            recs.append(f"Attach an open-source license (e.g. MIT or Apache-2.0) to: {', '.join(missing_licenses[:3])}.")

        missing_tests = [r.name for r in top_repos if not r.has_tests and not r.has_ci]
        if missing_tests:
            recs.append(f"Add automated tests or CI workflows to: {', '.join(missing_tests[:3])}.")

        if not recs:
            recs.append("Pin your top 3 most impressive repositories on your public GitHub profile for immediate recruiter visibility.")

        return score_breakdown, recs

    def _build_role_alignment_summary(
        self,
        target_role: str,
        languages: dict[str, int],
        top_repos: list[GitHubRepositorySummary],
    ) -> str:
        """Formulate a grounded summary comparing public repos to target role."""
        langs_list = ", ".join(list(languages.keys())[:4]) if languages else "general projects"
        repo_names = ", ".join([r.name for r in top_repos[:3]]) if top_repos else "repositories"
        return (
            f"Profile demonstrates primary languages ({langs_list}) across key projects ({repo_names}). "
            f"Alignment for '{target_role}' was evaluated based on documented tech stacks and engineering practices."
        )

    async def _generate_ai_portfolio_insights(
        self,
        profile: GitHubUserProfile,
        repos: list[GitHubRepositorySummary],
        languages: list[GitHubLanguageDistribution],
        target_role: str | None,
        score: int,
    ) -> GitHubAIPortfolioInsights | None:
        """Generate grounded portfolio positioning advice with Gemini AI."""
        lang_str = ", ".join([f"{l.language} ({l.percentage}%)" for l in languages[:4]])
        repo_details = "\n".join(
            [
                f"- {r.name}: {r.description or 'No description'} (Lang: {r.language or 'None'}, Stars: {r.stargazers_count}, Tests: {r.has_tests}, CI: {r.has_ci})"
                for r in repos[:5]
            ]
        )

        role_context = target_role or "Software Engineer"

        prompt = (
            f"Analyze this public GitHub developer profile for the role of '{role_context}':\n\n"
            f"Developer: {profile.name or profile.username} (@{profile.username})\n"
            f"Bio: {profile.bio or 'None provided'}\n"
            f"Public Repos: {profile.public_repos}, Followers: {profile.followers}\n"
            f"Languages: {lang_str or 'None detected'}\n"
            f"Top Repositories:\n{repo_details}\n"
            f"Heuristic Health Score: {score}/100\n\n"
            "Return a valid JSON object matching this schema strictly:\n"
            "{\n"
            '  "summary_assessment": "Concise 2-sentence summary grounded in actual public repos.",\n'
            '  "strengths_for_role": ["3 specific strengths evident in the code and repositories"],\n'
            '  "high_impact_recommendations": ["3 specific actionable improvements to make this portfolio stand out to recruiters"],\n'
            '  "project_ideas_to_fill_gaps": ["2 concrete project ideas that would showcase missing competencies for this target role"]\n'
            "}\n"
            "CRITICAL: Do not invent false metrics or claim certifications not present in the data."
        )

        try:
            client = GeminiAIService._get_client()
            resp = client.models.generate_content(
                model=settings.gemini_model,
                contents=prompt,
            )
            raw_text = resp.text or ""
            parsed = GeminiAIService._clean_and_parse_json(raw_text)
            return GitHubAIPortfolioInsights(
                summary_assessment=parsed.get(
                    "summary_assessment", "Profile showcases active software development."
                ),
                strengths_for_role=parsed.get("strengths_for_role", []),
                high_impact_recommendations=parsed.get("high_impact_recommendations", []),
                project_ideas_to_fill_gaps=parsed.get("project_ideas_to_fill_gaps", []),
            )
        except Exception:
            return None


github_service = GitHubService()
