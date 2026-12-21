from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from ..database import get_db
from ..dependencies import get_current_user
from ..models import User
from ..schemas import ChangePassword, Token, UserCreate, UserLogin, UserOut, split_identifier
from ..security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


def _authenticate(db: Session, identifier: str, password: str) -> User | None:
    # Identifier is whatever the user registered with: email or phone.
    try:
        email, phone = split_identifier(identifier)
    except ValueError:
        return None
    if email:
        user = db.query(User).filter(User.email == email).first()
    else:
        user = db.query(User).filter(User.phone == phone).first()
    if user is None or not user.is_active:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user


def _token_for(user: User) -> Token:
    return Token(
        access_token=create_access_token(user.id, user.role),
        token_type="bearer",
        role=user.role,
    )


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(data: UserCreate, db: Session = Depends(get_db)):
    if data.email:
        existing = db.query(User).filter(User.email == str(data.email).lower()).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered"
            )
    if data.phone:
        existing = db.query(User).filter(User.phone == data.phone).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Phone number already registered",
            )
    # Role is NOT taken from the request. Everyone who registers
    # here becomes a customer. An admin is created with
    # scripts/create_admin.py - otherwise anyone could make
    # themselves the seller.
    user = User(
        name=data.name.strip() if data.name else None,
        email=str(data.email).lower() if data.email else None,
        phone=data.phone,
        address=data.address,
        hashed_password=hash_password(data.password),
        role="customer",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=Token)
def login_json(data: UserLogin, db: Session = Depends(get_db)):
    # JSON login - this is what the frontend calls:
    # POST /auth/login with {"identifier": ..., "password": ...}
    # where identifier is the email or phone used at registration.
    user = _authenticate(db, data.identifier, data.password)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/phone or password",
        )
    return _token_for(user)


@router.post("/login-json", response_model=Token)
def login_json_alias(data: UserLogin, db: Session = Depends(get_db)):
    # Same as /auth/login, kept as an alias for clarity.
    return login_json(data, db)


@router.post("/login-form", response_model=Token)
def login_form(
    form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)
):
    # OAuth2 form login (username = email). Used by Swagger /docs
    # "Authorize" button. The frontend does NOT use this one.
    user = _authenticate(db, form.username, form.password)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/phone or password",
        )
    return _token_for(user)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.post("/change-password")
def change_password(
    data: ChangePassword,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(data.current_password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )
    user.hashed_password = hash_password(data.new_password)
    db.commit()
    return {"message": "Password changed."}
