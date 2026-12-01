from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import CurrentAdmin, CurrentUser
from app.db.session import get_db
from app.schemas.enrollment import (
    EnrollmentCreate,
    EnrollmentListResponse,
    EnrollmentResponse,
    EnrollmentUpdate,
)
from app.services.enrollment_service import (
    create_enrollment,
    get_enrollment,
    get_student_enrollments,
    list_enrollments,
    update_enrollment,
)

router = APIRouter(prefix="/enrollments", tags=["Enrollments"])

DbSession = Annotated[Session, Depends(get_db)]


@router.post(
    "/",
    response_model=EnrollmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_enrollment(
    enrollment_data: EnrollmentCreate,
    db: DbSession,
    current_admin: CurrentAdmin,
) -> EnrollmentResponse:
    """Enroll a student in a course. Admin access only."""

    try:
        return create_enrollment(
            db=db,
            enrollment_data=enrollment_data,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc


@router.get(
    "/",
    response_model=EnrollmentListResponse,
)
def get_enrollments(
    db: DbSession,
    current_admin: CurrentAdmin,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=500),
) -> EnrollmentListResponse:
    """List enrollments. Admin access only."""

    total, enrollments = list_enrollments(
        db=db,
        skip=skip,
        limit=limit,
    )

    return EnrollmentListResponse(
        total=total,
        enrollments=enrollments,
    )


# IMPORTANT: Keep this static route before /{enrollment_id}.
@router.get(
    "/my-courses",
    response_model=list[EnrollmentResponse],
)
def get_my_courses(
    db: DbSession,
    current_user: CurrentUser,
) -> list[EnrollmentResponse]:
    """Return the authenticated student's active course enrollments."""

    role = current_user.role

    if hasattr(role, "value"):
        role = role.value

    if str(role).lower() != "student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only students can access their enrolled courses.",
        )

    try:
        return get_student_enrollments(
            db=db,
            user_id=current_user.id,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc


@router.get(
    "/{enrollment_id}",
    response_model=EnrollmentResponse,
)
def get_enrollment_by_id(
    enrollment_id: int,
    db: DbSession,
    current_admin: CurrentAdmin,
) -> EnrollmentResponse:
    """Retrieve an enrollment by ID. Admin access only."""

    enrollment = get_enrollment(
        db=db,
        enrollment_id=enrollment_id,
    )

    if enrollment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Enrollment not found.",
        )

    return enrollment


@router.patch(
    "/{enrollment_id}",
    response_model=EnrollmentResponse,
)
def edit_enrollment(
    enrollment_id: int,
    enrollment_data: EnrollmentUpdate,
    db: DbSession,
    current_admin: CurrentAdmin,
) -> EnrollmentResponse:
    """Update an enrollment. Admin access only."""

    try:
        enrollment = update_enrollment(
            db=db,
            enrollment_id=enrollment_id,
            enrollment_data=enrollment_data,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    if enrollment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Enrollment not found.",
        )

    return enrollment