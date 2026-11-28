
import asyncio
from sqlalchemy import text

from app.core.config import settings
from app.core.database import (
    Base,
    SessionLocal,
    check_database_connection,
    create_database_engine,
    engine,
    get_db,
    normalize_database_url,
)
from app.models import Resume


def test_normalize_database_url_converts_postgres_scheme():
    assert (
        normalize_database_url("postgres://user:pass@host:5432/db")
        == "postgresql+psycopg://user:pass@host:5432/db"
    )
    assert (
        normalize_database_url("postgresql://user:pass@host:5432/db")
        == "postgresql+psycopg://user:pass@host:5432/db"
    )
    assert (
        normalize_database_url(' "postgres://user:pass@host:5432/db" ')
        == "postgresql+psycopg://user:pass@host:5432/db"
    )
    assert (
        normalize_database_url("postgresql://user:p@ss@@host:5432/db")
        == "postgresql+psycopg://user:p%40ss%40@host:5432/db"
    )


def test_create_database_engine_sslmode_for_render_internal_and_external(monkeypatch):
    monkeypatch.setattr(
        settings,
        "database_url",
        "postgres://user:pass@dpg-12345-a/resumez",
    )
    internal_engine = create_database_engine()
    assert internal_engine is not None
    internal_engine.dispose()

    monkeypatch.setattr(
        settings,
        "database_url",
        "postgres://user:pass@dpg-12345-a.oregon-postgres.render.com/resumez",
    )
    external_engine = create_database_engine()
    assert external_engine is not None
    external_engine.dispose()

    monkeypatch.setattr(
        settings,
        "database_url",
        "postgresql://postgres.ref:pass@aws-0-ap-south-1.pooler.supabase.com:6543/postgres",
    )
    supabase_pooler_engine = create_database_engine()
    assert supabase_pooler_engine is not None
    supabase_pooler_engine.dispose()


def test_database_layer_initializes():
    assert Base is not None

    if settings.database_url:
        assert engine is not None
        assert SessionLocal is not None
    else:
        assert engine is None
        assert SessionLocal is None


def test_database_connection():
    if not settings.database_url:
        return

    assert check_database_connection() is True


def test_resumes_table_is_registered():
    assert Resume.__tablename__ == "resumes"
    assert "resumes" in Base.metadata.tables


def test_get_db_session_lifecycle():
    assert SessionLocal is not None

    generator = get_db()
    db = next(generator)

    try:
        result = db.execute(text("SELECT 1")).scalar_one()
        assert result == 1
    finally:
        generator.close()


def test_lifespan_initializes_db_when_engine_present(monkeypatch):
    import app.main as main_module

    called = {"init": 0, "disposed": 0}

    def fake_init_db():
        called["init"] += 1

    class FakeEngine:
        def dispose(self):
            called["disposed"] += 1

    monkeypatch.setattr(main_module, "init_db", fake_init_db)
    monkeypatch.setattr(main_module, "engine", FakeEngine())

    async def run_lifespan():
        async with main_module.lifespan(main_module.app):
            pass

    asyncio.run(run_lifespan())
    assert called["init"] == 1
    assert called["disposed"] == 1
