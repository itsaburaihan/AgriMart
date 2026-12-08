"""Seed demo data: the seller account + 8 sample products.

Run from the backend/ folder:

    python scripts/seed_demo.py

It reads DATABASE_URL / SECRET_KEY from .env, same as the API
(XAMPP MySQL by default). Safe to run twice - it skips anything
that already exists.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.database import Base, SessionLocal, engine
from app.models import Product, User
from app.security import hash_password

SELLER_NAME = "Abu Rayhan"
SELLER_EMAIL = "seller@agrimart.com"
SELLER_PASSWORD = "seller123"

# (name, category, price BDT, unit, stock)
SAMPLE_PRODUCTS = [
    ("Miniket Rice 5kg", "Grains", 460, "kg", 120),
    ("Hybrid Tomato Seeds", "Seeds", 180, "packet", 8),
    ("Organic Compost 10kg", "Fertilizer", 650, "bag", 34),
    ("Himsagar Mango 5kg", "Fruits", 750, "kg", 5),
    ("Mustard Oil 1L", "Oils", 320, "litre", 60),
    ("Red Lentil (Masur) 2kg", "Grains", 290, "kg", 75),
    ("Urea Fertilizer 5kg", "Fertilizer", 240, "bag", 9),
    ("Cucumber Seeds", "Seeds", 120, "packet", 48),
]


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seller = db.query(User).filter(User.email == SELLER_EMAIL).first()
        if seller is None:
            seller = User(
                name=SELLER_NAME,
                email=SELLER_EMAIL,
                hashed_password=hash_password(SELLER_PASSWORD),
                role="admin",
                is_active=True,
            )
            db.add(seller)
            db.commit()
            db.refresh(seller)
            print(f"Created seller {SELLER_EMAIL} (id {seller.id}).")
        else:
            if seller.role != "admin":
                seller.role = "admin"
                db.commit()
            print(f"Seller {SELLER_EMAIL} already exists (id {seller.id}).")

        added = 0
        for name, category, price, unit, stock in SAMPLE_PRODUCTS:
            existing = db.query(Product).filter(Product.name == name).first()
            if existing:
                print(f"  skip: {name} (already exists)")
                continue
            db.add(
                Product(
                    name=name,
                    category=category,
                    price=price,
                    unit=unit,
                    stock=stock,
                    created_by=seller.id,
                )
            )
            added += 1
            print(f"  added: {name} - ৳{price}/{unit}, stock {stock}")
        db.commit()
        print(f"Done. {added} new product(s), {len(SAMPLE_PRODUCTS) - added} skipped.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
