from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    conversation_id: UUID | None = None
    guest_session_token: str | None = Field(default=None, max_length=128)
    current_page: str | None = Field(default=None, max_length=64)

    @field_validator("message", mode="before")
    @classmethod
    def clean_message(cls, value: object) -> str:
        if not isinstance(value, str):
            raise ValueError("Message must be text.")
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message cannot be empty.")
        return cleaned

    @field_validator("current_page", mode="before")
    @classmethod
    def clean_current_page(cls, value: object) -> str | None:
        if value is None:
            return None
        if not isinstance(value, str):
            return None
        cleaned = value.strip()
        return cleaned[:64] if cleaned else None


class GeminiChatPayload(BaseModel):
    """Structured JSON schema requested from Gemini Interactions API."""

    reply: str = Field(
        description="Helpful, concise answer grounded strictly in the provided CampusFlow context."
    )
    navigation_page: str = Field(
        default="",
        description="Exact page name from the allowed navigation pages list if navigation helps, otherwise empty string.",
    )
    navigation_label: str = Field(
        default="",
        description="Short button label such as 'Open My Results', or empty string if no navigation.",
    )
    follow_up_prompts: list[str] = Field(
        default_factory=list,
        description="Up to 3 short follow-up questions the user can click next.",
    )


class ChatResponse(BaseModel):
    reply: str
    conversation_id: str
    guest_session_token: str | None = None
    role: str
    navigation_page: str | None = None
    navigation_label: str | None = None
    follow_up_prompts: list[str] = Field(default_factory=list)


class ChatSuggestionsResponse(BaseModel):
    role: str
    welcome_message: str
    suggestions: list[str]


class ChatHealthResponse(BaseModel):
    sdk_installed: bool
    sdk_version: str | None = None
    interactions_supported: bool
    configured: bool
    model: str
    fallback_model: str
    model_reachable: bool | None = None
