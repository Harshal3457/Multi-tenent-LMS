from datetime import date
import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


class StudentCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    student_code: str = Field(min_length=1, max_length=50)
    full_name: str = Field(min_length=2, max_length=150)
    mobile: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    address: str | None = None
    admission_date: date = Field(default_factory=date.today)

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

    @field_validator("student_code")
    @classmethod
    def validate_student_code(cls, v: str) -> str:
        v = v.strip().upper()
        if len(v) < 1:
            raise ValueError("Student code is required.")
        if len(v) > 50:
            raise ValueError("Student code cannot exceed 50 characters.")
        if not re.match(r"^[a-zA-Z0-9\-_]+$", v):
            raise ValueError("Student code can only contain letters, numbers, hyphens, and underscores.")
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

    @field_validator("date_of_birth")
    @classmethod
    def validate_dob(cls, v: date | None) -> date | None:
        if v is not None:
            if v > date.today():
                raise ValueError("Date of birth cannot be in the future.")
            if v == date.today():
                raise ValueError("Date of birth must be a past date.")
            if v.year < 1920:
                raise ValueError("Please provide a valid date of birth.")
            
        return v

    @field_validator("gender", mode="before")
    @classmethod
    def validate_gender(cls, v: str | None) -> str | None:
        if v is None:
            return None
        if isinstance(v, str):
            v = v.strip()
            if not v:
                return None
            if v not in ("Male", "Female", "Other"):
                raise ValueError("Gender must be 'Male', 'Female', or 'Other'.")
            return v
        return v

    @field_validator("address", mode="before")
    @classmethod
    def validate_address(cls, v: str | None) -> str | None:
        if v is None:
            return None
        if isinstance(v, str):
            v = v.strip()
            if not v:
                return None
            if len(v) > 500:
                raise ValueError("Address cannot exceed 500 characters.")
            return v
        return v

    @model_validator(mode="after")
    def validate_dates(self):
        if self.date_of_birth and self.admission_date:
            if self.date_of_birth >= self.admission_date:
                raise ValueError("Date of birth must be before the admission date.")
            age_at_admission = (self.admission_date - self.date_of_birth).days // 365
            if age_at_admission < 2:
                raise ValueError("Student must be at least 2 years old at the date of admission.")
        return self


class StudentUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    email: EmailStr | None = None
    mobile: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    address: str | None = None
    status: Literal["active", "inactive"] | None = None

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

    @field_validator("date_of_birth")
    @classmethod
    def validate_dob(cls, v: date | None) -> date | None:
        if v is not None:
            if v > date.today():
                raise ValueError("Date of birth cannot be in the future.")
            if v == date.today():
                raise ValueError("Date of birth must be a past date.")
            if v.year < 1920:
                raise ValueError("Please provide a valid date of birth.")
        return v

    @field_validator("gender", mode="before")
    @classmethod
    def validate_gender(cls, v: str | None) -> str | None:
        if v is None:
            return None
        if isinstance(v, str):
            v = v.strip()
            if not v:
                return None
            if v not in ("Male", "Female", "Other"):
                raise ValueError("Gender must be 'Male', 'Female', or 'Other'.")
            return v
        return v

    @field_validator("address", mode="before")
    @classmethod
    def validate_address(cls, v: str | None) -> str | None:
        if v is None:
            return None
        if isinstance(v, str):
            v = v.strip()
            if not v:
                return None
            if len(v) > 500:
                raise ValueError("Address cannot exceed 500 characters.")
            return v
        return v


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    student_code: str
    user_id: int
    full_name: str
    email: EmailStr | None
    mobile: str | None
    date_of_birth: date | None
    gender: str | None
    address: str | None
    admission_date: date
    status: str


class StudentListResponse(BaseModel):
    total: int
    students: list[StudentResponse]