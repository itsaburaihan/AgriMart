from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..dependencies import get_current_user
from ..models import User
from ..schemas import BD_PHONE_RE, UserOut, UserUpdate

router = APIRouter(prefix="/users", tags=["users"])


@router.put("/me", response_model=UserOut)
def update_me(
    data: UserUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Only update the fields the request actually sent.
    if data.name is not None:
        user.name = data.name.strip()
    if data.phone is not None:
        phone = data.phone.strip()
        if phone and not BD_PHONE_RE.match(phone):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Enter an 11-digit phone number (01XXXXXXXXX).",
            )
        if phone and phone != user.phone:
            taken = (
                db.query(User)
                .filter(User.phone == phone, User.id != user.id)
                .first()
            )
            if taken:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Phone number already registered",
                )
        user.phone = phone or None
    if data.address is not None:
        user.address = data.address
    db.commit()
    db.refresh(user)
    return user
