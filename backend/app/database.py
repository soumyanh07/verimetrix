
import os
import ssl
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import declarative_base, sessionmaker


# Load backend/.env
ENV_FILE = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(ENV_FILE)

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is missing from backend/.env")


# Configure PostgreSQL URL for the pg8000 driver
database_url = make_url(DATABASE_URL)

database_url = database_url.set(
    drivername="postgresql+pg8000"
)

# Remove connection parameters unsupported by pg8000
query_params = dict(database_url.query)
query_params.pop("sslmode", None)
query_params.pop("channel_binding", None)

database_url = database_url.set(
    query=query_params
)


# Create SQLAlchemy engine with SSL enabled
engine = create_engine(
    database_url,
    pool_pre_ping=True,
    pool_recycle=300,
    connect_args={
        "ssl_context": ssl.create_default_context()
    },
)


# Database session
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


# SQLAlchemy base model
Base = declarative_base()


# Database dependency for FastAPI
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Database connection health check
def check_database_connection():
    with engine.connect() as connection:
        return connection.execute(
            text("SELECT 1")
        ).scalar_one()
