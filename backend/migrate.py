"""
Standalone database initialization and migration script for ResumeZ AI.
Verifies connectivity to Supabase PostgreSQL, creates any missing tables,
and applies all column additions safely without data loss.

Usage:
    python migrate.py
"""
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_DIR))

from app.core.init_db import init_db

if __name__ == "__main__":
    print("Executing ResumeZ AI database migration and schema setup...")
    init_db()
    print("Migration finished successfully.")
