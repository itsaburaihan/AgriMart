from sqlalchemy import create_engine, inspect, text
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


def ensure_user_columns_nullable():
    """Simple registration allows phone-only accounts with no name yet,
    so users.name and users.email must accept NULL. Fresh databases get
    that from the model; existing MySQL tables (XAMPP, TiDB) need this
    one-time ALTER, which is a no-op once the columns are nullable."""
    if engine.dialect.name != "mysql":
        return
    columns = {c["name"]: c for c in inspect(engine).get_columns("users")}
    alters = []
    if columns.get("name") and not columns["name"]["nullable"]:
        alters.append("ALTER TABLE users MODIFY name VARCHAR(120) NULL")
    if columns.get("email") and not columns["email"]["nullable"]:
        alters.append("ALTER TABLE users MODIFY email VARCHAR(255) NULL")
    if alters:
        with engine.begin() as conn:
            for statement in alters:
                conn.execute(text(statement))
