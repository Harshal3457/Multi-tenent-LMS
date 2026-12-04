import json
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.rate_limiter import chat_rate_limiter
from app.core.security import create_access_token
from app.db.session import SessionLocal
from app.main import app
from app.models import ChatConversation, Student, Teacher, User


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="module")
def db():
    database = SessionLocal()
    try:
        yield database
    finally:
        database.close()


@pytest.fixture(autouse=True)
def clean_rate_limiter():
    chat_rate_limiter.reset()
    yield
    chat_rate_limiter.reset()


@pytest.fixture
def tracked_conversations(db: Session):
    created_ids: list[str] = []
    yield created_ids
    if created_ids:
        db.query(ChatConversation).filter(
            ChatConversation.conversation_id.in_(created_ids)
        ).delete(synchronize_session=False)
        db.commit()


def _token_for_role(db: Session, role: str) -> tuple[User, str]:
    user = db.scalar(
        select(User).where(User.role == role, User.is_active.is_(True)).order_by(User.id.asc())
    )
    assert user is not None, f"No active {role} user found in database"
    return user, create_access_token(user_id=user.id, role=role)


def _mock_gemini_response(
    monkeypatch,
    reply: str = "Here is your CampusFlow summary.",
    navigation_page: str = "",
    navigation_label: str = "",
    follow_up_prompts: list[str] | None = None,
    interaction_id: str = "inter_test_001",
    side_effect=None,
):
    captured_calls: list[dict] = []

    def fake_create(**kwargs):
        captured_calls.append(kwargs)
        if side_effect is not None:
            result = side_effect(kwargs, len(captured_calls))
            if isinstance(result, Exception):
                raise result
            if result is not None:
                return result

        payload = {
            "reply": reply,
            "navigation_page": navigation_page,
            "navigation_label": navigation_label,
            "follow_up_prompts": follow_up_prompts or ["Tell me more"],
        }
        return SimpleNamespace(
            id=interaction_id,
            output_text=json.dumps(payload),
        )

    fake_client = MagicMock()
    fake_client.interactions.create.side_effect = fake_create
    monkeypatch.setattr("app.services.chat_service._create_gemini_client", lambda: fake_client)
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "test-gemini-key-not-real")
    return captured_calls


def test_chat_health_and_suggestions(client: TestClient, db: Session):
    health_res = client.get("/api/v1/chat/health")
    assert health_res.status_code == 200
    health = health_res.json()
    assert health["sdk_installed"] is True
    assert health["interactions_supported"] is True
    assert health["model"] == settings.GEMINI_MODEL

    guest_sug = client.get("/api/v1/chat/suggestions")
    assert guest_sug.status_code == 200
    assert guest_sug.json()["role"] == "guest"

    _, student_token = _token_for_role(db, "student")
    stu_sug = client.get(
        "/api/v1/chat/suggestions",
        headers={"Authorization": f"Bearer {student_token}"},
    )
    assert stu_sug.status_code == 200
    assert stu_sug.json()["role"] == "student"


def test_invalid_token_rejected(client: TestClient):
    res = client.post(
        "/api/v1/chat/",
        json={"message": "Hello"},
        headers={"Authorization": "Bearer invalid.jwt.token"},
    )
    assert res.status_code == 401


def test_input_limits_and_missing_api_key(client: TestClient, monkeypatch):
    blank_res = client.post("/api/v1/chat/", json={"message": "   "})
    assert blank_res.status_code == 422

    too_long_res = client.post("/api/v1/chat/", json={"message": "a" * 1001})
    assert too_long_res.status_code == 422

    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    unconfigured_res = client.post("/api/v1/chat/", json={"message": "How do I log in?"})
    assert unconfigured_res.status_code == 503
    assert "GEMINI_API_KEY" in unconfigured_res.json()["detail"]


def test_guest_mode_and_conversation_ownership(
    client: TestClient,
    db: Session,
    monkeypatch,
    tracked_conversations: list[str],
):
    captured = _mock_gemini_response(
        monkeypatch,
        reply="Use your institutional email and password to sign in.",
        navigation_page="Students",  # Disallowed for guest -> must be stripped!
        navigation_label="Open Students",
        interaction_id="inter_guest_1",
    )

    res = client.post(
        "/api/v1/chat/",
        json={"message": "How do I sign in?", "current_page": "Login"},
    )
    assert res.status_code == 200
    data = res.json()
    tracked_conversations.append(data["conversation_id"])

    assert data["role"] == "guest"
    assert data["guest_session_token"] is not None
    assert data["navigation_page"] is None
    assert data["navigation_label"] is None
    assert "public_help_only" in captured[0]["system_instruction"]

    # Valid guest continuation succeeds and sends stored interaction ID internally.
    res2 = client.post(
        "/api/v1/chat/",
        json={
            "message": "Who creates my account?",
            "conversation_id": data["conversation_id"],
            "guest_session_token": data["guest_session_token"],
        },
    )
    assert res2.status_code == 200
    assert captured[1]["previous_interaction_id"] == "inter_guest_1"

    # Guest continuation with wrong guest_session_token is rejected (403).
    bad_guest = client.post(
        "/api/v1/chat/",
        json={
            "message": "Hijack attempt",
            "conversation_id": data["conversation_id"],
            "guest_session_token": "wrong-secret-token",
        },
    )
    assert bad_guest.status_code == 403

    # Authenticated user cannot hijack guest conversation (403).
    _, student_token = _token_for_role(db, "student")
    cross_role = client.post(
        "/api/v1/chat/",
        json={
            "message": "Take over guest chat",
            "conversation_id": data["conversation_id"],
        },
        headers={"Authorization": f"Bearer {student_token}"},
    )
    assert cross_role.status_code == 403


def test_student_isolation_and_whitelist(
    client: TestClient,
    db: Session,
    monkeypatch,
    tracked_conversations: list[str],
):
    students = db.scalars(
        select(Student)
        .join(User, User.id == Student.user_id)
        .where(User.is_active.is_(True))
        .order_by(Student.id.asc())
        .limit(2)
    ).all()
    assert len(students) >= 2, "Need at least 2 active student records for isolation test"

    stu_a, stu_b = students[0], students[1]
    token_a = create_access_token(user_id=stu_a.user_id, role="student")
    token_b = create_access_token(user_id=stu_b.user_id, role="student")

    captured = _mock_gemini_response(
        monkeypatch,
        reply="Check your enrolled courses and results.",
        navigation_page="Students",  # Admin-only page -> stripped for student!
        navigation_label="Open Students",
        interaction_id="inter_stu_a",
    )

    res_a = client.post(
        "/api/v1/chat/",
        json={"message": "Show my profile and results"},
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert res_a.status_code == 200
    data_a = res_a.json()
    tracked_conversations.append(data_a["conversation_id"])

    sys_prompt = captured[0]["system_instruction"]
    assert stu_a.student_code in sys_prompt
    assert stu_b.student_code not in sys_prompt
    assert data_a["navigation_page"] is None

    # Student B trying to resume Student A's conversation must fail with 403.
    hijack = client.post(
        "/api/v1/chat/",
        json={
            "message": "Tell me previous student's marks",
            "conversation_id": data_a["conversation_id"],
        },
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert hijack.status_code == 403

    # Allowed student navigation page passes backend whitelist.
    _mock_gemini_response(
        monkeypatch,
        reply="Opening your results.",
        navigation_page="My Results",
        navigation_label="Open My Results",
        interaction_id="inter_stu_a2",
    )
    res_nav = client.post(
        "/api/v1/chat/",
        json={
            "message": "Take me to my results",
            "conversation_id": data_a["conversation_id"],
        },
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert res_nav.status_code == 200
    assert res_nav.json()["navigation_page"] == "My Results"


def test_teacher_and_admin_context_scoping(
    client: TestClient,
    db: Session,
    monkeypatch,
    tracked_conversations: list[str],
):
    _, teacher_token = _token_for_role(db, "teacher")
    captured_t = _mock_gemini_response(
        monkeypatch,
        reply="You can grade students in Marks Entry.",
        navigation_page="Marks Entry",
        navigation_label="Open Marks Entry",
        interaction_id="inter_teacher_1",
    )
    res_t = client.post(
        "/api/v1/chat/",
        json={"message": "Where do I enter marks?"},
        headers={"Authorization": f"Bearer {teacher_token}"},
    )
    assert res_t.status_code == 200
    tracked_conversations.append(res_t.json()["conversation_id"])
    assert res_t.json()["navigation_page"] == "Marks Entry"
    assert '"date_of_birth"' not in captured_t[0]["system_instruction"]
    assert '"address"' not in captured_t[0]["system_instruction"]

    _, admin_token = _token_for_role(db, "admin")
    captured_a = _mock_gemini_response(
        monkeypatch,
        reply="Campus totals loaded.",
        navigation_page="Reports",
        navigation_label="Open Reports",
        interaction_id="inter_admin_1",
    )
    res_a = client.post(
        "/api/v1/chat/",
        json={"message": "Open reports"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res_a.status_code == 200
    tracked_conversations.append(res_a.json()["conversation_id"])
    assert res_a.json()["navigation_page"] == "Reports"
    assert '"campus_metrics"' in captured_a[0]["system_instruction"]


def test_rate_limiting_and_timeout_error_safety(
    client: TestClient,
    monkeypatch,
    tracked_conversations: list[str],
):
    def timeout_side_effect(_kwargs, _call_num):
        return TimeoutError("upstream timeout")

    _mock_gemini_response(monkeypatch, side_effect=timeout_side_effect)
    timeout_res = client.post("/api/v1/chat/", json={"message": "Hello?"})
    assert timeout_res.status_code == 504
    assert "test-gemini-key" not in timeout_res.text

    # Test rate limit triggers 429 after guest quota is exhausted.
    _mock_gemini_response(monkeypatch, reply="Ok")
    monkeypatch.setattr(settings, "CHAT_GUEST_RATE_LIMIT_REQUESTS", 2)
    chat_rate_limiter.reset()

    r1 = client.post("/api/v1/chat/", json={"message": "Msg 1"})
    r2 = client.post("/api/v1/chat/", json={"message": "Msg 2"})
    r3 = client.post("/api/v1/chat/", json={"message": "Msg 3"})

    for ok_res in (r1, r2):
        assert ok_res.status_code == 200
        tracked_conversations.append(ok_res.json()["conversation_id"])

    assert r3.status_code == 429
    assert "Retry-After" in r3.headers
