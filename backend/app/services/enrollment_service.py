from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.course import Course
from app.models.enrollment import Enrollment
from app.models.student import Student
from app.schemas.enrollment import EnrollmentCreate, EnrollmentUpdate


def create_enrollment(
    db: Session,
    enrollment_data: EnrollmentCreate,
) -> Enrollment:
    """Create an enrollment after validating the student and course."""

    student = db.scalar(
        select(Student).where(
            Student.id == enrollment_data.student_id
        )
    )

    if not student:
        raise ValueError("Student not found.")

    if student.status != "active":
        raise ValueError("Cannot enroll an inactive student.")

    course = db.scalar(
        select(Course).where(
            Course.id == enrollment_data.course_id
        )
    )

    if not course:
        raise ValueError("Course not found.")

    if course.status != "active":
        raise ValueError("Cannot enroll a student in an inactive course.")

    existing_enrollment = db.scalar(
        select(Enrollment).where(
            Enrollment.student_id == enrollment_data.student_id,
            Enrollment.course_id == enrollment_data.course_id,
        )
    )

    if existing_enrollment:
        raise ValueError(
            "This student is already enrolled in this course."
        )

    enrollment = Enrollment(
        student_id=enrollment_data.student_id,
        course_id=enrollment_data.course_id,
        enrollment_date=enrollment_data.enrollment_date,
    )

    try:
        db.add(enrollment)
        db.commit()
        db.refresh(enrollment)
        return enrollment
    except IntegrityError as exc:
        db.rollback()
        raise ValueError(
            "Unable to create enrollment. It may already exist."
        ) from exc


def list_enrollments(
    db: Session,
    skip: int = 0,
    limit: int = 100,
) -> tuple[int, list[Enrollment]]:
    """Return paginated enrollments and the total count."""

    total = db.scalar(
        select(func.count()).select_from(Enrollment)
    ) or 0

    enrollments = list(
        db.scalars(
            select(Enrollment)
            .options(
                joinedload(Enrollment.course).selectinload(Course.teachers)
            )
            .order_by(Enrollment.id.desc())
            .offset(skip)
            .limit(limit)
        ).unique().all()
    )

    return total, enrollments


def get_enrollment(
    db: Session,
    enrollment_id: int,
) -> Enrollment | None:
    """Retrieve an enrollment by ID."""

    return db.scalar(
        select(Enrollment)
        .options(
            joinedload(Enrollment.course).selectinload(Course.teachers)
        )
        .where(
            Enrollment.id == enrollment_id
        )
    )


def update_enrollment(
    db: Session,
    enrollment_id: int,
    enrollment_data: EnrollmentUpdate,
) -> Enrollment | None:
    """Update an enrollment's date or status."""

    enrollment = get_enrollment(db, enrollment_id)

    if enrollment is None:
        return None

    update_data = enrollment_data.model_dump(exclude_unset=True)

    if (
        "status" in update_data
        and update_data["status"] == "active"
    ):
        student = db.get(Student, enrollment.student_id)
        course = db.get(Course, enrollment.course_id)

        if not student or student.status != "active":
            raise ValueError(
                "Cannot activate enrollment for an inactive student."
            )

        if not course or course.status != "active":
            raise ValueError(
                "Cannot activate enrollment for an inactive course."
            )

    for field, value in update_data.items():
        setattr(enrollment, field, value)

    try:
        db.commit()
        db.refresh(enrollment)
        return enrollment
    except IntegrityError as exc:
        db.rollback()
        raise ValueError(
            "Unable to update enrollment."
        ) from exc  
        
# def get_student_enrollments(
#     db: Session,
#     user_id: int,
# ) -> list[Enrollment]:
#     """Return active course enrollments for the authenticated student."""

#     student = db.scalar(
#         select(Student).where(Student.user_id == user_id)
#     )

#     if student is None:
#         raise ValueError("Student profile not found.")

#     enrollments = db.scalars(
#         select(Enrollment)
#         .options(
#             joinedload(Enrollment.course).selectinload(Course.teachers)
#         )
#         .where(
#             Enrollment.student_id == student.id,
#             Enrollment.status == "active",
#         )
#         .order_by(Enrollment.enrollment_date.desc(), Enrollment.id.desc())
#     ).unique().all()

#     return list(enrollments)


def get_student_enrollments(
    db: Session,
    user_id: int,
) -> list[Enrollment]:
    """Return active enrollments for active courses of the authenticated student."""

    student = db.scalar(
        select(Student).where(Student.user_id == user_id)
    )

    if student is None:
        raise ValueError("Student profile not found.")

    enrollments = db.scalars(
        select(Enrollment)
        .join(Enrollment.course)
        .options(
            joinedload(Enrollment.course).selectinload(Course.teachers)
        )
        .where(
            Enrollment.student_id == student.id,
            Enrollment.status == "active",
            Course.status == "active",
        )
        .order_by(
            Enrollment.enrollment_date.desc(),
            Enrollment.id.desc(),
        )
    ).unique().all()

    return list(enrollments)