from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Note, User, utcnow
from ..schemas import NoteIn, NoteListOut, NoteOut, NoteStatsOut

router = APIRouter(prefix="/api/notes", tags=["notes"])


def _escape_like(term: str) -> str:
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _get_own_note(db: Session, user: User, note_id: int) -> Note:
    note = db.scalar(select(Note).where(Note.id == note_id, Note.user_id == user.id))
    if note is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Note not found.")
    return note


@router.get("/stats", response_model=NoteStatsOut)
def stats(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Powers the Dashboard cards and the sidebar badge."""
    total = db.scalar(select(func.count(Note.id)).where(Note.user_id == user.id)) or 0
    since = utcnow() - timedelta(days=7)
    last7 = db.scalar(select(func.count(Note.id)).where(Note.user_id == user.id, Note.created_at >= since)) or 0
    latest = db.scalar(select(Note).where(Note.user_id == user.id).order_by(Note.created_at.desc(), Note.id.desc()).limit(1))
    return NoteStatsOut(
        total=total,
        last_7_days=last7,
        latest_title=latest.title if latest else None,
        latest_created_at=latest.created_at if latest else None,
    )


@router.get("", response_model=NoteListOut)
def list_notes(
    search: str | None = Query(None, max_length=100),
    sort: str = Query("newest", pattern="^(newest|oldest|title)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = select(Note).where(Note.user_id == user.id)
    if search and search.strip():
        like = f"%{_escape_like(search.strip())}%"
        q = q.where(or_(Note.title.ilike(like, escape="\\"), Note.description.ilike(like, escape="\\")))

    total = db.scalar(select(func.count()).select_from(q.subquery())) or 0

    if sort == "oldest":
        q = q.order_by(Note.created_at.asc(), Note.id.asc())
    elif sort == "title":
        q = q.order_by(func.lower(Note.title).asc(), Note.id.asc())
    else:
        q = q.order_by(Note.created_at.desc(), Note.id.desc())

    items = db.scalars(q.offset((page - 1) * page_size).limit(page_size)).all()
    return NoteListOut(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
def create_note(data: NoteIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    note = Note(user_id=user.id, title=data.title, description=data.description)
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


@router.get("/{note_id}", response_model=NoteOut)
def get_note(note_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _get_own_note(db, user, note_id)


@router.put("/{note_id}", response_model=NoteOut)
def update_note(note_id: int, data: NoteIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    note = _get_own_note(db, user, note_id)
    note.title = data.title
    note.description = data.description
    db.commit()
    db.refresh(note)
    return note


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(note_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    note = _get_own_note(db, user, note_id)
    db.delete(note)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
