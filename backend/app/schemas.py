from datetime import datetime
from typing import Literal

import re

from pydantic import AliasChoices, BaseModel, ConfigDict, EmailStr, Field, model_validator

CATEGORIES = [
    "Grains",
    "Vegetables",
    "Fruits",
    "Seeds",
    "Fertilizer",
    "Oils",
    "Dairy",
    "Spices",
]

ORDER_STATUSES = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"]


BD_PHONE_RE = re.compile(r"^01[3-9]\d{8}$")
EMAIL_RE = re.compile(r"^\S+@\S+\.\S+$")


def split_identifier(identifier: str) -> tuple[str | None, str | None]:
    """One box, either an email or an 11-digit Bangladeshi phone number.

    Returns (email, phone); exactly one of them is set.
    """
    value = identifier.strip()
    if "@" in value:
        if not EMAIL_RE.match(value):
            raise ValueError("Enter a valid email address.")
        return value.lower(), None
    if not BD_PHONE_RE.match(value):
        raise ValueError("Enter a valid email or an 11-digit phone number (01XXXXXXXXX).")
    return None, value


class UserCreate(BaseModel):
    # Simple registration: one identifier box (email OR 11-digit BD
    # phone) + password. Full name and delivery address are added
    # later in profile settings, so they are optional here. The old
    # payload ({full_name, email, phone, address, password}) is still
    # accepted. No role field on purpose - register always creates a
    # customer.
    identifier: str | None = Field(default=None, max_length=255)
    name: str | None = Field(
        default=None,
        min_length=2,
        max_length=120,
        validation_alias=AliasChoices("name", "full_name"),
    )
    email: EmailStr | None = None
    password: str = Field(min_length=8, max_length=128)
    phone: str | None = Field(default=None, max_length=20)
    address: str | None = Field(default=None, max_length=500)

    @model_validator(mode="after")
    def resolve_identifier(self):
        if self.identifier:
            email, phone = split_identifier(self.identifier)
            self.email = self.email or email
            self.phone = self.phone or phone
        if self.phone and not BD_PHONE_RE.match(self.phone.strip()):
            raise ValueError("Enter an 11-digit phone number (01XXXXXXXXX).")
        if self.phone:
            self.phone = self.phone.strip()
        if not self.email and not self.phone:
            raise ValueError("Enter your email or phone number.")
        return self


class UserLogin(BaseModel):
    # Login with the same identifier used at registration: email or
    # phone. The old {email, password} payload still works.
    identifier: str = Field(
        validation_alias=AliasChoices("identifier", "email", "phone"),
        max_length=255,
    )
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    id: int
    name: str | None
    email: EmailStr | None
    phone: str | None
    address: str | None = None
    role: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class UserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, max_length=20)
    address: str | None = Field(default=None, max_length=500)


class ChangePassword(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=72)


class Token(BaseModel):
    # Exactly what Istiak's login page expects:
    # {access_token, token_type, role}
    access_token: str
    token_type: str = "bearer"
    role: str


# ---------------------------------------------------------------- products


class ProductCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    category: str = Field()
    description: str | None = Field(default=None, max_length=2000)
    price: int = Field(gt=0)
    unit: str = Field(default="piece", max_length=20)
    stock: int = Field(default=0, ge=0)
    image_url: str | None = Field(default=None, max_length=500)
    is_active: bool = True

    def model_post_init(self, __context):
        if self.category not in CATEGORIES:
            raise ValueError(f"category must be one of: {', '.join(CATEGORIES)}")


class ProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    category: str | None = Field(default=None)
    description: str | None = Field(default=None, max_length=2000)
    price: int | None = Field(default=None, gt=0)
    unit: str | None = Field(default=None, max_length=20)
    stock: int | None = Field(default=None, ge=0)
    image_url: str | None = Field(default=None, max_length=500)
    is_active: bool | None = None

    def model_post_init(self, __context):
        if self.category is not None and self.category not in CATEGORIES:
            raise ValueError(f"category must be one of: {', '.join(CATEGORIES)}")


class ProductOut(BaseModel):
    id: int
    name: str
    category: str
    description: str | None
    price: int
    unit: str
    stock: int
    image_url: str | None
    is_active: bool
    created_by: int | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------- cart


class CartItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(default=1, gt=0)


class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=0)


class CartItemOut(BaseModel):
    id: int
    product_id: int
    name: str
    price: int
    image_url: str | None
    quantity: int
    subtotal: int
    # Available stock, so the cart page can disable "+" at the limit.
    stock: int = 0

    model_config = ConfigDict(from_attributes=True)


class CartOut(BaseModel):
    items: list[CartItemOut]
    total: int


# ---------------------------------------------------------------- orders


class OrderCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=120)
    address: str = Field(min_length=1, max_length=500)
    phone: str = Field(min_length=1, max_length=20)
    payment_method: str = Field(default="cod", max_length=20)


class OrderItemOut(BaseModel):
    id: int
    product_id: int
    name: str
    price: int
    quantity: int
    subtotal: int

    model_config = ConfigDict(from_attributes=True)


class OrderStatusHistoryOut(BaseModel):
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class OrderOut(BaseModel):
    id: int
    user_id: int
    customer_name: str | None = None
    total: int
    status: str
    address: str | None
    phone: str | None
    payment_method: str
    created_at: datetime
    items: list[OrderItemOut] = []
    history: list[OrderStatusHistoryOut] = []

    model_config = ConfigDict(from_attributes=True)


class OrderStatusUpdate(BaseModel):
    status: Literal["Pending", "Processing", "Shipped", "Delivered", "Cancelled"]
