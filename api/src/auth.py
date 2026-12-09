from datetime import UTC, datetime, timedelta
from typing import Any

import bcrypt
import jwt

from src.config import get_settings

settings = get_settings()

# bcrypt only reads the first 72 bytes of a password.
_BCRYPT_MAX_BYTES = 72


def _password_bytes(password: str) -> bytes:
    return password.encode("utf-8")[:_BCRYPT_MAX_BYTES]


def hash_password(password: str) -> str:
    return bcrypt.hashpw(_password_bytes(password), bcrypt.gensalt()).decode("ascii")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(_password_bytes(plain), hashed.encode("ascii"))
    except ValueError:
        # Not a bcrypt hash
        return False


# Checked when the account does not exist, so that an unknown email takes as
# long to reject as a wrong password.
_DUMMY_HASH = hash_password("not-a-real-account")


def verify_password_or_dummy(plain: str, hashed: str | None) -> bool:
    if hashed is None:
        verify_password(plain, _DUMMY_HASH)
        return False
    return verify_password(plain, hashed)


def create_access_token(data: dict[str, Any], expires: timedelta | None = None) -> str:
    to_encode = data.copy()
    exp = datetime.now(UTC) + (
        expires if expires else timedelta(minutes=settings.jwt_expire_minutes)
    )
    to_encode.update({"exp": exp})
    return jwt.encode(to_encode, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict[str, Any] | None:
    try:
        return jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
            options={"require": ["exp"]},
        )
    except jwt.PyJWTError:
        return None
