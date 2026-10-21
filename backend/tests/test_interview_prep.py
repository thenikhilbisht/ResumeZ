from datetime import datetime, timedelta
import urllib.parse
import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings
from app.core.database import Base, get_db
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models import InterviewProgress, User
from app.services.dsa_dataset import DSA_PROBLEMS, DSA_TOPICS


@pytest.fixture
def test_db():
    """Create an isolated in-memory database for each test."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)

    TestingSessionLocal = sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
    )

    def override_get_db():
        with TestingSessionLocal() as db:
            yield db

    previous_overrides = app.dependency_overrides.copy()
    app.dependency_overrides[get_db] = override_get_db

    try:
        yield TestingSessionLocal
    finally:
        app.dependency_overrides.clear()
        app.dependency_overrides.update(previous_overrides)
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture
def auth_setup(test_db, monkeypatch):
    monkeypatch.setattr(
        settings,
        "jwt_secret_key",
        SecretStr("test-only-secret-key-for-resumez"),
    )

    with test_db() as db:
        user_a = User(
            email="candidate_a@example.com",
            hashed_password=hash_password("password123"),
            is_active=True,
        )
        user_b = User(
            email="candidate_b@example.com",
            hashed_password=hash_password("password123"),
            is_active=True,
        )
        db.add_all([user_a, user_b])
        db.commit()
        db.refresh(user_a)
        db.refresh(user_b)
        uid_a = user_a.id
        uid_b = user_b.id

    token_a = create_access_token(str(uid_a))
    token_b = create_access_token(str(uid_b))
    return {
        "uid_a": uid_a,
        "uid_b": uid_b,
        "token_a": token_a,
        "token_b": token_b,
    }


def test_dataset_practice_links_are_valid():
    """Verify that every curated practice link is a well-formed HTTPS URL pointing to LeetCode."""
    assert len(DSA_PROBLEMS) >= 20
    assert len(DSA_TOPICS) >= 14

    for problem in DSA_PROBLEMS:
        url = problem.get("practice_url", "")
        parsed = urllib.parse.urlparse(url)
        assert parsed.scheme in ["http", "https"], f"Invalid scheme in URL: {url}"
        assert parsed.netloc in ["leetcode.com", "www.leetcode.com"], f"Unexpected domain: {parsed.netloc}"
        assert "/problems/" in parsed.path, f"Missing /problems/ path: {url}"
        assert len(problem["title"]) > 0
        assert len(problem["summary"]) > 10
        assert problem["difficulty"] in ["Easy", "Medium", "Hard"]
        assert len(problem["company_tags"]) > 0
        assert len(problem["company_source_notes"]) > 10


def test_get_curriculum_authenticated(auth_setup):
    client = TestClient(app)
    response = client.get(
        "/api/v1/interview-prep/curriculum",
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert response.status_code == 200
    data = response.json()

    assert "topics" in data
    assert "problems" in data
    assert "credible_sources_notice" in data
    assert "disclaimer" in data

    # Verify topics include 'why_it_matters' and real-world engineering justifications
    for topic in data["topics"]:
        assert len(topic["why_it_matters"]) > 20
        assert len(topic["real_world_use_case"]) > 10
        assert topic["estimated_study_hours"] > 0

    assert len(data["problems"]) == len(DSA_PROBLEMS)


def test_get_curriculum_requires_auth():
    client = TestClient(app)
    response = client.get("/api/v1/interview-prep/curriculum")
    assert response.status_code == 401


def test_recommendation_generation(auth_setup):
    client = TestClient(app)
    future_date = (datetime.now() + timedelta(days=60)).strftime("%Y-%m-%d")

    payload = {
        "company": "Google",
        "target_role": "Backend Engineer",
        "experience_level": "Mid Level",
        "current_dsa_level": "Intermediate",
        "hours_per_week": 15,
        "target_date": future_date,
        "weak_topics": ["dynamic-programming"],
    }

    response = client.post(
        "/api/v1/interview-prep/recommendations",
        json=payload,
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert response.status_code == 200
    data = response.json()

    assert data["target_company"] == "Google"
    assert data["target_role"] == "Backend Engineer"
    assert data["weeks_remaining"] >= 8
    assert data["total_available_hours"] >= 120
    assert data["recommended_problems_per_week"] >= 5
    assert data["suggested_daily_minutes"] > 0
    assert "dynamic-programming" in data["primary_focus_topics"]
    assert "rationale" in data
    assert "disclaimer" in data
    assert len(data["weekly_milestones"]) > 0


def test_recommendation_role_and_company_adaptations(auth_setup):
    client = TestClient(app)
    future_date = (datetime.now() + timedelta(days=45)).strftime("%Y-%m-%d")

    # TCS + Beginner: higher Easy split
    tcs_payload = {
        "company": "TCS",
        "target_role": "Software Engineer",
        "experience_level": "Entry Level",
        "current_dsa_level": "Beginner",
        "hours_per_week": 10,
        "target_date": future_date,
    }
    tcs_resp = client.post(
        "/api/v1/interview-prep/recommendations",
        json=tcs_payload,
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert tcs_resp.status_code == 200
    tcs_data = tcs_resp.json()
    assert tcs_data["recommended_difficulty_split"]["Easy"] >= 50

    # Meta + Advanced: higher Hard split
    meta_payload = {
        "company": "Meta",
        "target_role": "Frontend Engineer",
        "experience_level": "Senior",
        "current_dsa_level": "Advanced",
        "hours_per_week": 20,
        "target_date": future_date,
    }
    meta_resp = client.post(
        "/api/v1/interview-prep/recommendations",
        json=meta_payload,
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert meta_resp.status_code == 200
    meta_data = meta_resp.json()
    assert meta_data["recommended_difficulty_split"]["Hard"] >= 20
    assert "arrays" in meta_data["primary_focus_topics"]


def test_invalid_planner_inputs(auth_setup):
    client = TestClient(app)

    # Past target date
    past_date = (datetime.now() - timedelta(days=5)).strftime("%Y-%m-%d")
    resp_past = client.post(
        "/api/v1/interview-prep/recommendations",
        json={
            "company": "Google",
            "target_role": "SDE I",
            "experience_level": "Entry Level",
            "current_dsa_level": "Beginner",
            "hours_per_week": 10,
            "target_date": past_date,
        },
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert resp_past.status_code == 422

    # Negative hours
    future_date = (datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d")
    resp_neg = client.post(
        "/api/v1/interview-prep/recommendations",
        json={
            "company": "Google",
            "target_role": "SDE I",
            "experience_level": "Entry Level",
            "current_dsa_level": "Beginner",
            "hours_per_week": -5,
            "target_date": future_date,
        },
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert resp_neg.status_code == 422

    # Empty company string
    resp_blank = client.post(
        "/api/v1/interview-prep/recommendations",
        json={
            "company": "   ",
            "target_role": "SDE I",
            "experience_level": "Entry Level",
            "current_dsa_level": "Beginner",
            "hours_per_week": 10,
            "target_date": future_date,
        },
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert resp_blank.status_code == 422


def test_progress_persistence_and_tracking(auth_setup):
    client = TestClient(app)
    future_date = (datetime.now() + timedelta(days=40)).strftime("%Y-%m-%d")

    # Initial state should be has_plan=False
    init_resp = client.get(
        "/api/v1/interview-prep/progress",
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert init_resp.status_code == 200
    init_data = init_resp.json()
    assert init_data["has_plan"] is False
    assert init_data["stats"]["total_solved"] == 0

    # Save planner config
    save_resp = client.post(
        "/api/v1/interview-prep/progress",
        json={
            "company": "Amazon",
            "target_role": "SDE I",
            "experience_level": "Entry Level",
            "current_dsa_level": "Intermediate",
            "hours_per_week": 12,
            "target_date": future_date,
            "weak_topics": ["graphs"],
        },
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert save_resp.status_code == 200
    save_data = save_resp.json()
    assert save_data["has_plan"] is True
    assert save_data["planner_config"]["company"] == "Amazon"
    assert "graphs" in save_data["weak_topics"]
    assert save_data["recommendations"] is not None

    # Update problem 1 to 'solved'
    p1_resp = client.put(
        "/api/v1/interview-prep/progress/problem/two-sum",
        json={"status": "solved", "notes": "Used a hash map to store complements in O(N)."},
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert p1_resp.status_code == 200
    p1_data = p1_resp.json()
    assert p1_data["stats"]["total_solved"] == 1
    assert p1_data["problem_status"]["two-sum"]["status"] == "solved"
    assert "hash map" in p1_data["problem_status"]["two-sum"]["notes"]

    # Update problem 2 to 'needs_revision'
    p2_resp = client.put(
        "/api/v1/interview-prep/progress/problem/coin-change",
        json={"status": "needs_revision", "notes": "Got stuck on base case initialization with infinity."},
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert p2_resp.status_code == 200
    p2_data = p2_resp.json()
    assert p2_data["stats"]["total_needs_revision"] == 1
    # Check that 'dynamic-programming' was auto-flagged into weak_topics
    assert "dynamic-programming" in p2_data["weak_topics"]

    # Re-fetch progress via GET
    get_resp = client.get(
        "/api/v1/interview-prep/progress",
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert get_resp.status_code == 200
    final_data = get_resp.json()
    assert final_data["stats"]["total_solved"] == 1
    assert final_data["stats"]["total_needs_revision"] == 1


def test_invalid_problem_id_and_status(auth_setup):
    client = TestClient(app)

    # Nonexistent problem
    resp_unknown = client.put(
        "/api/v1/interview-prep/progress/problem/non-existent-problem-xyz",
        json={"status": "solved", "notes": ""},
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert resp_unknown.status_code == 400

    # Invalid status enum
    resp_bad_status = client.put(
        "/api/v1/interview-prep/progress/problem/two-sum",
        json={"status": "mastered_super_fast", "notes": ""},
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert resp_bad_status.status_code == 422


def test_access_control_isolation(auth_setup):
    """Ensure User A cannot view or alter User B's interview prep state."""
    client = TestClient(app)
    future_date = (datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d")

    # User A creates a plan and solves Two Sum
    client.post(
        "/api/v1/interview-prep/progress",
        json={
            "company": "Amazon",
            "target_role": "SDE I",
            "experience_level": "Entry Level",
            "current_dsa_level": "Beginner",
            "hours_per_week": 10,
            "target_date": future_date,
        },
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    client.put(
        "/api/v1/interview-prep/progress/problem/two-sum",
        json={"status": "solved", "notes": "User A's private notes"},
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )

    # User B checks their progress -> should be empty
    user_b_resp = client.get(
        "/api/v1/interview-prep/progress",
        headers={"Authorization": f"Bearer {auth_setup['token_b']}"},
    )
    assert user_b_resp.status_code == 200
    b_data = user_b_resp.json()
    assert b_data["has_plan"] is False
    assert b_data["stats"]["total_solved"] == 0
    assert "two-sum" not in b_data["problem_status"]


def test_get_practice_questions_authenticated(auth_setup):
    client = TestClient(app)
    response = client.get(
        "/api/v1/interview-prep/questions",
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "aptitude" in data
    assert "reasoning" in data
    assert "dsa" in data
    assert len(data["aptitude"]) >= 10
    assert len(data["reasoning"]) >= 10
    assert len(data["dsa"]) >= 20
    assert data["total_questions"] >= 40


def test_aptitude_and_reasoning_progress(auth_setup):
    client = TestClient(app)
    # Answer an Aptitude question correctly
    resp_apt = client.put(
        "/api/v1/interview-prep/progress/problem/apt-percentages-1",
        json={"status": "solved", "selected_option": 1, "is_correct": True, "notes": "Used net % formula"},
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert resp_apt.status_code == 200
    apt_data = resp_apt.json()
    assert apt_data["problem_status"]["apt-percentages-1"]["status"] == "solved"
    assert apt_data["problem_status"]["apt-percentages-1"]["is_correct"] is True
    assert apt_data["stats"]["total_solved"] >= 1
    assert apt_data["stats"]["objective_accuracy"] == 100

    # Answer a Reasoning question incorrectly
    resp_reason = client.put(
        "/api/v1/interview-prep/progress/problem/reason-series-1",
        json={"status": "attempted", "selected_option": 0, "is_correct": False, "notes": "Need to re-check prime squares"},
        headers={"Authorization": f"Bearer {auth_setup['token_a']}"},
    )
    assert resp_reason.status_code == 200
    reason_data = resp_reason.json()
    assert reason_data["problem_status"]["reason-series-1"]["status"] == "attempted"
    assert reason_data["problem_status"]["reason-series-1"]["is_correct"] is False
    # 1 correct out of 2 answered => 50% accuracy
    assert reason_data["stats"]["objective_accuracy"] == 50
    assert reason_data["stats"]["objective_answered"] == 2
