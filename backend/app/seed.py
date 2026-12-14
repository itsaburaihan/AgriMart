"""Demo seed data: the seller account + 8 sample products.

Used by scripts/seed_demo.py locally, and by the API itself on startup
when AUTO_SEED=true (cloud deploy, where there is no shell to run the
script). Safe to run twice - existing products are kept, and any
missing description/image is filled in.
"""
from sqlalchemy.orm import Session

from .models import Product, User
from .security import hash_password

SELLER_NAME = "Abu Rayhan"
SELLER_EMAIL = "seller@agrimart.com"
SELLER_PASSWORD = "seller123"

# (name, category, price BDT, unit, stock, description, image in frontend public/)
SAMPLE_PRODUCTS = [
    ("Miniket Rice 5kg", "Grains", 460, "kg", 120,
     "Fine Miniket rice, freshly milled and packed in a 5kg bag. Good for daily family meals.",
     "/images/rice.jpg"),
    ("Hybrid Tomato Seeds", "Seeds", 180, "packet", 8,
     "High-yield hybrid tomato seeds for winter season. One packet is enough for a home garden bed.",
     "/images/tomato-seeds.jpg"),
    ("Organic Compost 10kg", "Fertilizer", 650, "bag", 34,
     "Organic compost made from cow dung and kitchen waste. Improves soil health without chemicals.",
     "/images/compost.jpg"),
    ("Himsagar Mango 5kg", "Fruits", 750, "kg", 5,
     "Sweet Himsagar mangoes from the orchard, naturally ripened. Sold in a 5kg crate.",
     "/images/mango.jpg"),
    ("Mustard Oil 1L", "Oils", 320, "litre", 60,
     "Cold-pressed mustard oil in a 1 litre bottle. Strong aroma, no added colour.",
     "/images/mustard-oil.jpg"),
    ("Red Lentil (Masur) 2kg", "Grains", 290, "kg", 75,
     "Cleaned red lentil (masur dal) in a 2kg pack. Cooks fast and needs no soaking.",
     "/images/lentil.jpg"),
    ("Urea Fertilizer 5kg", "Fertilizer", 240, "bag", 9,
     "Urea fertilizer for paddy and vegetable fields, packed in a 5kg bag.",
     "/images/fertilizer.jpg"),
    ("Cucumber Seeds", "Seeds", 120, "packet", 48,
     "Cucumber seeds with high germination rate, suitable for trellis and ground planting.",
     "/images/cucumber.jpg"),
]


def seed_demo_data(db: Session) -> str:
    """Create the seller + sample products if missing. Returns a summary."""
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
    elif seller.role != "admin":
        seller.role = "admin"
        db.commit()

    added = 0
    updated = 0
    for name, category, price, unit, stock, description, image_url in SAMPLE_PRODUCTS:
        existing = db.query(Product).filter(Product.name == name).first()
        if existing:
            # Fill in description/image for products seeded earlier
            # without them; never touch price or stock.
            changed = False
            if not existing.description:
                existing.description = description
                changed = True
            if not existing.image_url:
                existing.image_url = image_url
                changed = True
            if changed:
                updated += 1
            continue
        db.add(
            Product(
                name=name,
                category=category,
                price=price,
                unit=unit,
                stock=stock,
                description=description,
                image_url=image_url,
                created_by=seller.id,
            )
        )
        added += 1
    db.commit()
    return (
        f"Seed done: seller {SELLER_EMAIL}, {added} new product(s), "
        f"{updated} updated, {len(SAMPLE_PRODUCTS) - added - updated} unchanged."
    )
