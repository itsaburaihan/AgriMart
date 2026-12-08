from datetime import datetime
from typing import Literal

from pydantic import AliasChoices, BaseModel, ConfigDict, EmailStr, Field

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


class UserCreate(BaseModel):
    # Istiak's register page sends full_name, not name:
    #   postJson("/auth/register", {full_name, email, password})
    # Accept either key; the stored field is always `name`.
    # No role field on purpose - register always creates a customer.
    name: str = Field(
        min_length=2,
        max_length=120,
        validation_alias=AliasChoices("name", "full_name"),
    )
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    phone: str | None = Field(default=None, max_length=20)
    address: str | None = Field(default=None, max_length=500)


class UserLogin(BaseModel):
    # Matches what Istiak's login page sends: JSON {email, password}
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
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

    model_config = ConfigDict(from_attributes=True)


class CartOut(BaseModel):
    items: list[CartItemOut]
    total: int


# ---------------------------------------------------------------- orders


class OrderCreate(BaseModel):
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

    model_config = ConfigDict(from_attributes=True)


class OrderStatusUpdate(BaseModel):
    status: Literal["Pending", "Processing", "Shipped", "Delivered", "Cancelled"]
