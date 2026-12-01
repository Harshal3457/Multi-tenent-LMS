from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import CurrentAdmin
from app.db.session import get_db
from app.schemas.course import (
    CourseCreate,
    CourseListResponse,
    CourseResponse,
    CourseUpdate,
)
from app.services.course_service import (
    create_course,
    get_course,
    list_courses,
    update_course,
)

router = APIRouter(prefix="/courses", tags=["Courses"])

DatabaseSession = Annotated[Session, Depends(get_db)]


@router.post(
    "/",
    response_model=CourseResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_course(
    course_data: CourseCreate,
    db: DatabaseSession,
    admin: CurrentAdmin,
) -> CourseResponse:
    """Create a course. Admin access only."""

    try:
        return create_course(db, course_data)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.get(
    "/",
    response_model=CourseListResponse,
    status_code=status.HTTP_200_OK,
)
def get_courses(
    db: DatabaseSession,
    admin: CurrentAdmin,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
) -> CourseListResponse:
    """Return a paginated list of courses. Admin access only."""

    return list_courses(db, skip=skip, limit=limit)


@router.get(
    "/{course_id}",
    response_model=CourseResponse,
    status_code=status.HTTP_200_OK,
)
def get_course_by_id(
    course_id: int,
    db: DatabaseSession,
    admin: CurrentAdmin,
) -> CourseResponse:
    """Retrieve a course by ID. Admin access only."""

    try:
        return get_course(db, course_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc


@router.patch(
    "/{course_id}",
    response_model=CourseResponse,
    status_code=status.HTTP_200_OK,
)
def edit_course(
    course_id: int,
    course_data: CourseUpdate,
    db: DatabaseSession,
    admin: CurrentAdmin,
) -> CourseResponse:
    """Update course details. Admin access only."""

    try:
        return update_course(db, course_id, course_data)
    except ValueError as exc:
        message = str(exc)

        if message == "Course not found.":
            status_code = status.HTTP_404_NOT_FOUND
        elif message == "No course fields were provided for update.":
            status_code = status.HTTP_400_BAD_REQUEST
        else:
            status_code = status.HTTP_409_CONFLICT

        raise HTTPException(
            status_code=status_code,
            detail=message,
        ) from exc