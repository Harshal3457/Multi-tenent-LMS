import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.db.session import SessionLocal
from app.models.course import Course
from app.models.student import Student
from app.models.user import User
from app.models.enrollment import Enrollment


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


def test_student_my_courses_returns_actual_course_details(client: TestClient, db: Session):
    """Verify that GET /api/v1/enrollments/my-courses returns real course names and details."""
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "student1@gmail.com", "password": "12345678"},
    )
    assert login_res.status_code == 200, f"Login failed: {login_res.text}"
    token = login_res.json()["access_token"]

    res = client.get(
        "/api/v1/enrollments/my-courses",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    enrollments = res.json()
    assert isinstance(enrollments, list)
    assert len(enrollments) > 0

    student = db.query(Student).filter(Student.email == "student1@gmail.com").first()
    assert student is not None

    for item in enrollments:
        # Student should only see their own active enrollments
        assert item["student_id"] == student.id
        assert item["status"] == "active"

        # Verify course object is populated
        course_data = item.get("course")
        assert course_data is not None, "Course details must be populated in enrollment response"
        assert "course_name" in course_data
        assert "course_code" in course_data
        assert "credits" in course_data
        assert "teachers" in course_data

        # Verify against actual database course record
        db_course = db.query(Course).filter(Course.id == item["course_id"]).first()
        assert db_course is not None
        assert course_data["course_name"] == db_course.course_name
        assert course_data["course_code"] == db_course.course_code
        assert course_data["credits"] == db_course.credits

        # Verify teacher list structure
        assert isinstance(course_data["teachers"], list)
        for teacher in course_data["teachers"]:
            assert "full_name" in teacher
            assert "email" in teacher


def test_student_only_sees_own_enrollments(client: TestClient, db: Session):
    """Verify students cannot see other students' enrollments."""
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "student1@gmail.com", "password": "12345678"},
    )
    token = login_res.json()["access_token"]

    res = client.get(
        "/api/v1/enrollments/my-courses",
        headers={"Authorization": f"Bearer {token}"},
    )
    enrollments = res.json()
    student = db.query(Student).filter(Student.email == "student1@gmail.com").first()

    for item in enrollments:
        assert item["student_id"] == student.id


def test_non_students_forbidden_from_my_courses(client: TestClient):
    """Admin and teachers are forbidden from student my-courses endpoint."""
    # Teacher login
    teacher_login = client.post(
        "/api/v1/auth/login",
        json={"email": "chaudhari@gmail.com", "password": "12345678"},
    )
    teacher_token = teacher_login.json()["access_token"]
    res = client.get(
        "/api/v1/enrollments/my-courses",
        headers={"Authorization": f"Bearer {teacher_token}"},
    )
    assert res.status_code == 403

    # Unauthenticated
    unauth_res = client.get("/api/v1/enrollments/my-courses")
    assert unauth_res.status_code == 401


def test_admin_enrollment_operations_preserved(client: TestClient, db: Session):
    """Verify admin list and get enrollment still works with course details."""
    admin_login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@austere.co.in", "password": "12345678"},
    )
    admin_token = admin_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {admin_token}"}

    # Admin list enrollments
    list_res = client.get("/api/v1/enrollments/", headers=headers)
    assert list_res.status_code == 200
    data = list_res.json()
    assert "total" in data
    assert "enrollments" in data
    assert len(data["enrollments"]) > 0

    first_enrollment = data["enrollments"][0]
    assert "student_id" in first_enrollment
    assert "course_id" in first_enrollment
    assert "course" in first_enrollment

    # Admin get single enrollment
    enrollment_id = first_enrollment["id"]
    get_res = client.get(f"/api/v1/enrollments/{enrollment_id}", headers=headers)
    assert get_res.status_code == 200
    single_data = get_res.json()
    assert single_data["id"] == enrollment_id
    assert single_data["course"] is not None


def test_student_can_retrieve_own_profile(client: TestClient, db: Session):
    """Verify that GET /api/v1/students/me returns the authenticated student's profile."""
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "student1@gmail.com", "password": "12345678"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    res = client.get(
        "/api/v1/students/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["user_id"] == 14
    assert data["email"] == "student1@gmail.com"
    assert data["student_code"] == "STU107"
    assert data["full_name"] == "rahul Patil"
    assert data["status"] == "active"


def test_non_student_cannot_access_student_profile(client: TestClient):
    """Admin and teacher cannot access student /me profile; unauthenticated gets 401."""
    # Admin
    admin_login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@austere.co.in", "password": "12345678"},
    )
    admin_token = admin_login.json()["access_token"]
    admin_res = client.get(
        "/api/v1/students/me",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert admin_res.status_code == 403

    # Teacher
    teacher_login = client.post(
        "/api/v1/auth/login",
        json={"email": "chaudhari@gmail.com", "password": "12345678"},
    )
    teacher_token = teacher_login.json()["access_token"]
    teacher_res = client.get(
        "/api/v1/students/me",
        headers={"Authorization": f"Bearer {teacher_token}"},
    )
    assert teacher_res.status_code == 403

    # Unauthenticated
    unauth_res = client.get("/api/v1/students/me")
    assert unauth_res.status_code == 401


def test_student_cannot_access_other_student_by_id(client: TestClient):
    """Student cannot access admin-only student by ID route."""
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "student1@gmail.com", "password": "12345678"},
    )
    token = login_res.json()["access_token"]

    res = client.get(
        "/api/v1/students/1",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 403


def test_admin_can_access_student_by_id(client: TestClient):
    """Admin can retrieve any student by ID."""
    admin_login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@austere.co.in", "password": "12345678"},
    )
    admin_token = admin_login.json()["access_token"]

    res = client.get(
        "/api/v1/students/8",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res.status_code == 200
    assert res.json()["id"] == 8
    assert res.json()["user_id"] == 14

