from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import CurrentAdmin, CurrentUser, get_current_user
from app.db.session import get_db
from app.models import User
from app.schemas.student import (
    StudentCreate,
    StudentListResponse,
    StudentResponse,
    StudentUpdate,
)
from app.services.student_service import (
    create_student,
    get_student,
    get_student_by_user_id,
    list_students,
    update_student,
)

router = APIRouter(prefix="/students", tags=["Students"])

DatabaseSession = Annotated[Session, Depends(get_db)]


@router.post(
    "/",
    response_model=StudentResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_student(
    student_data: StudentCreate,
    db: DatabaseSession,
    admin: CurrentAdmin,
) -> StudentResponse:
    """Create a student account and profile. Admin access only."""
    return create_student(db, student_data)


@router.get(
    "/",
    response_model=StudentListResponse,
    status_code=status.HTTP_200_OK,
)
def get_students(
    db: DatabaseSession,
    admin: CurrentAdmin,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
) -> StudentListResponse:
    """Return a paginated list of students. Admin access only."""
    return list_students(db, skip=skip, limit=limit)


@router.get(
    "/me",
    response_model=StudentResponse,
    status_code=status.HTTP_200_OK,
)
def get_my_student_profile(
    db: DatabaseSession,
    current_user: CurrentUser,
) -> StudentResponse:
    """Retrieve the authenticated student's profile."""

    role = current_user.role
    if hasattr(role, "value"):
        role = role.value

    if str(role).lower() != "student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only students can access their student profile.",
        )

    return get_student_by_user_id(db, current_user.id)


@router.get(
    "/{student_id}",
    response_model=StudentResponse,
    status_code=status.HTTP_200_OK,
)
def get_student_by_id(
    student_id: int,
    db: DatabaseSession,
    admin: CurrentAdmin,
) -> StudentResponse:
    """Retrieve a student by ID. Admin access only."""
    return get_student(db, student_id)


@router.patch(
    "/{student_id}",
    response_model=StudentResponse,
    status_code=status.HTTP_200_OK,
)
def edit_student(
    student_id: int,
    student_data: StudentUpdate,
    db: DatabaseSession,
    admin: CurrentAdmin,
) -> StudentResponse:
    """Update student details. Admin access only."""
    return update_student(db, student_id, student_data)