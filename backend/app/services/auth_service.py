from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, verify_password
from app.models import User
from app.schemas.auth import LoginRequest, TokenResponse


def authenticate_user(
    db: Session,
    login_data: LoginRequest,
) -> TokenResponse:

    statement = select(User).where(User.email == login_data.email)
    user = db.scalar(statement)

    if user is None or not verify_password(
        login_data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Your account is inactive",
        )

    access_token = create_access_token(
        user_id=user.id,
        role=str(user.role.value if hasattr(user.role, "value") else user.role),
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
    )