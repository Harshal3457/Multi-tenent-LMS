from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.deps import CurrentAdmin, CurrentTeacher
from app.db.session import get_db
from app.schemas.teacher import (
    TeacherCreate,
    TeacherListResponse,
    TeacherResponse,
    TeacherUpdate,
)
from app.services.teacher_service import (
    create_teacher,
    get_teacher,
    get_teacher_by_user_id,
    list_teachers,
    update_teacher,
)

router = APIRouter(
    prefix="/teachers",
    tags=["Teachers"],
)

DatabaseSession = Annotated[Session, Depends(get_db)]


@router.post(
    "/",
    response_model=TeacherResponse,
    status_code=201,
)
def register_teacher(
    teacher_data: TeacherCreate,
    db: DatabaseSession,
    admin: CurrentAdmin,
) -> TeacherResponse:
    """Create a teacher account and profile. Admin access only."""

    try:
        return create_teacher(db, teacher_data)
    except ValueError as exc:
        raise HTTPException(
            status_code=409,
            detail=str(exc),
        ) from exc


@router.get(
    "/",
    response_model=TeacherListResponse,
)
def get_teachers(
    db: DatabaseSession,
    admin: CurrentAdmin,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
) -> dict:
    """Return a paginated list of teachers. Admin access only."""

    return list_teachers(
        db,
        skip=skip,
        limit=limit,
    )


@router.get(
    "/me",
    response_model=TeacherResponse,
)
def get_my_teacher_profile(
    db: DatabaseSession,
    current_teacher: CurrentTeacher,
) -> TeacherResponse:
    """Retrieve the authenticated teacher's own profile."""

    try:
        return get_teacher_by_user_id(db, current_teacher.id)
    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        ) from exc


@router.get(
    "/{teacher_id}",
    response_model=TeacherResponse,
)
def get_teacher_by_id(
    teacher_id: int,
    db: DatabaseSession,
    admin: CurrentAdmin,
) -> TeacherResponse:
    """Retrieve one teacher. Admin access only."""

    try:
        return get_teacher(db, teacher_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        ) from exc


@router.patch(
    "/{teacher_id}",
    response_model=TeacherResponse,
)
def edit_teacher(
    teacher_id: int,
    teacher_data: TeacherUpdate,
    db: DatabaseSession,
    admin: CurrentAdmin,
) -> TeacherResponse:
    """Update teacher details or account status. Admin access only."""

    try:
        return update_teacher(
            db,
            teacher_id,
            teacher_data,
        )
    except ValueError as exc:
        status_code = (
            404 if str(exc) == "Teacher not found."
            else 409 if "already exists" in str(exc)
            else 400
        )

        raise HTTPException(
            status_code=status_code,
            detail=str(exc),
        ) from exc