from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserCreate(BaseModel):
    # Matches what Istiak's register page sends: name, email, password.
    # No role field on purpose - register always creates a customer.
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    phone: str | None = Field(default=None, max_length=20)


class UserLogin(BaseModel):
    # Matches what Istiak's login page sends: JSON {email, password}
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    phone: str | None
    role: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    # Exactly what Istiak's login page expects:
    # {access_token, token_type, role}
    access_token: str
    token_type: str = "bearer"
    role: str
