from sqlalchemy import create_engine, event
from sqlalchemy.orm import declarative_base, sessionmaker
import os
from dotenv import load_dotenv

import config

load_dotenv()

# PostgreSQL (production) or SQLite (local dev)
DATABASE_URL = os.getenv("DATABASE_URL")

if DATABASE_URL:
    # Fix postgres:// → postgresql:// (some providers use the old format)
    if DATABASE_URL.startswith("postgres://"):
        DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

    # PostgreSQL engine
    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True,
        pool_recycle=300,
        pool_size=20,
        max_overflow=10,
        pool_timeout=30,
        connect_args={"options": "-c statement_timeout=30000"},
    )
    print(f"✓ Connected to PostgreSQL database")
else:
    # Local development - use SQLite
    os.makedirs("data", exist_ok=True)
    SQLALCHEMY_DATABASE_URL = "sqlite:///./data/telegram_feed.db"
    engine = create_engine(
        SQLALCHEMY_DATABASE_URL,
        connect_args={"check_same_thread": False}
    )
    print(f"✓ Using local SQLite database: {SQLALCHEMY_DATABASE_URL}")

    # SQLite does not enforce foreign keys by default
    @event.listens_for(engine, "connect")
    def set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
