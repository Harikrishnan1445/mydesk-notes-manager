import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import select

from . import config
from .database import Base, SessionLocal, engine
from .models import User
from .routers import account, admin, auth, notes
from .security import hash_password


def create_default_admin() -> None:
    """Creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD if it does not exist yet."""
    if not (config.ADMIN_EMAIL and config.ADMIN_PASSWORD):
        return
    with SessionLocal() as db:
        email = config.ADMIN_EMAIL.lower()
        if db.scalar(select(User).where(User.email == email)) is None:
            db.add(User(full_name=config.ADMIN_NAME, email=email,
                        password_hash=hash_password(config.ADMIN_PASSWORD), role="admin"))
            db.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    os.makedirs(os.path.join(config.UPLOAD_DIR, "avatars"), exist_ok=True)
    create_default_admin()
    yield


app = FastAPI(title="MyDesk API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(notes.router)
app.include_router(account.router)
app.include_router(admin.router)

os.makedirs(os.path.join(config.UPLOAD_DIR, "avatars"), exist_ok=True)
app.mount("/uploads", StaticFiles(directory=config.UPLOAD_DIR), name="uploads")


@app.get("/api/health")
def health():
    return {"status": "ok"}
