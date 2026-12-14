from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from .config import settings

connect_args = {}
if settings.database_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
elif settings.DB_SSL:
    # Cloud MySQL (TiDB Cloud etc.) only accepts TLS connections.
    connect_args = {"ssl_verify_cert": True, "ssl_verify_identity": True}

# pool_pre_ping + recycle: cloud databases close idle connections,
# without this the first request after a quiet period can fail.
engine = create_engine(
    settings.database_url,
    connect_args=connect_args,
    pool_pre_ping=True,
    pool_recycle=280,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
