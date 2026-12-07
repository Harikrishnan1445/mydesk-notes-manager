import time

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import config
from ..database import get_db
from ..deps import get_current_user
from ..models import Avatar, Note, User
from ..schemas import AccountOut, PasswordChangeIn, ProfileUpdateIn
from ..security import hash_password, verify_password

router = APIRouter(prefix="/api/account", tags=["account"])

# <img> tags cannot send a login token, so serving the picture itself is public (by user id).
public_router = APIRouter(prefix="/api/avatars", tags=["account"])


def _account_out(db: Session, user: User) -> AccountOut:
    count = db.scalar(select(func.count(Note.id)).where(Note.user_id == user.id)) or 0
    return AccountOut(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        avatar_url=user.avatar_url,
        created_at=user.created_at,
        notes_count=count,
    )


@router.get("", response_model=AccountOut)
def get_account(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _account_out(db, user)


@router.put("", response_model=AccountOut)
def update_profile(data: ProfileUpdateIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    email = data.email.lower()
    clash = db.scalar(select(User).where(User.email == email, User.id != user.id))
    if clash:
        raise HTTPException(status.HTTP_409_CONFLICT, "That email is already in use.")
    user.full_name = data.full_name
    user.email = email  # account created date is read-only, so it is not editable here
    db.commit()
    db.refresh(user)
    return _account_out(db, user)


@router.post("/password")
def change_password(data: PasswordChangeIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Current password is incorrect.")
    if verify_password(data.new_password, user.password_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "New password must be different from the current one.")
    user.password_hash = hash_password(data.new_password)
    db.commit()
    return {"detail": "Password updated."}  # user stays logged in on this device


@router.post("/avatar", response_model=AccountOut)
async def upload_avatar(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """The React cropper sends the already-cropped image here; it is stored in the database."""
    if file.content_type not in config.ALLOWED_AVATAR_TYPES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Only JPG, PNG or WEBP images are allowed.")
    data = await file.read(config.MAX_AVATAR_BYTES + 1)
    if len(data) > config.MAX_AVATAR_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "Image must be 2 MB or smaller.")
    if not data:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The image is empty.")

    avatar = db.get(Avatar, user.id)
    if avatar:
        avatar.content_type = file.content_type
        avatar.data = data
    else:
        db.add(Avatar(user_id=user.id, content_type=file.content_type, data=data))

    # ?v=... changes on every upload so browsers do not show the old picture from cache
    user.avatar_url = f"/api/avatars/{user.id}?v={int(time.time())}"
    db.commit()
    db.refresh(user)
    return _account_out(db, user)


@public_router.get("/{user_id}")
def get_avatar(user_id: int, db: Session = Depends(get_db)):
    avatar = db.get(Avatar, user_id)
    if avatar is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No avatar.")
    return Response(
        content=bytes(avatar.data),
        media_type=avatar.content_type,
        headers={"Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff"},
    )
