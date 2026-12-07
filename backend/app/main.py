import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import select

from . import config
from .database import Base, SessionLocal, engine
from .models import User
from .routers import account, admin, auth, notes
from .security import hash_password

# In Docker the built React app is copied to backend/static and served by this same server.
STATIC_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "static"))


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
app.include_router(account.public_router)
app.include_router(admin.router)

# old local-disk avatars from earlier development builds (new photos are stored in the database)
os.makedirs(os.path.join(config.UPLOAD_DIR, "avatars"), exist_ok=True)
app.mount("/uploads", StaticFiles(directory=config.UPLOAD_DIR), name="uploads")


@app.get("/api/health")
def health():
    return {"status": "ok"}


# ---- serve the React app (only when the build exists, i.e. in Docker / production) ----
if os.path.isdir(os.path.join(STATIC_DIR, "assets")):
    app.mount("/assets", StaticFiles(directory=os.path.join(STATIC_DIR, "assets")), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa(full_path: str):
        if full_path.startswith(("api/", "uploads/")):
            raise HTTPException(404, "Not found")
        candidate = os.path.abspath(os.path.join(STATIC_DIR, full_path))
        if full_path and candidate.startswith(STATIC_DIR + os.sep) and os.path.isfile(candidate):
            return FileResponse(candidate)
        # any other path (/notes, /admin/users ...) is a React route
        return FileResponse(os.path.join(STATIC_DIR, "index.html"))
