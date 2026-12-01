from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.assessment import Assessment
from app.models.enrollment import Enrollment
from app.models.mark import Mark
from app.models.student import Student
from app.schemas.mark import MarkCreate, MarkUpdate
from app.models.course_teacher import CourseTeacher
from app.models.teacher import Teacher



def validate_teacher_assignment(
    db: Session,
    teacher_user_id: int,
    enrollment_id: int,
    assessment_id: int,
) -> None:
    """
    Validate that a teacher can manage marks
    for the specified student enrollment and assessment.
    """

    teacher = db.scalar(
        select(Teacher).where(
            Teacher.user_id == teacher_user_id,
            Teacher.status == "active",
        )
    )

    if teacher is None:
        raise ValueError("Active teacher profile not found.")

    enrollment = db.scalar(
        select(Enrollment).where(
            Enrollment.id == enrollment_id
        )
    )

    if enrollment is None:
        raise ValueError("Enrollment not found.")

    if enrollment.status != "active":
        raise ValueError("Cannot manage marks for inactive enrollment.")

    assessment = db.scalar(
        select(Assessment).where(
            Assessment.id == assessment_id
        )
    )

    if assessment is None:
        raise ValueError("Assessment not found.")

    if assessment.course_id != enrollment.course_id:
        raise ValueError(
            "Assessment does not belong to the student's course."
        )

    assignment = db.scalar(
        select(CourseTeacher.id).where(
            CourseTeacher.teacher_id == teacher.id,
            CourseTeacher.course_id == enrollment.course_id,
        )
    )

    if assignment is None:
        raise ValueError(
            "You are not assigned to this course."
        )




# def create_mark(
#     db: Session,
#     mark_data: MarkCreate,
#     entered_by: int,
# ) -> Mark:
#     """Create marks after validating enrollment and assessment."""

#     enrollment = db.scalar(
#         select(Enrollment).where(
#             Enrollment.id == mark_data.enrollment_id
#         )
#     )

#     if not enrollment:
#         raise ValueError("Enrollment not found.")

#     if enrollment.status != "active":
#         raise ValueError("Cannot enter marks for an inactive enrollment.")

#     assessment = db.scalar(
#         select(Assessment).where(
#             Assessment.id == mark_data.assessment_id
#         )
#     )

#     if not assessment:
#         raise ValueError("Assessment not found.")

#     if assessment.course_id != enrollment.course_id:
#         raise ValueError(
#             "The assessment does not belong to the student's enrolled course."
#         )

#     if mark_data.obtained_marks > assessment.max_marks:
#         raise ValueError(
#             f"Obtained marks cannot exceed {assessment.max_marks}."
#         )

#     mark = Mark(
#         enrollment_id=mark_data.enrollment_id,
#         assessment_id=mark_data.assessment_id,
#         obtained_marks=mark_data.obtained_marks,
#         remarks=mark_data.remarks,
#         entered_by=entered_by,
#     )

#     try:
#         db.add(mark)
#         db.commit()
#         db.refresh(mark)
#         return mark
#     except IntegrityError as exc:
#         db.rollback()
#         raise ValueError(
#             "Marks already exist for this enrollment and assessment."
#         ) from exc

def create_mark(
    db: Session,
    mark_data: MarkCreate,
    entered_by: int,
    teacher_user_id: int | None = None,
) -> Mark:
    """Create marks after validating enrollment and assessment."""

    enrollment = db.scalar(
        select(Enrollment).where(
            Enrollment.id == mark_data.enrollment_id
        )
    )

    if not enrollment:
        raise ValueError("Enrollment not found.")

    if enrollment.status != "active":
        raise ValueError(
            "Cannot enter marks for an inactive enrollment."
        )

    assessment = db.scalar(
        select(Assessment).where(
            Assessment.id == mark_data.assessment_id
        )
    )

    if not assessment:
        raise ValueError("Assessment not found.")

    if assessment.course_id != enrollment.course_id:
        raise ValueError(
            "The assessment does not belong to the student's enrolled course."
        )

    # Teacher authorization
    if teacher_user_id is not None:
        validate_teacher_assignment(
            db=db,
            teacher_user_id=teacher_user_id,
            enrollment_id=mark_data.enrollment_id,
            assessment_id=mark_data.assessment_id,
        )

    if mark_data.obtained_marks < 0:
        raise ValueError("Obtained marks cannot be negative.")

    if mark_data.obtained_marks > assessment.max_marks:
        raise ValueError(
            f"Obtained marks cannot exceed {assessment.max_marks}."
        )

    mark = Mark(
        enrollment_id=mark_data.enrollment_id,
        assessment_id=mark_data.assessment_id,
        obtained_marks=mark_data.obtained_marks,
        remarks=mark_data.remarks,
        entered_by=entered_by,
    )

    try:
        db.add(mark)
        db.commit()
        db.refresh(mark)
        return mark

    except IntegrityError as exc:
        db.rollback()
        raise ValueError(
            "Marks already exist for this enrollment and assessment."
        ) from exc

def list_marks(
    db: Session,
    skip: int = 0,
    limit: int = 100,
) -> tuple[int, list[Mark]]:
    """Return paginated marks and their total count."""

    total = db.scalar(
        select(func.count()).select_from(Mark)
    ) or 0

    marks = list(
        db.scalars(
            select(Mark)
            .order_by(Mark.id.desc())
            .offset(skip)
            .limit(limit)
        ).all()
    )

    return total, marks


def get_mark(
    db: Session,
    mark_id: int,
) -> Mark | None:
    """Retrieve a mark by its ID."""

    return db.scalar(
        select(Mark).where(Mark.id == mark_id)
    )


# def update_mark(
#     db: Session,
#     mark_id: int,
#     mark_data: MarkUpdate,
#     updated_by: int,
# ) -> Mark | None:
#     """Update marks and track the user making the change."""

#     mark = get_mark(db, mark_id)

#     if not mark:
#         return None

#     assessment = db.scalar(
#         select(Assessment).where(
#             Assessment.id == mark.assessment_id
#         )
#     )

#     if not assessment:
#         raise ValueError("Assessment not found.")

#     if mark_data.obtained_marks > assessment.max_marks:
#         raise ValueError(
#             f"Obtained marks cannot exceed {assessment.max_marks}."
#         )

#     mark.obtained_marks = mark_data.obtained_marks
#     mark.remarks = mark_data.remarks
#     mark.updated_by = updated_by

#     try:
#         db.commit()
#         db.refresh(mark)
#         return mark
#     except IntegrityError as exc:
#         db.rollback()
#         raise ValueError("Unable to update marks.") from exc


def update_mark(
    db: Session,
    mark_id: int,
    mark_data: MarkUpdate,
    updated_by: int,
    teacher_user_id: int | None = None,
) -> Mark | None:
    """Update marks and track the user making the change."""

    mark = get_mark(db, mark_id)

    if not mark:
        return None

    # Verify teacher assignment using the EXISTING mark.
    if teacher_user_id is not None:
        validate_teacher_assignment(
            db=db,
            teacher_user_id=teacher_user_id,
            enrollment_id=mark.enrollment_id,
            assessment_id=mark.assessment_id,
        )

    assessment = db.scalar(
        select(Assessment).where(
            Assessment.id == mark.assessment_id
        )
    )

    if not assessment:
        raise ValueError("Assessment not found.")

    if mark_data.obtained_marks < 0:
        raise ValueError("Obtained marks cannot be negative.")

    if mark_data.obtained_marks > assessment.max_marks:
        raise ValueError(
            f"Obtained marks cannot exceed {assessment.max_marks}."
        )

    mark.obtained_marks = mark_data.obtained_marks
    mark.remarks = mark_data.remarks
    mark.updated_by = updated_by

    try:
        db.commit()
        db.refresh(mark)
        return mark

    except IntegrityError as exc:
        db.rollback()
        raise ValueError("Unable to update marks.") from exc    