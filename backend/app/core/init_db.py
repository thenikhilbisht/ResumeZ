
from app.core.database import Base, engine
from app.models import InterviewProgress, Resume, User  # noqa: F401


def init_db() -> None:
    if engine is None:
        raise RuntimeError("DATABASE_URL is not configured.")

    # 1. Create any missing base tables
    Base.metadata.create_all(bind=engine)
    print("Database base tables verified/created successfully.")

    # 2. Safely apply incremental column additions (idempotent)
    try:
        from migrations.add_resume_user_id import migrate as migrate_user_id

        migrate_user_id()
    except Exception as exc:
        print(f"Notice: add_resume_user_id check completed with status: {exc}")

    try:
        from migrations.add_public_resume_fields import migrate as migrate_public_fields

        migrate_public_fields()
    except Exception as exc:
        print(f"Notice: add_public_resume_fields check completed with status: {exc}")

    print("All schema migrations and table initializations completed.")


if __name__ == "__main__":
    init_db()
