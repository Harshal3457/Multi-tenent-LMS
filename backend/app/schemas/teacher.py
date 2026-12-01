from datetime import datetime
import re

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class TeacherCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    employee_code: str = Field(min_length=1, max_length=50)
    full_name: str = Field(min_length=2, max_length=150)
    mobile: str | None = None

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Full name must be at least 2 characters long.")
        if len(v) > 150:
            raise ValueError("Full name cannot exceed 150 characters.")
        if not re.search(r"[a-zA-Z]", v):
            raise ValueError("Full name must contain letters.")
        return v

    @field_validator("employee_code")
    @classmethod
    def validate_employee_code(cls, v: str) -> str:
        v = v.strip().upper()
        if len(v) < 1:
            raise ValueError("Employee code cannot be empty.")
        if len(v) > 50:
            raise ValueError("Employee code cannot exceed 50 characters.")
        if not re.match(r"^[a-zA-Z0-9\-_]+$", v):
            raise ValueError("Employee code can only contain letters, numbers, hyphens, and underscores.")
        return v

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long.")
        if len(v) > 128:
            raise ValueError("Password cannot exceed 128 characters.")
        return v

    @field_validator("mobile", mode="before")
    @classmethod
    def validate_mobile(cls, v: str | None) -> str | None:
        if v is None:
            return None
        if isinstance(v, str):
            v = v.strip().replace(" ", "").replace("-", "")
            if not v:
                return None
            if not re.match(r"^[6-9]\d{9}$", v):
                raise ValueError("Mobile number must be a valid 10-digit number starting with 6, 7, 8, or 9.")
            return v
        return str(v)


class TeacherUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    email: EmailStr | None = None
    mobile: str | None = None
    status: str | None = None

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: str | None) -> str | None:
        if v is not None:
            v = v.strip()
            if len(v) < 2:
                raise ValueError("Full name must be at least 2 characters long.")
            if len(v) > 150:
                raise ValueError("Full name cannot exceed 150 characters.")
            if not re.search(r"[a-zA-Z]", v):
                raise ValueError("Full name must contain letters.")
            return v
        return v

    @field_validator("mobile", mode="before")
    @classmethod
    def validate_mobile(cls, v: str | None) -> str | None:
        if v is None:
            return None
        if isinstance(v, str):
            v = v.strip().replace(" ", "").replace("-", "")
            if not v:
                return None
            if not re.match(r"^[6-9]\d{9}$", v):
                raise ValueError("Mobile number must be a valid 10-digit number starting with 6, 7, 8, or 9.")
            return v
        return str(v)


class TeacherResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_code: str
    user_id: int
    full_name: str
    email: EmailStr
    mobile: str | None
    status: str
    created_at: datetime
    updated_at: datetime


class TeacherListResponse(BaseModel):
    total: int
    teachers: list[TeacherResponse]