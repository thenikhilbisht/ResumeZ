"""
Interview Preparation & Practice Planner Service for ResumeZ AI
"""

from datetime import datetime, timezone
import math
from typing import Any
from sqlalchemy.orm import Session

from app.models.interview_prep import InterviewProgress
from app.schemas.interview_prep import (
    CurriculumResponse,
    DSACuratedProblem,
    DSATopicDetail,
    InterviewProgressResponse,
    PersonalizedRecommendation,
    PlannerConfigRequest,
    ProblemProgressUpdate,
    WeeklyTaskMilestone,
)
from app.services.dsa_dataset import (
    CREDIBLE_SOURCES_NOTICE,
    DISCLAIMER_NOTICE,
    DSA_PROBLEMS,
    DSA_TOPICS,
)
from app.services.practice_dataset import (
    ALL_QUESTIONS_BY_ID,
    ALL_DSA_PRACTICE_PROBLEMS,
    APTITUDE_QUESTIONS,
    REASONING_QUESTIONS,
)


class InterviewPrepService:
    def __init__(self) -> None:
        self.topics = DSA_TOPICS
        self.problems = DSA_PROBLEMS
        self.problems_by_id = {p["id"]: p for p in self.problems}
        self.topics_by_slug = {t["slug"]: t for t in self.topics}
        self.all_questions_by_id = ALL_QUESTIONS_BY_ID
        self.aptitude_questions = APTITUDE_QUESTIONS
        self.reasoning_questions = REASONING_QUESTIONS
        self.dsa_practice_problems = ALL_DSA_PRACTICE_PROBLEMS

    def get_practice_questions(self) -> dict[str, Any]:
        """Returns the full practice question bank across Aptitude, Reasoning, and DSA."""
        return {
            "aptitude": self.aptitude_questions,
            "reasoning": self.reasoning_questions,
            "dsa": self.dsa_practice_problems,
            "total_questions": len(self.all_questions_by_id),
        }

    def get_curriculum(self) -> CurriculumResponse:
        """Returns the full curated topic roadmap and verified problem bank."""
        topic_counts: dict[str, int] = {}
        for p in self.problems:
            t = p["topic"]
            topic_counts[t] = topic_counts.get(t, 0) + 1

        topic_details = [
            DSATopicDetail(
                slug=t["slug"],
                name=t["name"],
                why_it_matters=t["why_it_matters"],
                real_world_use_case=t["real_world_use_case"],
                role_relevance=t["role_relevance"],
                estimated_study_hours=t["estimated_study_hours"],
                total_problems=topic_counts.get(t["slug"], 0),
            )
            for t in self.topics
        ]

        curated_problems = [DSACuratedProblem(**p) for p in self.problems]

        return CurriculumResponse(
            topics=topic_details,
            problems=curated_problems,
            credible_sources_notice=CREDIBLE_SOURCES_NOTICE,
            disclaimer=DISCLAIMER_NOTICE,
        )

    def generate_recommendations(
        self, config: PlannerConfigRequest
    ) -> PersonalizedRecommendation:
        """
        Calculates a personalized, transparent DSA practice plan based on user baseline,
        target role, company pattern, and time availability.
        """
        today = datetime.now().date()
        target_date = datetime.strptime(config.target_date, "%Y-%m-%d").date()
        days_diff = (target_date - today).days

        # Compute weeks remaining (minimum 1 week)
        weeks_remaining = max(1, math.ceil(days_diff / 7))
        total_available_hours = weeks_remaining * config.hours_per_week

        # Determine pacing based on current DSA baseline level
        dsa_level_lower = config.current_dsa_level.lower()
        if dsa_level_lower == "beginner":
            # ~1.75 hours per problem (learning theory + solving + edge cases)
            raw_pacing = config.hours_per_week / 1.75
            difficulty_split = {"Easy": 50, "Medium": 40, "Hard": 10}
        elif dsa_level_lower == "advanced":
            # ~0.75 hours per problem
            raw_pacing = config.hours_per_week / 0.75
            difficulty_split = {"Easy": 15, "Medium": 60, "Hard": 25}
        else:  # Intermediate
            raw_pacing = config.hours_per_week / 1.2
            difficulty_split = {"Easy": 25, "Medium": 60, "Hard": 15}

        # Company adjustments
        company_clean = config.company.strip().lower()
        if "tcs" in company_clean or "infosys" in company_clean or "wipro" in company_clean:
            # Service company assessments focus more heavily on solid foundations & Easy/Medium
            difficulty_split["Easy"] = min(70, difficulty_split["Easy"] + 15)
            difficulty_split["Hard"] = max(5, difficulty_split["Hard"] - 5)
            difficulty_split["Medium"] = 100 - difficulty_split["Easy"] - difficulty_split["Hard"]
        elif any(c in company_clean for c in ["google", "meta", "facebook"]):
            # Google / Meta have higher difficulty expectations
            difficulty_split["Hard"] = min(35, difficulty_split["Hard"] + 10)
            difficulty_split["Easy"] = max(10, difficulty_split["Easy"] - 10)
            difficulty_split["Medium"] = 100 - difficulty_split["Easy"] - difficulty_split["Hard"]

        # Clamp problems per week between realistic bounds
        recommended_pacing = max(2, min(35, round(raw_pacing)))
        suggested_daily_minutes = round((config.hours_per_week / 7) * 60)

        # Primary focus topics selection
        role_lower = config.target_role.lower()
        if "frontend" in role_lower:
            primary_topics = [
                "arrays",
                "strings",
                "two-pointers",
                "trees",
                "stacks",
                "hashing",
            ]
        elif "backend" in role_lower or "system" in role_lower:
            primary_topics = [
                "hashing",
                "trees",
                "heaps",
                "graphs",
                "dynamic-programming",
                "binary-search",
            ]
        else:
            primary_topics = [
                "arrays",
                "hashing",
                "two-pointers",
                "binary-search",
                "trees",
                "graphs",
                "dynamic-programming",
            ]

        # Ensure user-selected weak topics are prioritized
        for wt in config.weak_topics:
            wt_clean = wt.strip().lower().replace(" ", "-")
            if wt_clean in self.topics_by_slug and wt_clean not in primary_topics:
                primary_topics.insert(0, wt_clean)

        # Generate weekly task milestones
        milestones = self._build_weekly_milestones(
            weeks_remaining=weeks_remaining,
            weekly_pacing=recommended_pacing,
            primary_topics=primary_topics,
            company=config.company,
        )

        # Craft transparent engineering rationale
        rationale = (
            f"Based on your target of {config.company} ({config.target_role}) and your {config.current_dsa_level} baseline, "
            f"you have {total_available_hours} total preparation hours across {weeks_remaining} weeks ({config.hours_per_week} hrs/week). "
            f"At this baseline, allocating ~{suggested_daily_minutes} minutes/day yields a sustainable pace of {recommended_pacing} curated "
            f"problems per week. The plan targets a {difficulty_split['Easy']}% Easy, {difficulty_split['Medium']}% Medium, and "
            f"{difficulty_split['Hard']}% Hard distribution to optimize pattern recognition without cognitive overload."
        )

        revision_strategy = (
            "Spaced Repetition Protocol: Allocate 20% of your weekly study time to re-solve problems previously "
            "marked 'Needs Revision'. For any problem you cannot solve within 25 minutes, review the optimal pattern, "
            "write down the state transition or invariant in your notes, and re-attempt it from scratch 72 hours later."
        )

        return PersonalizedRecommendation(
            target_company=config.company,
            target_role=config.target_role,
            experience_level=config.experience_level,
            current_dsa_level=config.current_dsa_level,
            weeks_remaining=weeks_remaining,
            total_available_hours=total_available_hours,
            recommended_problems_per_week=recommended_pacing,
            suggested_daily_minutes=suggested_daily_minutes,
            primary_focus_topics=primary_topics,
            recommended_difficulty_split=difficulty_split,
            rationale=rationale,
            disclaimer=DISCLAIMER_NOTICE,
            weekly_milestones=milestones,
            revision_strategy=revision_strategy,
        )

    def _build_weekly_milestones(
        self,
        weeks_remaining: int,
        weekly_pacing: int,
        primary_topics: list[str],
        company: str,
    ) -> list[WeeklyTaskMilestone]:
        """Distributes study goals and specific problems across available weeks."""
        # Define milestone phase curriculum templates
        phase_templates = [
            {
                "phase_name": "Phase 1: Foundations & Hash Sets",
                "topics": ["arrays", "hashing", "two-pointers"],
                "revision_goal": "Master two-pointer convergence, prefix sums, and O(1) hash lookups.",
            },
            {
                "phase_name": "Phase 2: Logarithmic Search & Pointers",
                "topics": ["binary-search", "linked-lists", "stacks"],
                "revision_goal": "Solidify boundary conditions on rotated arrays and Floyd's cycle detection.",
            },
            {
                "phase_name": "Phase 3: Hierarchies & Priority Buffers",
                "topics": ["trees", "queues", "heaps"],
                "revision_goal": "Traverse BST bounds, tree inversion, and Top-K min-heap patterns.",
            },
            {
                "phase_name": "Phase 4: Network Traversals & Pruning",
                "topics": ["graphs", "backtracking", "greedy"],
                "revision_goal": "Perform BFS/DFS multi-source island counting and backtracking decision trees.",
            },
            {
                "phase_name": "Phase 5: Dynamic Programming & Mock Rounds",
                "topics": ["dynamic-programming", "recursion"],
                "revision_goal": "Formulate 1D bottom-up tabular transitions and review all flagged weak topics.",
            },
        ]

        milestones: list[WeeklyTaskMilestone] = []
        num_weeks = min(weeks_remaining, 12)  # Cap milestone timeline display at 12 weeks

        for w in range(1, num_weeks + 1):
            phase_idx = min(len(phase_templates) - 1, int(((w - 1) / num_weeks) * len(phase_templates)))
            template = phase_templates[phase_idx]

            # Collect problems matching this phase's topics
            phase_problems = [
                p["id"]
                for p in self.problems
                if p["topic"] in template["topics"]
            ]
            # Prioritize problems tagged with target company if available
            co_lower = company.strip().lower()
            sorted_probs = sorted(
                phase_problems,
                key=lambda pid: any(co_lower in tag.lower() for tag in self.problems_by_id[pid]["company_tags"]),
                reverse=True,
            )

            # Pick recommended problem IDs for this week based on pacing
            chosen_probs = sorted_probs[: min(len(sorted_probs), weekly_pacing)]

            milestones.append(
                WeeklyTaskMilestone(
                    week_number=w,
                    phase_name=f"Week {w}: {template['phase_name']}",
                    focus_topics=template["topics"],
                    target_problems_count=weekly_pacing,
                    recommended_problem_ids=chosen_probs,
                    revision_goal=template["revision_goal"],
                )
            )

        return milestones

    def get_user_progress(self, db: Session, user_id: int) -> InterviewProgressResponse:
        """Retrieves saved plan and problem statuses for the authenticated user."""
        record = (
            db.query(InterviewProgress)
            .filter(InterviewProgress.user_id == user_id)
            .first()
        )

        if not record:
            return InterviewProgressResponse(
                has_plan=False,
                planner_config=None,
                problem_status={},
                weak_topics=[],
                stats={
                    "total_solved": 0,
                    "total_attempted": 0,
                    "total_needs_revision": 0,
                    "total_curated": len(self.problems),
                },
                recommendations=None,
                updated_at=None,
            )

        # Compute aggregate statistics from actual progress records
        prob_status = record.problem_status or {}
        solved_count = sum(1 for v in prob_status.values() if isinstance(v, dict) and v.get("status") == "solved")
        attempted_count = sum(1 for v in prob_status.values() if isinstance(v, dict) and v.get("status") in ("attempted", "solved"))
        needs_revision_count = sum(1 for v in prob_status.values() if isinstance(v, dict) and v.get("status") == "needs_revision")

        # Calculate accuracy on answered objective questions (Aptitude & Reasoning)
        objective_answered = [v for v in prob_status.values() if isinstance(v, dict) and v.get("is_correct") is not None]
        correct_objective = sum(1 for v in objective_answered if v.get("is_correct") is True)
        accuracy_pct = round((correct_objective / len(objective_answered)) * 100) if objective_answered else 0

        recommendations = None
        if record.planner_config:
            try:
                config_req = PlannerConfigRequest(
                    company=record.planner_config.get("company", "Tech Company"),
                    target_role=record.planner_config.get("target_role", "Software Engineer"),
                    experience_level=record.planner_config.get("experience_level", "Mid Level"),
                    current_dsa_level=record.planner_config.get("current_dsa_level", "Intermediate"),
                    hours_per_week=record.planner_config.get("hours_per_week", 10),
                    target_date=record.planner_config.get("target_date", "2026-12-31"),
                    weak_topics=record.weak_topics or [],
                )
                recommendations = self.generate_recommendations(config_req)
            except Exception:
                recommendations = None

        return InterviewProgressResponse(
            has_plan=bool(record.planner_config),
            planner_config=record.planner_config,
            problem_status=prob_status,
            weak_topics=record.weak_topics or [],
            stats={
                "total_solved": solved_count,
                "total_attempted": attempted_count,
                "total_needs_revision": needs_revision_count,
                "total_curated": len(self.all_questions_by_id),
                "objective_accuracy": accuracy_pct,
                "objective_answered": len(objective_answered),
            },
            recommendations=recommendations,
            updated_at=record.updated_at.isoformat() if record.updated_at else None,
        )

    def save_planner_config(
        self, db: Session, user_id: int, config: PlannerConfigRequest
    ) -> InterviewProgressResponse:
        """Upserts the user's planner configuration and weak topics."""
        record = (
            db.query(InterviewProgress)
            .filter(InterviewProgress.user_id == user_id)
            .first()
        )

        config_dict = {
            "company": config.company,
            "target_role": config.target_role,
            "experience_level": config.experience_level,
            "current_dsa_level": config.current_dsa_level,
            "hours_per_week": config.hours_per_week,
            "target_date": config.target_date,
        }

        if not record:
            record = InterviewProgress(
                user_id=user_id,
                planner_config=config_dict,
                problem_status={},
                weak_topics=config.weak_topics,
            )
            db.add(record)
        else:
            record.planner_config = config_dict
            record.weak_topics = config.weak_topics

        db.commit()
        db.refresh(record)

        return self.get_user_progress(db, user_id)

    def update_problem_progress(
        self,
        db: Session,
        user_id: int,
        problem_id: str,
        update: ProblemProgressUpdate,
    ) -> InterviewProgressResponse:
        """Updates the status and personal notes for a specific curated problem."""
        if problem_id not in self.all_questions_by_id:
            raise ValueError(f"Problem '{problem_id}' is not in the curated problem bank.")

        record = (
            db.query(InterviewProgress)
            .filter(InterviewProgress.user_id == user_id)
            .first()
        )

        if not record:
            record = InterviewProgress(
                user_id=user_id,
                planner_config={},
                problem_status={},
                weak_topics=[],
            )
            db.add(record)
            db.flush()

        current_status = dict(record.problem_status or {})
        current_weak = list(record.weak_topics or [])

        if update.status == "not_started":
            current_status.pop(problem_id, None)
        else:
            status_entry: dict[str, Any] = {
                "status": update.status,
                "notes": update.notes or "",
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
            if update.selected_option is not None:
                status_entry["selected_option"] = update.selected_option
            if update.is_correct is not None:
                status_entry["is_correct"] = update.is_correct
            current_status[problem_id] = status_entry

        # If a problem is flagged as 'needs_revision', automatically flag its topic if not present
        prob_data = self.all_questions_by_id.get(problem_id, {})
        prob_topic = prob_data.get("topic")
        if update.status == "needs_revision" and prob_topic and prob_topic not in current_weak:
            current_weak.append(prob_topic)

        record.problem_status = current_status
        record.weak_topics = current_weak

        db.commit()
        db.refresh(record)

        return self.get_user_progress(db, user_id)


# Global singleton instance
interview_prep_service = InterviewPrepService()
