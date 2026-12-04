from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_admin
from ..models import Note, User, utcnow
from ..schemas import (
    AdminNoteListOut,
    AdminNoteOut,
    AdminStatsOut,
    AdminUserListOut,
    AdminUserOut,
    DailyCount,
    UserStatusIn,
)

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin)])


def _like(term: str) -> str:
    return "%" + term.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"


def _user_out(db: Session, user: User) -> AdminUserOut:
    count = db.scalar(select(func.count(Note.id)).where(Note.user_id == user.id)) or 0
    return AdminUserOut(
        id=user.id, full_name=user.full_name, email=user.email, role=user.role,
        is_active=user.is_active, created_at=user.created_at, notes_count=count,
    )


def _note_out(n: Note) -> AdminNoteOut:
    return AdminNoteOut(
        id=n.id, title=n.title, description=n.description, created_at=n.created_at,
        updated_at=n.updated_at, user_id=n.user_id, user_name=n.owner.full_name, user_email=n.owner.email,
    )


# ---------- Dashboard ----------
@router.get("/stats", response_model=AdminStatsOut)
def stats(db: Session = Depends(get_db)):
    now = utcnow()
    since = now - timedelta(days=7)

    total_users = db.scalar(select(func.count(User.id))) or 0
    active = db.scalar(select(func.count(User.id)).where(User.is_active.is_(True))) or 0
    total_notes = db.scalar(select(func.count(Note.id))) or 0
    notes_7 = db.scalar(select(func.count(Note.id)).where(Note.created_at >= since)) or 0
    users_7 = db.scalar(select(func.count(User.id)).where(User.created_at >= since)) or 0

    # last 7 days chart data (computed in Python so it works on SQLite and Postgres)
    start_day = (now - timedelta(days=6)).replace(hour=0, minute=0, second=0, microsecond=0)
    buckets = {(start_day + timedelta(days=i)).date(): [0, 0] for i in range(7)}
    for (created,) in db.execute(select(Note.created_at).where(Note.created_at >= start_day)):
        if created.date() in buckets:
            buckets[created.date()][0] += 1
    for (created,) in db.execute(select(User.created_at).where(User.created_at >= start_day)):
        if created.date() in buckets:
            buckets[created.date()][1] += 1
    daily = [DailyCount(date=d.isoformat(), notes=v[0], users=v[1]) for d, v in buckets.items()]

    recent_users = db.scalars(select(User).order_by(User.created_at.desc(), User.id.desc()).limit(5)).all()
    recent_notes = db.scalars(select(Note).order_by(Note.created_at.desc(), Note.id.desc()).limit(5)).all()

    return AdminStatsOut(
        total_users=total_users, active_users=active, blocked_users=total_users - active,
        total_notes=total_notes, notes_last_7_days=notes_7, users_last_7_days=users_7, daily=daily,
        recent_users=[_user_out(db, u) for u in recent_users],
        recent_notes=[_note_out(n) for n in recent_notes],
    )


# ---------- Users ----------
@router.get("/users", response_model=AdminUserListOut)
def list_users(
    search: str | None = Query(None, max_length=100),
    status_filter: str = Query("all", alias="status", pattern="^(all|active|blocked)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    q = select(User)
    if search and search.strip():
        like = _like(search)
        q = q.where(or_(User.full_name.ilike(like, escape="\\"), User.email.ilike(like, escape="\\")))
    if status_filter == "active":
        q = q.where(User.is_active.is_(True))
    elif status_filter == "blocked":
        q = q.where(User.is_active.is_(False))

    total = db.scalar(select(func.count()).select_from(q.subquery())) or 0
    users = db.scalars(q.order_by(User.created_at.desc(), User.id.desc()).offset((page - 1) * page_size).limit(page_size)).all()
    return AdminUserListOut(items=[_user_out(db, u) for u in users], total=total, page=page, page_size=page_size)


@router.get("/users/{user_id}", response_model=AdminUserOut)
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found.")
    return _user_out(db, user)


@router.patch("/users/{user_id}/status", response_model=AdminUserOut)
def set_user_status(user_id: int, data: UserStatusIn, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found.")
    if user.id == admin.id or user.role == "admin":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Admin accounts cannot be blocked.")
    user.is_active = data.is_active
    db.commit()
    db.refresh(user)
    return _user_out(db, user)


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found.")
    if user.id == admin.id or user.role == "admin":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Admin accounts cannot be deleted.")
    db.delete(user)  # notes are deleted with the user (cascade)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------- Notes ----------
@router.get("/notes", response_model=AdminNoteListOut)
def list_notes(
    search: str | None = Query(None, max_length=100),
    user_id: int | None = None,
    sort: str = Query("newest", pattern="^(newest|oldest)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    q = select(Note).join(User, Note.user_id == User.id)
    if user_id is not None:
        q = q.where(Note.user_id == user_id)
    if search and search.strip():
        like = _like(search)
        q = q.where(or_(
            Note.title.ilike(like, escape="\\"),
            Note.description.ilike(like, escape="\\"),
            User.email.ilike(like, escape="\\"),
            User.full_name.ilike(like, escape="\\"),
        ))
    total = db.scalar(select(func.count()).select_from(q.subquery())) or 0
    order = (Note.created_at.asc(), Note.id.asc()) if sort == "oldest" else (Note.created_at.desc(), Note.id.desc())
    notes = db.scalars(q.order_by(*order).offset((page - 1) * page_size).limit(page_size)).all()
    return AdminNoteListOut(items=[_note_out(n) for n in notes], total=total, page=page, page_size=page_size)


@router.get("/notes/{note_id}", response_model=AdminNoteOut)
def get_note(note_id: int, db: Session = Depends(get_db)):
    note = db.get(Note, note_id)
    if note is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Note not found.")
    return _note_out(note)


@router.delete("/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(note_id: int, db: Session = Depends(get_db)):
    note = db.get(Note, note_id)
    if note is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Note not found.")
    db.delete(note)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
