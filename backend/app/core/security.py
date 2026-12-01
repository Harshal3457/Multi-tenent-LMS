from datetime import datetime, timedelta, timezone
from typing import Any

from jose import JWTError, jwt
from pwdlib import PasswordHash

from app.core.config import settings


# ============================================================
# PASSWORD HASHING
# ============================================================

password_hash = PasswordHash.recommended()


def hash_password(password: str) -> str:
    """
    Hash a plain-text password using Argon2.

    Args:
        password: The plain-text password.

    Returns:
        The securely hashed password.
    """
    return password_hash.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str,
) -> bool:
    """
    Verify a plain-text password against its stored hash.

    Args:
        plain_password: The password submitted by the user.
        hashed_password: The password hash stored in the database.

    Returns:
        True if the password matches, otherwise False.
    """
    return password_hash.verify(plain_password, hashed_password)


# ============================================================
# JWT ACCESS TOKEN CREATION
# ============================================================

def create_access_token(
    user_id: int,
    role: str,
) -> str:
    """
    Create a signed JWT access token.

    Args:
        user_id: The authenticated user's database ID.
        role: The user's role (admin, teacher, or student).

    Returns:
        A signed JWT access token.
    """
    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "role": role,
        "exp": expires_at,
    }

    token = jwt.encode(
        payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )

    return token


# ============================================================
# JWT ACCESS TOKEN VALIDATION
# ============================================================

def decode_access_token(token: str) -> dict[str, Any] | None:
   
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )

        subject = payload.get("sub")
        role = payload.get("role")

        if subject is None or role is None:
            return None

        if not str(subject).isdigit():
            return None

        if role not in {"admin", "teacher", "student"}:
            return None

        return payload

    except JWTError:
        return None