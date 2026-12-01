from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.course import CourseResponse


class AssessmentCreate(BaseModel):
    course_id: int = Field(gt=0)
    assessment_name: str = Field(min_length=2, max_length=150)
    assessment_type: str = Field(min_length=2, max_length=50)
    max_marks: Decimal = Field(gt=0, max_digits=7, decimal_places=2)
    assessment_date: date


class AssessmentUpdate(BaseModel):
    course_id: int | None = Field(default=None, gt=0)
    assessment_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
    )
    assessment_type: str | None = Field(
        default=None,
        min_length=2,
        max_length=50,
    )
    max_marks: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=7,
        decimal_places=2,
    )
    assessment_date: date | None = None


class AssessmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    course_id: int
    assessment_name: str
    assessment_type: str
    max_marks: Decimal
    assessment_date: date
    created_by: int
    created_at: datetime
    updated_at: datetime
    course: CourseResponse | None = None


class AssessmentListResponse(BaseModel):
    total: int
    assessments: list[AssessmentResponse]