from typing import Annotated

from fastapi import APIRouter, Depends,HTTPException
from sqlalchemy.orm import Session

from app.api.deps import CurrentTeacher
from app.db.session import get_db
from app.models.course_teacher import CourseTeacher
from app.models.teacher import Teacher


from app.models.enrollment import Enrollment
from app.models.student import Student
from app.models.course import Course
router = APIRouter(
    prefix="/teacher/courses",
    tags=["Teacher Courses"],
)


DbSession = Annotated[Session, Depends(get_db)]


@router.get("/")
def get_my_courses(
    db: DbSession,
    current_user: CurrentTeacher,
):
    """Return courses assigned to the logged-in teacher."""

    teacher = (
        db.query(Teacher)
        .filter(Teacher.user_id == current_user.id)
        .first()
    )

    if teacher is None:
        return []

    assignments = (
        db.query(CourseTeacher)
        .filter(CourseTeacher.teacher_id == teacher.id)
        .all()
    )

    return [
        {
            "assignment_id": assignment.id,
            "course_id": assignment.course.id,
            "course_code": assignment.course.course_code,
            "course_name": assignment.course.course_name,
            "description": assignment.course.description,
            "credits": assignment.course.credits,
            "status": assignment.course.status,
            "assigned_at": assignment.assigned_at,
        }
        for assignment in assignments
    ]
    


@router.get("/{course_id}/students")
def get_students_in_my_course(
    course_id: int,
    db: DbSession,
    current_user: CurrentTeacher,
):
    teacher = (
        db.query(Teacher)
        .filter(Teacher.user_id == current_user.id)
        .first()
    )

    if teacher is None:
        raise HTTPException(
            status_code=404,
            detail="Teacher profile not found.",
        )

    # Verify that this course is assigned to the logged-in teacher.
    assignment = (
        db.query(CourseTeacher)
        .filter(
            CourseTeacher.teacher_id == teacher.id,
            CourseTeacher.course_id == course_id,
        )
        .first()
    )

    if assignment is None:
        raise HTTPException(
            status_code=403,
            detail="This course is not assigned to you.",
        )

    # Return students enrolled in this course only.
    rows = (
        db.query(Enrollment, Student)
        .join(Student, Enrollment.student_id == Student.id)
        .filter(Enrollment.course_id == course_id)
        .all()
    )

    return [
        {
            "enrollment_id": enrollment.id,
            "student_id": student.id,
            "student_code": student.student_code,
            "full_name": student.full_name,
            "status": enrollment.status,
        }
        for enrollment, student in rows
    ]   