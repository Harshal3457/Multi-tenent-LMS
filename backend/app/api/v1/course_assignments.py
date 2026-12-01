from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import CurrentAdmin
from app.db.session import get_db
from app.models.course import Course
from app.models.course_teacher import CourseTeacher
from app.models.teacher import Teacher


router = APIRouter(
    prefix="/course-assignments",
    tags=["Course Assignments"],
)

DbSession = Annotated[Session, Depends(get_db)]


class CourseAssignmentCreate(BaseModel):
    teacher_id: int
    course_id: int


@router.post("/", status_code=status.HTTP_201_CREATED)
def assign_course_to_teacher(
    assignment_data: CourseAssignmentCreate,
    db: DbSession,
    admin: CurrentAdmin,
):
    """Assign a course to a teacher. Admin access only."""

    teacher = (
        db.query(Teacher)
        .filter(Teacher.id == assignment_data.teacher_id)
        .first()
    )

    if teacher is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found.",
        )

    course = (
        db.query(Course)
        .filter(Course.id == assignment_data.course_id)
        .first()
    )

    if course is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Course not found.",
        )

    existing_assignment = (
        db.query(CourseTeacher)
        .filter(
            CourseTeacher.teacher_id == assignment_data.teacher_id,
            CourseTeacher.course_id == assignment_data.course_id,
        )
        .first()
    )

    if existing_assignment is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This course is already assigned to this teacher.",
        )

    new_assignment = CourseTeacher(
        teacher_id=assignment_data.teacher_id,
        course_id=assignment_data.course_id,
    )

    try:
        db.add(new_assignment)
        db.commit()
        db.refresh(new_assignment)
    except Exception:
        db.rollback()
        raise

    return {
        "message": "Course assigned to teacher successfully.",
        "assignment_id": new_assignment.id,
        "teacher_id": new_assignment.teacher_id,
        "course_id": new_assignment.course_id,
        "course_name": course.course_name,
    }