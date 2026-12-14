"""Seed demo data: the seller account + 8 sample products.

Run from the backend/ folder:

    python scripts/seed_demo.py

It reads DATABASE_URL / SECRET_KEY from .env, same as the API
(XAMPP MySQL by default). Safe to run twice.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.database import Base, SessionLocal, engine
from app.seed import seed_demo_data


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        print(seed_demo_data(db))
    finally:
        db.close()


if __name__ == "__main__":
    main()
