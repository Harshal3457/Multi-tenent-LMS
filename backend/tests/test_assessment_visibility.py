import pytest
from datetime import date
from decimal import Decimal
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.db.session import SessionLocal
from app.models import User, Teacher, Student, Course, CourseTeacher, Enrollment, Assessment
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


def get_token(client: TestClient, email: str, password: str = "12345678") -> str:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return res.json()["access_token"]


def test_12_scenarios_assessment_visibility(client: TestClient, db: Session):
    """Executes all 12 test scenarios specified in the task description."""

    # 1. Setup Admin token
    admin_token = get_token(client, "admin@austere.co.in")
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # Setup unique identifiers for test isolation
    import time
    uid = int(time.time() * 1000) % 1000000

    # Create Teacher A and Teacher B
    teacher_a_user = User(
        email=f"teacherA_{uid}@test.com",
        password_hash=hash_password("12345678"),
        role="teacher",
        is_active=True,
    )
    teacher_b_user = User(
        email=f"teacherB_{uid}@test.com",
        password_hash=hash_password("12345678"),
        role="teacher",
        is_active=True,
    )
    # Create Student 1 and Student 2
    student_1_user = User(
        email=f"student1_{uid}@test.com",
        password_hash=hash_password("12345678"),
        role="student",
        is_active=True,
    )
    student_2_user = User(
        email=f"student2_{uid}@test.com",
        password_hash=hash_password("12345678"),
        role="student",
        is_active=True,
    )

    db.add_all([teacher_a_user, teacher_b_user, student_1_user, student_2_user])
    db.commit()
    db.refresh(teacher_a_user)
    db.refresh(teacher_b_user)
    db.refresh(student_1_user)
    db.refresh(student_2_user)

    teacher_a = Teacher(
        employee_code=f"EMP_A_{uid}",
        user_id=teacher_a_user.id,
        full_name=f"Teacher A {uid}",
        email=teacher_a_user.email,
        status="active",
    )
    teacher_b = Teacher(
        employee_code=f"EMP_B_{uid}",
        user_id=teacher_b_user.id,
        full_name=f"Teacher B {uid}",
        email=teacher_b_user.email,
        status="active",
    )
    student_1 = Student(
        student_code=f"STU_1_{uid}",
        user_id=student_1_user.id,
        full_name=f"Student One {uid}",
        email=student_1_user.email,
        admission_date=date.today(),
        status="active",
    )
    student_2 = Student(
        student_code=f"STU_2_{uid}",
        user_id=student_2_user.id,
        full_name=f"Student Two {uid}",
        email=student_2_user.email,
        admission_date=date.today(),
        status="active",
    )

    db.add_all([teacher_a, teacher_b, student_1, student_2])
    db.commit()
    db.refresh(teacher_a)
    db.refresh(teacher_b)
    db.refresh(student_1)
    db.refresh(student_2)

    teacher_a_token = get_token(client, teacher_a_user.email)
    teacher_b_token = get_token(client, teacher_b_user.email)
    student_1_token = get_token(client, student_1_user.email)
    student_2_token = get_token(client, student_2_user.email)

    teacher_a_headers = {"Authorization": f"Bearer {teacher_a_token}"}
    teacher_b_headers = {"Authorization": f"Bearer {teacher_b_token}"}
    student_1_headers = {"Authorization": f"Bearer {student_1_token}"}
    student_2_headers = {"Authorization": f"Bearer {student_2_token}"}

    # =========================================================================
    # TEST 1: Admin creates Java Programming and Python Programming courses.
    # =========================================================================
    res_java = client.post(
        "/api/v1/courses/",
        headers=admin_headers,
        json={
            "course_code": f"JAVA_{uid}",
            "course_name": f"Java Programming {uid}",
            "credits": 4,
            "status": "active",
        },
    )
    assert res_java.status_code == 201, f"Failed to create Java course: {res_java.text}"
    java_course_id = res_java.json()["id"]

    res_py = client.post(
        "/api/v1/courses/",
        headers=admin_headers,
        json={
            "course_code": f"PY_{uid}",
            "course_name": f"Python Programming {uid}",
            "credits": 3,
            "status": "active",
        },
    )
    assert res_py.status_code == 201, f"Failed to create Python course: {res_py.text}"
    py_course_id = res_py.json()["id"]

    # =========================================================================
    # TEST 2: Admin assigns Java Programming to Teacher A and Python Programming to Teacher B.
    # =========================================================================
    res_assign_a = client.post(
        "/api/v1/course-assignments/",
        headers=admin_headers,
        json={"teacher_id": teacher_a.id, "course_id": java_course_id},
    )
    assert res_assign_a.status_code == 201, f"Failed to assign Java to Teacher A: {res_assign_a.text}"

    res_assign_b = client.post(
        "/api/v1/course-assignments/",
        headers=admin_headers,
        json={"teacher_id": teacher_b.id, "course_id": py_course_id},
    )
    assert res_assign_b.status_code == 201, f"Failed to assign Python to Teacher B: {res_assign_b.text}"

    # =========================================================================
    # TEST 3: Admin enrolls Student 1 in Java Programming and Student 2 in Python Programming.
    # =========================================================================
    res_enroll_1 = client.post(
        "/api/v1/enrollments/",
        headers=admin_headers,
        json={"student_id": student_1.id, "course_id": java_course_id},
    )
    assert res_enroll_1.status_code == 201, f"Failed to enroll Student 1 in Java: {res_enroll_1.text}"

    res_enroll_2 = client.post(
        "/api/v1/enrollments/",
        headers=admin_headers,
        json={"student_id": student_2.id, "course_id": py_course_id},
    )
    assert res_enroll_2.status_code == 201, f"Failed to enroll Student 2 in Python: {res_enroll_2.text}"

    # =========================================================================
    # TEST 4: Admin creates an assessment for Java Programming.
    # =========================================================================
    res_assess_java = client.post(
        "/api/v1/assessments/",
        headers=admin_headers,
        json={
            "course_id": java_course_id,
            "assessment_name": f"Java Exam {uid}",
            "assessment_type": "Final",
            "max_marks": 100,
            "assessment_date": "2026-11-01",
        },
    )
    assert res_assess_java.status_code == 201, f"Failed to create Java assessment: {res_assess_java.text}"
    java_assessment_id = res_assess_java.json()["id"]

    # =========================================================================
    # TEST 5: Verify Teacher A can see the Java assessment.
    # =========================================================================
    t_a_assessments = client.get("/api/v1/assessments/", headers=teacher_a_headers)
    assert t_a_assessments.status_code == 200
    t_a_ids = [a["id"] for a in t_a_assessments.json()["assessments"]]
    assert java_assessment_id in t_a_ids, "Teacher A must see Java assessment"

    # =========================================================================
    # TEST 6: Verify Teacher B cannot see the Java assessment unless also assigned.
    # =========================================================================
    t_b_assessments = client.get("/api/v1/assessments/", headers=teacher_b_headers)
    assert t_b_assessments.status_code == 200
    t_b_ids = [a["id"] for a in t_b_assessments.json()["assessments"]]
    assert java_assessment_id not in t_b_ids, "Teacher B must NOT see Java assessment"

    # =========================================================================
    # TEST 7: Verify Student 1 can see the Java assessment.
    # =========================================================================
    s_1_assessments = client.get("/api/v1/assessments/", headers=student_1_headers)
    assert s_1_assessments.status_code == 200
    s_1_ids = [a["id"] for a in s_1_assessments.json()["assessments"]]
    assert java_assessment_id in s_1_ids, "Student 1 must see Java assessment"

    # =========================================================================
    # TEST 8: Verify Student 2 cannot see the Java assessment unless actively enrolled.
    # =========================================================================
    s_2_assessments = client.get("/api/v1/assessments/", headers=student_2_headers)
    assert s_2_assessments.status_code == 200
    s_2_ids = [a["id"] for a in s_2_assessments.json()["assessments"]]
    assert java_assessment_id not in s_2_ids, "Student 2 must NOT see Java assessment"

    # =========================================================================
    # TEST 9: Create a Python assessment and verify the equivalent permissions.
    # =========================================================================
    res_assess_py = client.post(
        "/api/v1/assessments/",
        headers=admin_headers,
        json={
            "course_id": py_course_id,
            "assessment_name": f"Python Quiz {uid}",
            "assessment_type": "Quiz",
            "max_marks": 50,
            "assessment_date": "2026-11-05",
        },
    )
    assert res_assess_py.status_code == 201
    py_assessment_id = res_assess_py.json()["id"]

    # Teacher B can see Python assessment, Teacher A cannot
    t_b_res2 = client.get("/api/v1/assessments/", headers=teacher_b_headers)
    assert py_assessment_id in [a["id"] for a in t_b_res2.json()["assessments"]]
    t_a_res2 = client.get("/api/v1/assessments/", headers=teacher_a_headers)
    assert py_assessment_id not in [a["id"] for a in t_a_res2.json()["assessments"]]

    # Student 2 can see Python assessment, Student 1 cannot
    s_2_res2 = client.get("/api/v1/assessments/", headers=student_2_headers)
    assert py_assessment_id in [a["id"] for a in s_2_res2.json()["assessments"]]
    s_1_res2 = client.get("/api/v1/assessments/", headers=student_1_headers)
    assert py_assessment_id not in [a["id"] for a in s_1_res2.json()["assessments"]]

    # =========================================================================
    # TEST 10: Verify that the admin can see both assessments.
    # =========================================================================
    admin_assessments = client.get("/api/v1/assessments/?limit=500", headers=admin_headers)
    assert admin_assessments.status_code == 200
    all_admin_ids = [a["id"] for a in admin_assessments.json()["assessments"]]
    assert java_assessment_id in all_admin_ids, "Admin must see Java assessment"
    assert py_assessment_id in all_admin_ids, "Admin must see Python assessment"

    # =========================================================================
    # TEST 11: Attempt to access unauthorized assessment data directly through the API.
    # =========================================================================
    # Teacher B tries to access Java assessment directly by ID -> 403 Forbidden
    direct_tb_java = client.get(f"/api/v1/assessments/{java_assessment_id}", headers=teacher_b_headers)
    assert direct_tb_java.status_code == 403, "Direct access to Java assessment by Teacher B must be 403"

    # Student 2 tries to access Java assessment directly by ID -> 403 Forbidden
    direct_s2_java = client.get(f"/api/v1/assessments/{java_assessment_id}", headers=student_2_headers)
    assert direct_s2_java.status_code == 403, "Direct access to Java assessment by Student 2 must be 403"

    # Student 2 tries to filter assessments by Java course_id -> 403 Forbidden
    filter_s2_java = client.get(f"/api/v1/assessments/?course_id={java_course_id}", headers=student_2_headers)
    assert filter_s2_java.status_code == 403, "Filtering by un-enrolled course_id must be 403"

    # Unauthenticated user tries to get assessments -> 401 Unauthorized
    unauth_res = client.get("/api/v1/assessments/")
    assert unauth_res.status_code == 401, "Unauthenticated access must return 401"

    # =========================================================================
    # TEST 12: Verify existing assessment creation, editing, assignments, and enrollments still work.
    # =========================================================================
    # Edit assessment
    edit_res = client.patch(
        f"/api/v1/assessments/{java_assessment_id}",
        headers=admin_headers,
        json={"assessment_name": f"Java Exam Updated {uid}", "max_marks": 75},
    )
    assert edit_res.status_code == 200
    assert edit_res.json()["assessment_name"] == f"Java Exam Updated {uid}"
    assert float(edit_res.json()["max_marks"]) == 75.0

    # Verify course details are embedded in assessment response
    assert "course" in edit_res.json()
    assert edit_res.json()["course"]["id"] == java_course_id
    assert edit_res.json()["course"]["course_name"] == f"Java Programming {uid}"
