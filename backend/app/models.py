from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from .database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=True)
    email = Column(String(255), unique=True, index=True, nullable=True)
    phone = Column(String(20), unique=True, index=True, nullable=True)
    address = Column(Text, nullable=True)
    hashed_password = Column(String(255), nullable=False)
    # "admin" = the single seller, "customer" = buyer. Register always
    # creates "customer" - see routers/auth.py. Admin is made with
    # scripts/create_admin.py or scripts/seed_demo.py, never from a
    # public request.
    role = Column(String(20), nullable=False, default="customer")
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(
        DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    category = Column(String(40), nullable=False, index=True)
    description = Column(Text, nullable=True)
    # Price in BDT (whole taka, no paisa).
    price = Column(Integer, nullable=False)
    # Selling unit, e.g. "kg", "packet", "bag", "litre", "piece".
    unit = Column(String(20), nullable=False, default="piece")
    stock = Column(Integer, nullable=False, default=0)
    image_url = Column(String(500), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(
        DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    updated_at = Column(
        DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class CartItem(Base):
    __tablename__ = "cart_items"
    __table_args__ = (UniqueConstraint("user_id", "product_id", name="uq_cart_user_product"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Integer, nullable=False, default=1)
    created_at = Column(
        DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    # Total in BDT (whole taka).
    total = Column(Integer, nullable=False)
    # Pending / Processing / Shipped / Delivered / Cancelled
    status = Column(String(20), nullable=False, default="Pending", index=True)
    address = Column(Text, nullable=True)
    phone = Column(String(20), nullable=True)
    # "cod" (cash on delivery) for now. No payment gateway yet.
    payment_method = Column(String(20), nullable=False, default="cod")
    created_at = Column(
        DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    # Who placed the order (for the seller's order list).
    user = relationship("User")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    # Snapshot of the product at order time, so the order stays
    # correct even if the product is later edited or deleted.
    name = Column(String(120), nullable=False)
    price = Column(Integer, nullable=False)
    quantity = Column(Integer, nullable=False)


class OrderStatusHistory(Base):
    """One row per status change, for the customer's tracking timeline."""
    __tablename__ = "order_status_history"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False, index=True)
    status = Column(String(20), nullable=False)
    created_at = Column(
        DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )
