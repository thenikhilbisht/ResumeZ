
from fastapi import HTTPException
from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    pass


def normalize_database_url(raw_url: str) -> str:
    """
    Safely normalize database connection strings for cloud providers and Supabase.
    - Converts legacy 'postgres://' (from Render/Heroku) to 'postgresql://'.
    - Ensures PostgreSQL uses the psycopg v3 driver ('postgresql+psycopg://') when
      no explicit driver dialect is provided in the URL.
    """
    url = raw_url.strip()
    if len(url) >= 2 and url[0] == url[-1] and url[0] in ('"', "'"):
        url = url[1:-1].strip()
    if not url:
        return ""

    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://") :]

    if url.startswith("postgresql://") and not url.startswith("postgresql+"):
        url = "postgresql+psycopg://" + url[len("postgresql://") :]

    # Percent-encode unencoded '@' characters in the password portion of the URL
    # (common when database passwords contain '@' and are pasted directly).
    if "://" in url:
        scheme, rest = url.split("://", 1)
        authority, slash, path_and_query = rest.partition("/")
        if "@" in authority:
            userinfo, hostport = authority.rsplit("@", 1)
            if ":" in userinfo:
                username, password = userinfo.split(":", 1)
                if "@" in password:
                    password = password.replace("@", "%40")
                    userinfo = f"{username}:{password}"
                    url = f"{scheme}://{userinfo}@{hostport}{slash}{path_and_query}"

    return url


def create_database_engine():
    normalized_url = normalize_database_url(settings.database_url)
    if not normalized_url:
        return None

    engine_kwargs = {
        "pool_pre_ping": True,
        "pool_recycle": 300,
    }

    if normalized_url.startswith("sqlite"):
        engine_kwargs["connect_args"] = {
            "timeout": 15,
            "check_same_thread": False,
        }
    elif "pg8000" in normalized_url:
        # pg8000 dialect takes 'timeout'
        engine_kwargs["connect_args"] = {"timeout": 15}
        engine_kwargs["pool_size"] = 5
        engine_kwargs["max_overflow"] = 10
    elif normalized_url.startswith("postgresql"):
        # psycopg (v3) and psycopg2 dialects take 'connect_timeout'
        connect_args: dict[str, object] = {"connect_timeout": 15}
        if "sslmode=" not in normalized_url:
            requires_ssl = any(
                host_hint in normalized_url
                for host_hint in ("supabase", ".render.com", "neon.tech", "amazonaws.com")
            )
            connect_args["sslmode"] = "require" if requires_ssl else "prefer"
        if "psycopg" in normalized_url and (":6543" in normalized_url or "pooler.supabase.com" in normalized_url):
            # Disable server-side prepared statements for Supabase PgBouncer transaction poolers
            connect_args["prepare_threshold"] = None
        engine_kwargs["connect_args"] = connect_args
        engine_kwargs["pool_size"] = 5
        engine_kwargs["max_overflow"] = 10

    return create_engine(normalized_url, **engine_kwargs)


engine = create_database_engine()

SessionLocal = (
    sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
    )
    if engine is not None
    else None
)


def check_database_connection() -> bool:
    if engine is None:
        return False

    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    return True


def get_db():
    if SessionLocal is None:
        raise HTTPException(
            status_code=503,
            detail="Database is not configured on the backend server. Set DATABASE_URL in environment variables.",
        )

    db: Session = SessionLocal()

    try:
        yield db
    finally:
        db.close()
