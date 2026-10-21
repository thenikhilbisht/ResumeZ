import io
import docx
import pypdf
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
from app.models import User, Resume
from app.services.document_parser import DocumentParser
from app.services.ats_analyzer import ATSAnalyzer


# Helper to build valid in-memory DOCX
def make_docx_bytes(paragraphs: list[str]) -> bytes:
    doc = docx.Document()
    for p in paragraphs:
        doc.add_paragraph(p)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


# Helper to build valid in-memory PDF
def make_pdf_bytes(text: str = "Alex Morgan alex@example.com Work Experience Education Skills Python") -> bytes:
    pdf_content = (
        b"%PDF-1.4\n"
        b"1 0 obj <</Type /Catalog /Pages 2 0 R>> endobj\n"
        b"2 0 obj <</Type /Pages /Kids [3 0 R] /Count 1>> endobj\n"
        b"3 0 obj <</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources <</Font <</F1 5 0 R>>>>>> endobj\n"
        b"4 0 obj <</Length " + str(len(text) + 30).encode() + b">> stream\n"
        b"BT /F1 12 Tf 72 712 Td (" + text.encode("latin-1", "replace") + b") Tj ET\n"
        b"endstream\nendobj\n"
        b"5 0 obj <</Type /Font /Subtype /Type1 /BaseFont /Helvetica>> endobj\n"
        b"xref\n0 6\n0000000000 65535 f \n"
        b"trailer <</Size 6 /Root 1 0 R>>\nstartxref\n500\n%%EOF\n"
    )
    return pdf_content


@pytest.fixture
def ats_test_db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override_get_db():
        with TestingSessionLocal() as db:
            yield db

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield TestingSessionLocal
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture
def auth_client(ats_test_db, monkeypatch):
    monkeypatch.setattr(
        settings,
        "jwt_secret_key",
        SecretStr("test-secret-key-32-characters-long!"),
    )

    with ats_test_db() as db:
        user = User(
            email="scanner_user@resumez.ai",
            hashed_password=hash_password("Password123!"),
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        user_id = user.id

    token = create_access_token(str(user_id))
    with TestClient(app) as test_client:
        test_client.headers.update({"Authorization": f"Bearer {token}"})
        yield test_client, user_id


# ==============================================================================
# 1. DocumentParser Service Unit Tests
# ==============================================================================

def test_extract_valid_docx():
    paragraphs = [
        "Jane Doe - Staff Cloud Architect",
        "jane.doe@example.com | +1 555 888 9999 | Seattle, WA",
        "PROFESSIONAL SUMMARY",
        "Senior infrastructure engineer with 8+ years experience scaling Kubernetes clusters.",
        "WORK EXPERIENCE",
        "Lead Architect at CloudScale | Jan 2021 - Present",
        "• Architected multi-region Kubernetes clusters handling 50M requests daily.",
        "• Reduced cloud infrastructure spend by 28% using automated auto-scaling.",
        "EDUCATION",
        "B.S. in Computer Engineering - University of Washington",
        "SKILLS",
        "Kubernetes, Docker, Go, Python, Terraform, AWS, CI/CD",
    ]
    raw_docx = make_docx_bytes(paragraphs)
    extracted = DocumentParser._extract_docx(raw_docx)

    assert "Jane Doe" in extracted
    assert "Kubernetes" in extracted
    assert "Reduced cloud infrastructure spend by 28%" in extracted


def test_extract_valid_pdf():
    pdf_bytes = make_pdf_bytes("Sarah Connor - Systems Lead sarah@resistance.org Work Experience Education Skills Python")
    extracted = DocumentParser._extract_pdf(pdf_bytes)

    assert "Sarah Connor" in extracted
    assert "sarah@resistance.org" in extracted


def test_reject_unsupported_file_extension():
    from fastapi import UploadFile

    fake_file = UploadFile(
        file=io.BytesIO(b"binary executable payload"),
        filename="malicious.exe",
    )
    with pytest.raises(Exception) as exc_info:
        import asyncio
        asyncio.run(DocumentParser.validate_and_extract(fake_file))

    assert "Unsupported file extension '.exe'" in str(exc_info.value.detail)


def test_reject_empty_file():
    from fastapi import UploadFile

    fake_file = UploadFile(
        file=io.BytesIO(b""),
        filename="empty_resume.pdf",
    )
    with pytest.raises(Exception) as exc_info:
        import asyncio
        asyncio.run(DocumentParser.validate_and_extract(fake_file))

    assert "completely empty" in str(exc_info.value.detail)


def test_reject_corrupted_document():
    from fastapi import UploadFile

    fake_file = UploadFile(
        file=io.BytesIO(b"not a valid pdf or zip archive"),
        filename="corrupted.docx",
    )
    with pytest.raises(Exception) as exc_info:
        import asyncio
        asyncio.run(DocumentParser.validate_and_extract(fake_file))

    assert "corrupted" in str(exc_info.value.detail).lower()


# ==============================================================================
# 2. ATSAnalyzer Scoring & Rubric Tests
# ==============================================================================

def test_ats_analyzer_baseline_scoring():
    sample_text = """
    Alex Johnson - Senior Backend Engineer
    alex.johnson@example.com | (555) 432-1098 | Austin, TX | linkedin.com/in/alexj
    
    PROFESSIONAL SUMMARY
    Results-oriented Software Engineer with 6 years experience building scalable web services.
    
    WORK EXPERIENCE
    Senior Developer at TechWave | Jan 2022 - Present
    • Architected microservices platform using FastAPI and PostgreSQL, reducing latency by 45%.
    • Spearheaded team of 5 engineers to deliver 12 core product features ahead of schedule.
    • Automated CI/CD deployment pipelines saving 15 engineering hours weekly.
    
    EDUCATION
    B.S. in Computer Science - University of Texas at Austin (2020)
    
    SKILLS
    Python, FastAPI, Docker, Kubernetes, PostgreSQL, Redis, AWS
    """

    analysis = ATSAnalyzer.analyze(sample_text)

    assert analysis["overall_score"] >= 70
    assert "disclaimer" in analysis
    assert "not an official score" in analysis["disclaimer"].lower()

    cats = analysis["categories"]
    assert cats["contact_info"]["score"] >= 12
    assert cats["section_completeness"]["score"] >= 20
    assert cats["measurable_achievements"]["score"] >= 10
    assert cats["readability_formatting"]["score"] >= 10

    # Verify rubric explanations are present
    for cat_data in cats.values():
        assert "rubric_explanation" in cat_data
        assert "percentage" in cat_data


def test_ats_analyzer_with_job_description_keyword_matching():
    sample_text = """
    Devon Lee - DevOps Engineer
    devon@example.com | 555-222-3333 | San Francisco, CA
    EXPERIENCE
    • Deployed Kubernetes clusters and configured Docker containers on AWS.
    • Automated CI/CD pipelines using GitHub Actions.
    SKILLS
    Kubernetes, Docker, Python, Linux, Terraform
    """
    job_desc = "Seeking a DevOps Engineer proficient in Kubernetes, Docker, Terraform, and Python. Experience with Prometheus is a plus."

    analysis = ATSAnalyzer.analyze(sample_text, job_desc)

    assert analysis["categories"]["job_relevance"]["has_job_description"] is True
    matched_terms = [k["term"] for k in analysis["matched_keywords"]]
    assert "kubernetes" in matched_terms
    assert "docker" in matched_terms
    assert "terraform" in matched_terms
    assert "python" in matched_terms

    # Check evidence snippet is provided
    for match in analysis["matched_keywords"]:
        assert len(match["evidence"]) > 0


def test_ats_analyzer_generates_prioritized_suggestions():
    # Incomplete resume missing contact info and sections
    sparse_text = "I did some programming in Python for two years."
    analysis = ATSAnalyzer.analyze(sparse_text)

    assert analysis["overall_score"] < 50
    assert len(analysis["suggestions"]) > 0
    priorities = {s["priority"] for s in analysis["suggestions"]}
    assert "High" in priorities


# ==============================================================================
# 3. HTTP Integration Route Tests
# ==============================================================================

def test_scan_and_analyze_endpoint_with_docx(auth_client):
    client, _ = auth_client
    docx_bytes = make_docx_bytes([
        "Marcus Vance - Cloud Engineer",
        "marcus@example.com | 555-321-4321 | Denver, CO",
        "PROFESSIONAL SUMMARY",
        "Cloud engineer specializing in high-throughput APIs.",
        "WORK EXPERIENCE",
        "Lead Engineer | 2021 - Present",
        "• Scaled cloud databases cutting latency by 35%.",
        "EDUCATION",
        "B.S. in Software Engineering",
        "SKILLS",
        "Python, Docker, Kubernetes, SQL",
    ])

    response = client.post(
        f"{settings.api_v1_prefix}/analysis/scan-and-analyze",
        files={"file": ("resume.docx", io.BytesIO(docx_bytes), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
        data={"job_description": "Looking for Python, Docker, and Kubernetes expertise."},
    )

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["filename"] == "resume.docx"
    assert data["overall_score"] > 50
    assert len(data["matched_keywords"]) > 0
    assert len(data["examples"]) > 0


def test_scan_and_analyze_requires_authentication():
    with TestClient(app) as unauth_client:
        response = unauth_client.post(
            f"{settings.api_v1_prefix}/analysis/scan-and-analyze",
            files={"file": ("test.pdf", io.BytesIO(b"sample content"), "application/pdf")},
        )
        assert response.status_code == 401


def test_score_existing_resume_record(auth_client, ats_test_db):
    client, user_id = auth_client

    with ats_test_db() as db:
        resume = Resume(
            user_id=user_id,
            title="My Saved Resume",
            target_job="Lead Architect",
            resume_data={
                "personal": {
                    "fullName": "Elena Rostova",
                    "email": "elena@example.com",
                    "phone": "555-999-0000",
                    "location": "Boston, MA",
                },
                "summary": "Accomplished systems architect with 7 years experience.",
                "experience": [
                    {
                        "title": "Principal Architect",
                        "company": "DataCorp",
                        "description": "• Architected distributed streaming pipeline reducing latency by 40%.",
                    }
                ],
                "skills": [{"category": "Languages", "items": "Python, Go, C++"}],
            },
        )
        db.add(resume)
        db.commit()
        db.refresh(resume)
        resume_id = resume.id

    response = client.post(
        f"{settings.api_v1_prefix}/analysis/score",
        json={"resume_id": resume_id, "job_description": "Python architect needed."},
    )

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["overall_score"] > 50
    assert data["filename"] == "My Saved Resume"
