from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.api.deps import OptionalCurrentUser
from app.core.config import settings
from app.core.rate_limiter import chat_rate_limiter
from app.db.session import get_db
from app.schemas.chat import (
    ChatHealthResponse,
    ChatRequest,
    ChatResponse,
    ChatSuggestionsResponse,
)
from app.services.chat_service import (
    get_role_suggestions,
    process_chat_message,
    verify_gemini_configuration,
)

router = APIRouter(prefix="/chat", tags=["Chatbot"])

DbSession = Annotated[Session, Depends(get_db)]


def _get_rate_limit_identity(request: Request, current_user: OptionalCurrentUser) -> tuple[str, int]:
    if current_user is not None:
        return f"user:{current_user.id}", settings.CHAT_RATE_LIMIT_REQUESTS

    forwarded_for = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    client_host = forwarded_for or (request.client.host if request.client else "unknown")
    return f"ip:{client_host}", settings.CHAT_GUEST_RATE_LIMIT_REQUESTS


@router.post(
    "/",
    response_model=ChatResponse,
    status_code=status.HTTP_200_OK,
)
def chat_with_assistant(
    payload: ChatRequest,
    request: Request,
    db: DbSession,
    current_user: OptionalCurrentUser,
) -> ChatResponse:
    """Send a message to the role-aware CampusFlow Gemini AI assistant."""
    limit_key, max_requests = _get_rate_limit_identity(request, current_user)
    retry_after = chat_rate_limiter.check_rate_limit(
        key=limit_key,
        max_requests=max_requests,
        window_seconds=settings.CHAT_RATE_LIMIT_WINDOW_SECONDS,
    )

    if retry_after is not None:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Rate limit exceeded. Please wait {retry_after} seconds before sending another message.",
            headers={"Retry-After": str(retry_after)},
        )

    return process_chat_message(
        db=db,
        request=payload,
        current_user=current_user,
    )


@router.get(
    "/suggestions",
    response_model=ChatSuggestionsResponse,
    status_code=status.HTTP_200_OK,
)
def chat_suggestions(
    current_user: OptionalCurrentUser,
) -> ChatSuggestionsResponse:
    """Return initial role-appropriate prompts without calling Gemini."""
    return get_role_suggestions(current_user)


@router.get(
    "/health",
    response_model=ChatHealthResponse,
    status_code=status.HTTP_200_OK,
)
def chat_health(
    current_user: OptionalCurrentUser,
    verify_model: Annotated[bool, Query()] = False,
) -> ChatHealthResponse:
    """Verify Gemini SDK compatibility and configuration status (live model probe requires Admin)."""
    role = getattr(current_user.role, "value", current_user.role) if current_user else "guest"
    can_probe_live = verify_model and str(role).lower() == "admin"
    return verify_gemini_configuration(check_model_live=can_probe_live)
