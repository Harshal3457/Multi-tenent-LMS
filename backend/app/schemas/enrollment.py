from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.course import CourseResponse


class EnrollmentCreate(BaseModel):
    student_id: int = Field(gt=0)
    course_id: int = Field(gt=0)
    enrollment_date: date = Field(default_factory=date.today)


class EnrollmentUpdate(BaseModel):
    enrollment_date: date | None = None
    status: Literal["active", "inactive"] | None = None


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    student_id: int
    course_id: int
    enrollment_date: date
    status: str
    created_at: datetime
    updated_at: datetime
    course: CourseResponse | None = None


class EnrollmentListResponse(BaseModel):
    total: int
    enrollments: list[EnrollmentResponse]
    
    
