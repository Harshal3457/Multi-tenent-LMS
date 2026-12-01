from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.course import Course
from app.schemas.course import CourseCreate, CourseUpdate


def create_course(db: Session, course_data: CourseCreate) -> Course:
    """Create a course."""

    course = Course(
        course_code=course_data.course_code.strip(),
        course_name=course_data.course_name.strip(),
        description=course_data.description,
        credits=course_data.credits,
        status=course_data.status,
    )

    db.add(course)

    try:
        db.commit()
        db.refresh(course)
        return course
    except IntegrityError as exc:
        db.rollback()
        raise ValueError(
            "Course code already exists or course data violates a database constraint."
        ) from exc


def list_courses(
    db: Session,
    skip: int = 0,
    limit: int = 20,
) -> dict:
    """Return a paginated list of courses."""

    total = db.scalar(select(func.count()).select_from(Course)) or 0

    courses = db.scalars(
        select(Course)
        .order_by(Course.id.desc())
        .offset(skip)
        .limit(limit)
    ).all()

    return {
        "total": total,
        "courses": courses,
    }


def get_course(db: Session, course_id: int) -> Course:
    """Retrieve a course by ID."""

    course = db.get(Course, course_id)

    if course is None:
        raise ValueError("Course not found.")

    return course


def update_course(
    db: Session,
    course_id: int,
    course_data: CourseUpdate,
) -> Course:
    """Update an existing course."""

    course = db.get(Course, course_id)

    if course is None:
        raise ValueError("Course not found.")

    updates = course_data.model_dump(exclude_unset=True)

    if not updates:
        raise ValueError("No course fields were provided for update.")

    if "course_code" in updates and updates["course_code"] is not None:
        updates["course_code"] = updates["course_code"].strip()

    if "course_name" in updates and updates["course_name"] is not None:
        updates["course_name"] = updates["course_name"].strip()

    for field, value in updates.items():
        setattr(course, field, value)

    try:
        db.commit()
        db.refresh(course)
        return course
    except IntegrityError as exc:
        db.rollback()
        raise ValueError(
            "Course code already exists or course data violates a database constraint."
        ) from exc