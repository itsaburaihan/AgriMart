"""Create the single seller (admin) account.

Register on the website always creates a customer, so the seller
must be created from here. Run from the backend/ folder:

    python scripts/create_admin.py "Seller Name" seller@example.com "password123"

It reads DATABASE_URL / SECRET_KEY from .env, same as the API.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.database import Base, SessionLocal, engine
from app.models import User
from app.security import hash_password


def main() -> None:
    if len(sys.argv) != 4:
        print('Usage: python scripts/create_admin.py "Name" email@example.com "password"')
        raise SystemExit(1)
    name, email, password = sys.argv[1], sys.argv[2].strip().lower(), sys.argv[3]
    if len(password) < 8:
        print("Password must be at least 8 characters.")
        raise SystemExit(1)

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email == email).first()
        if existing:
            existing.role = "admin"
            existing.is_active = True
            db.commit()
            print(f"Updated {email} to admin.")
            return
        user = User(
            name=name,
            email=email,
            hashed_password=hash_password(password),
            role="admin",
            is_active=True,
        )
        db.add(user)
        db.commit()
        print(f"Created admin {email} (id {user.id}).")
    finally:
        db.close()


if __name__ == "__main__":
    main()
