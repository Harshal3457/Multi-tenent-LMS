from typing import Annotated

from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.session import get_db
from app.models import User


oauth2_scheme = OAuth2PasswordBearer( 
    tokenUrl="/api/v1/auth/token"
)

optional_oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/api/v1/auth/token",
    auto_error=False,
)


def _resolve_user_from_token(token: str, db: Session) -> User:
    credentials_exception = HTTPException(
        status_code=401,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    payload = decode_access_token(token)

    if payload is None:
        raise credentials_exception

    try:
        user_id = int(payload["sub"])
    except (KeyError, TypeError, ValueError):
        raise credentials_exception

    user = db.get(User, user_id)

    if user is None:
        raise credentials_exception

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Your account is inactive",
        )

    return user


def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    return _resolve_user_from_token(token, db)


def get_optional_current_user(
    token: Annotated[str | None, Depends(optional_oauth2_scheme)],
    db: Annotated[Session, Depends(get_db)],
) -> User | None:
    """Resolve authenticated user when Bearer token is present, or return None for guests."""
    if not token:
        return None
    return _resolve_user_from_token(token, db)


def require_roles(*allowed_roles: str):
    valid_roles = {"admin", "teacher", "student"}

    if not allowed_roles or not set(allowed_roles).issubset(valid_roles):
        raise ValueError("Invalid or missing allowed roles")

    def role_checker(
        current_user: Annotated[User, Depends(get_current_user)],
    ) -> User:
        role = current_user.role

        # Support both Python enums and plain strings.
        if hasattr(role, "value"):
            role = role.value

        if str(role).lower() not in allowed_roles:
            raise HTTPException(
                status_code=403,
                detail="You do not have permission to access this resource",
            )
            print(
        f"DEBUG AUTH: user_id={user.id}, "
        f"role={user.role!r}, active={user.is_active}"
    )


        return current_user

    return role_checker



CurrentUser = Annotated[User, Depends(get_current_user)]
OptionalCurrentUser = Annotated[User | None, Depends(get_optional_current_user)]
CurrentAdmin = Annotated[User, Depends(require_roles("admin"))]
CurrentTeacher = Annotated[User, Depends(require_roles("teacher"))]
CurrentStudent = Annotated[User, Depends(require_roles("student"))]