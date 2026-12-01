import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.db.session import SessionLocal
from app.models import User, Teacher, Student
from app.core.security import hash_password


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


def test_admin_login(client: TestClient):
    """Test 1: Admin login succeeds and returns valid token and profile."""
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@austere.co.in", "password": "12345678"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"

    # Test /api/v1/auth/me for admin
    token = data["access_token"]
    me_res = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["role"] == "admin"
    assert me_data["email"] == "admin@austere.co.in"


def test_teacher_login(client: TestClient):
    """Test 2: Teacher login succeeds and returns valid token and profile."""
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "chaudhari@gmail.com", "password": "12345678"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"

    # Test /api/v1/auth/me for teacher
    token = data["access_token"]
    me_res = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["role"] == "teacher"
    assert me_data["email"] == "chaudhari@gmail.com"


def test_student_login(client: TestClient):
    """Test 3: Student login succeeds and returns valid token and profile."""
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "ram@gmail.com", "password": "12345678"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data

    # Test /api/v1/auth/me for student
    token = data["access_token"]
    me_res = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["role"] == "student"
    assert me_data["email"] == "ram@gmail.com"


def test_invalid_login_credentials(client: TestClient):
    """Test 4 & 5: Invalid password and nonexistent user are rejected with 401."""
    # Wrong password
    res1 = client.post(
        "/api/v1/auth/login",
        json={"email": "chaudhari@gmail.com", "password": "wrong_password"},
    )
    assert res1.status_code == 401
    assert "Invalid email or password" in res1.json()["detail"]

    # Nonexistent user
    res2 = client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@example.com", "password": "12345678"},
    )
    assert res2.status_code == 401
    assert "Invalid email or password" in res2.json()["detail"]


def test_inactive_teacher_login_and_access(client: TestClient, db: Session):
    """Test 6: Inactive teacher login and access are rejected with 403."""
    temp_user = User(
        email="inactive_teacher@example.com",
        password_hash=hash_password("12345678"),
        role="teacher",
        is_active=False,
    )
    db.add(temp_user)
    db.commit()
    db.refresh(temp_user)

    try:
        # Inactive login should fail with 403
        res = client.post(
            "/api/v1/auth/login",
            json={"email": "inactive_teacher@example.com", "password": "12345678"},
        )
        assert res.status_code == 403
        assert "inactive" in res.json()["detail"].lower()
    finally:
        db.delete(temp_user)
        db.commit()


def test_teacher_profile_endpoint(client: TestClient):
    """Test 7: Authenticated teacher retrieves their profile from /teachers/me."""
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "chaudhari@gmail.com", "password": "12345678"},
    )
    token = res.json()["access_token"]

    profile_res = client.get(
        "/api/v1/teachers/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert profile_res.status_code == 200
    profile = profile_res.json()
    assert profile["employee_code"] == "TCH101"
    assert profile["full_name"] == "Chaudhari"
    assert profile["email"] == "chaudhari@gmail.com"
    assert profile["status"] == "active"
    assert profile["user_id"] == 3


def test_direct_unauthorized_attempts(client: TestClient):
    """Test 8: Cross-role and unauthorized endpoint protection."""
    # Obtain tokens
    teacher_token = client.post(
        "/api/v1/auth/login",
        json={"email": "chaudhari@gmail.com", "password": "12345678"},
    ).json()["access_token"]

    student_token = client.post(
        "/api/v1/auth/login",
        json={"email": "ram@gmail.com", "password": "12345678"},
    ).json()["access_token"]

    admin_token = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@austere.co.in", "password": "12345678"},
    ).json()["access_token"]

    # Teacher cannot access Admin-only /teachers/ list
    t_res = client.get(
        "/api/v1/teachers/",
        headers={"Authorization": f"Bearer {teacher_token}"},
    )
    assert t_res.status_code == 403

    # Student cannot access Admin-only /students/ list
    s_res = client.get(
        "/api/v1/students/",
        headers={"Authorization": f"Bearer {student_token}"},
    )
    assert s_res.status_code == 403

    # Student cannot access Teacher-only /teachers/me
    s_me_res = client.get(
        "/api/v1/teachers/me",
        headers={"Authorization": f"Bearer {student_token}"},
    )
    assert s_me_res.status_code == 403

    # Admin cannot access Teacher-only /teachers/me
    a_me_res = client.get(
        "/api/v1/teachers/me",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert a_me_res.status_code == 403

    # Unauthenticated request to /teachers/me returns 401
    unauth_res = client.get("/api/v1/teachers/me")
    assert unauth_res.status_code == 401
