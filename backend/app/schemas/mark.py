from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class MarkCreate(BaseModel):
    enrollment_id: int = Field(gt=0)
    assessment_id: int = Field(gt=0)
    obtained_marks: Decimal = Field(
        ge=0,
        max_digits=7,
        decimal_places=2,
    )
    remarks: str | None = None


class MarkUpdate(BaseModel):
    obtained_marks: Decimal = Field(
        ge=0,
        max_digits=7,
        decimal_places=2,
    )
    remarks: str | None = None


class MarkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    enrollment_id: int
    assessment_id: int
    obtained_marks: Decimal
    remarks: str | None
    entered_by: int
    updated_by: int | None
    created_at: datetime
    updated_at: datetime


class MarkListResponse(BaseModel):
    total: int
    marks: list[MarkResponse]