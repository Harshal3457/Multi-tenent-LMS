from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import CurrentUser
from app.db.session import get_db
from app.schemas.assessment import (
    AssessmentCreate,
    AssessmentListResponse,
    AssessmentResponse,
    AssessmentUpdate,
)
from app.services.assessment_service import (
    create_assessment,
    get_assessment,
    list_assessments,
    update_assessment,
)

router = APIRouter(
    prefix="/assessments",
    tags=["Assessments"],
)

DatabaseSession = Annotated[Session, Depends(get_db)]


@router.post(
    "/",
    response_model=AssessmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_assessment(
    assessment_data: AssessmentCreate,
    db: DatabaseSession,
    current_user: CurrentUser,
) -> AssessmentResponse:
    """Create an assessment. Admin can create for any course; teachers only for assigned courses."""
    role = getattr(current_user.role, "value", current_user.role)
    if str(role).lower() not in ("admin", "teacher"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators and teachers can create assessments.",
        )

    try:
        return create_assessment(
            db=db,
            assessment_data=assessment_data,
            created_by=current_user.id,
            current_user=current_user,
        )
    except PermissionError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        message = str(exc)
        code = status.HTTP_404_NOT_FOUND if message == "Course not found." else status.HTTP_409_CONFLICT
        raise HTTPException(
            status_code=code,
            detail=message,
        ) from exc


@router.get(
    "/",
    response_model=AssessmentListResponse,
    status_code=status.HTTP_200_OK,
)
def get_assessments(
    db: DatabaseSession,
    current_user: CurrentUser,
    course_id: Annotated[int | None, Query(ge=1)] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=500)] = 100,
) -> AssessmentListResponse:
    """Return assessments tailored to user role: Admin (all), Teacher (assigned), Student (enrolled)."""
    try:
        return list_assessments(
            db=db,
            current_user=current_user,
            course_id=course_id,
            skip=skip,
            limit=limit,
        )
    except PermissionError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        message = str(exc)
        code = status.HTTP_404_NOT_FOUND if message == "Course not found." else status.HTTP_400_BAD_REQUEST
        raise HTTPException(
            status_code=code,
            detail=message,
        ) from exc


@router.get(
    "/{assessment_id}",
    response_model=AssessmentResponse,
    status_code=status.HTTP_200_OK,
)
def get_assessment_by_id(
    assessment_id: int,
    db: DatabaseSession,
    current_user: CurrentUser,
) -> AssessmentResponse:
    """Retrieve an assessment by ID with strict role-based course authorization."""
    try:
        return get_assessment(
            db=db,
            assessment_id=assessment_id,
            current_user=current_user,
        )
    except PermissionError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc


@router.patch(
    "/{assessment_id}",
    response_model=AssessmentResponse,
    status_code=status.HTTP_200_OK,
)
def edit_assessment(
    assessment_id: int,
    assessment_data: AssessmentUpdate,
    db: DatabaseSession,
    current_user: CurrentUser,
) -> AssessmentResponse:
    """Update assessment details. Admin or assigned teacher access only."""
    try:
        return update_assessment(
            db=db,
            assessment_id=assessment_id,
            assessment_data=assessment_data,
            current_user=current_user,
        )
    except PermissionError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        message = str(exc)
        if message in ("Assessment not found.", "Course not found."):
            code = status.HTTP_404_NOT_FOUND
        elif message == "No assessment fields were provided for update.":
            code = status.HTTP_400_BAD_REQUEST
        else:
            code = status.HTTP_409_CONFLICT

        raise HTTPException(
            status_code=code,
            detail=message,
        ) from exc