from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class CourseCreate(BaseModel):
    course_code: str = Field(
        min_length=1,
        max_length=30,
    )
    course_name: str = Field(
        min_length=2,
        max_length=150,
    )
    description: str | None = None
    credits: int = Field(gt=0)
    status: Literal["active", "inactive"] = "active"


class CourseUpdate(BaseModel):
    course_code: str | None = Field(
        default=None,
        min_length=1,
        max_length=30,
    )
    course_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
    )
    description: str | None = None
    credits: int | None = Field(
        default=None,
        gt=0,
    )
    status: Literal["active", "inactive"] | None = None


class CourseTeacherResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_code: str | None = None
    full_name: str
    email: str | None = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    course_code: str
    course_name: str
    description: str | None = None
    credits: int
    status: str
    created_at: datetime
    updated_at: datetime
    teachers: list[CourseTeacherResponse] = Field(default_factory=list)


class CourseListResponse(BaseModel):
    total: int
    courses: list[CourseResponse]