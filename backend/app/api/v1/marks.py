from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import CurrentAdmin, CurrentUser
from app.db.session import get_db
from app.schemas.mark import (
    MarkCreate,
    MarkListResponse,
    MarkResponse,
    MarkUpdate,
)
from app.services.mark_service import (
    create_mark,
    get_mark,
    list_marks,
    update_mark,
)
from sqlalchemy import and_, select
from app.models.course_teacher import CourseTeacher
from app.models.teacher import Teacher
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.models.mark import Mark
from app.models.enrollment import Enrollment
from app.models.student import Student
from app.models.assessment import Assessment
from app.api.deps import CurrentAdmin, CurrentTeacher, CurrentUser

router = APIRouter(prefix="/marks", tags=["Marks"])

DbSession = Annotated[Session, Depends(get_db)]


@router.post(
    "/",
    response_model=MarkResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_mark(
    mark_data: MarkCreate,
    db: DbSession,
    current_user: CurrentUser,
) -> MarkResponse:
    """Enter marks. Admin and teacher access."""

    if current_user.role not in ("admin", "teacher"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins and teachers can enter marks.",
        )

    try:
        if current_user.role == "teacher":
            return create_mark(
                db=db,
                mark_data=mark_data,
                entered_by=current_user.id,
                teacher_user_id=current_user.id,
            )

        return create_mark(
            db=db,
            mark_data=mark_data,
            entered_by=current_user.id,
        )

    except ValueError as exc:
        message = str(exc)

        if message in (
            "Active teacher profile not found.",
            "You are not assigned to this course.",
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=message,
            ) from exc

    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=message,
    ) from exc
     


@router.get(
    "/",
    response_model=MarkListResponse,
)
def get_marks(
    db: DbSession,
    current_admin: CurrentAdmin,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=500),
) -> MarkListResponse:
    """List marks. Admin access only."""

    total, marks = list_marks(
        db=db,
        skip=skip,
        limit=limit,
    )

    return MarkListResponse(
        total=total,
        marks=marks,
    )

@router.get(
    "/my-results",
    response_model=list[MarkResponse],
)
def get_my_results(
    db: DbSession,
    current_user: CurrentUser,
) -> list[MarkResponse]:
    """Return marks belonging to the authenticated student."""

    if current_user.role != "student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only students can view their results.",
        )

    from sqlalchemy.orm import joinedload
    from app.models.course import Course

    marks = db.scalars(
        select(Mark)
        .join(Enrollment, Enrollment.id == Mark.enrollment_id)
        .join(Student, Student.id == Enrollment.student_id)
        .options(
            joinedload(Mark.assessment).joinedload(Assessment.course)
        )
        .where(Student.user_id == current_user.id)
        .order_by(Mark.id.desc())
    ).all()

    return list(marks)


@router.get(
    "/teacher/assessment/{assessment_id}",
)
def get_teacher_assessment_marks(
    assessment_id: int,
    db: DbSession,
    current_teacher: CurrentTeacher,
):
    """Return marks and unmarked students for an assigned assessment."""

    teacher = db.scalar(
        select(Teacher).where(
            Teacher.user_id == current_teacher.id,
            Teacher.status == "active",
        )
    )

    if teacher is None:
        raise HTTPException(
            status_code=403,
            detail="Active teacher profile not found.",
        )

    assessment = db.get(Assessment, assessment_id)

    if assessment is None:
        raise HTTPException(
            status_code=404,
            detail="Assessment not found.",
        )

    assignment = db.scalar(
        select(CourseTeacher.id).where(
            CourseTeacher.teacher_id == teacher.id,
            CourseTeacher.course_id == assessment.course_id,
        )
    )

    if assignment is None:
        raise HTTPException(
            status_code=403,
            detail="This assessment is not in your assigned course.",
        )

    rows = db.execute(
        select(Enrollment, Student, Mark)
        .join(
            Student,
            Student.id == Enrollment.student_id,
        )
        .outerjoin(
            Mark,
            and_(
                Mark.enrollment_id == Enrollment.id,
                Mark.assessment_id == assessment_id,
            ),
        )
        .where(
            Enrollment.course_id == assessment.course_id,
            Enrollment.status == "active",
        )
        .order_by(Student.full_name)
    ).all()

    return [
        {
            "enrollment_id": enrollment.id,
            "student_id": student.id,
            "student_code": student.student_code,
            "student_name": student.full_name,
            "assessment_id": assessment_id,
            "obtained_marks": (
                str(mark.obtained_marks)
                if mark is not None
                else None
            ),
            "remarks": mark.remarks if mark else None,
            "mark_id": mark.id if mark else None,
            "is_entered": mark is not None,
        }
        for enrollment, student, mark in rows
    ]


@router.get(
    "/{mark_id}",
    response_model=MarkResponse,
)
def get_mark_by_id(
    mark_id: int,
    db: DbSession,
    current_admin: CurrentAdmin,
) -> MarkResponse:
    """Retrieve a mark by ID. Admin access only."""

    mark = get_mark(
        db=db,
        mark_id=mark_id,
    )

    if mark is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mark not found.",
        )

    return mark


@router.patch(
    "/{mark_id}",
    response_model=MarkResponse,
)
def edit_mark(
    mark_id: int,
    mark_data: MarkUpdate,
    db: DbSession,
    current_user: CurrentUser,
) -> MarkResponse:
    """Update marks. Admin and teacher access."""

    if current_user.role not in ("admin", "teacher"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins and teachers can update marks.",
        )

    try:
        if current_user.role == "teacher":
            mark = update_mark(
                db=db,
                mark_id=mark_id,
                mark_data=mark_data,
                updated_by=current_user.id,
                teacher_user_id=current_user.id,
            )
        else:
            mark = update_mark(
                db=db,
                mark_id=mark_id,
                mark_data=mark_data,
                updated_by=current_user.id,
            )

    except ValueError as exc:
        message = str(exc)

        if message in (
            "Active teacher profile not found.",
            "You are not assigned to this course.",
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=message,
            ) from exc

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=message,
        ) from exc

    if mark is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mark not found.",
        )

    return mark