import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import inspect, text
from app.core.database import engine


def migrate() -> None:
    if engine is None:
        raise RuntimeError("DATABASE_URL is not configured.")

    inspector = inspect(engine)
    columns = {
        column["name"]
        for column in inspector.get_columns("resumes")
    }

    with engine.begin() as connection:
        if "is_public" not in columns:
            connection.execute(
                text("ALTER TABLE resumes ADD COLUMN is_public BOOLEAN NOT NULL DEFAULT FALSE")
            )
            print("Added is_public column to resumes table.")
        else:
            print("is_public column already exists.")

        if "public_slug" not in columns:
            connection.execute(
                text("ALTER TABLE resumes ADD COLUMN public_slug VARCHAR(100) NULL UNIQUE")
            )
            connection.execute(
                text("CREATE INDEX IF NOT EXISTS ix_resumes_public_slug ON resumes(public_slug)")
            )
            print("Added public_slug column and index to resumes table.")
        else:
            print("public_slug column already exists.")

        if "public_view_count" not in columns:
            connection.execute(
                text("ALTER TABLE resumes ADD COLUMN public_view_count INTEGER NOT NULL DEFAULT 0")
            )
            print("Added public_view_count column to resumes table.")
        else:
            print("public_view_count column already exists.")

    print("Public resume fields migration completed successfully.")


if __name__ == "__main__":
    migrate()
