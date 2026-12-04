import re
from datetime import timedelta

import bcrypt
import jwt

from . import config
from .models import utcnow


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except ValueError:
        return False


def validate_password_strength(password: str) -> str:
    """Figma rule: at least 8 characters, including a number."""
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters.")
    if not re.search(r"\d", password):
        raise ValueError("Password must include at least one number.")
    if len(password.encode("utf-8")) > 72:  # bcrypt limit
        raise ValueError("Password is too long (max 72 bytes).")
    return password


def create_access_token(user_id: int, remember_me: bool = False) -> str:
    expires = timedelta(days=config.TOKEN_DAYS_REMEMBER) if remember_me else timedelta(hours=config.TOKEN_HOURS_DEFAULT)
    payload = {"sub": str(user_id), "exp": utcnow() + expires}
    return jwt.encode(payload, config.SECRET_KEY, algorithm=config.ALGORITHM)


def decode_token(token: str) -> int | None:
    try:
        data = jwt.decode(token, config.SECRET_KEY, algorithms=[config.ALGORITHM])
        return int(data["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        return None
