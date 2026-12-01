from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.services.email_service import send_account_credentials
from app.core.security import hash_password
from app.models import Student, User
from app.schemas.student import (
    StudentCreate,
    StudentListResponse,
    StudentResponse,
    StudentUpdate,
)


# def create_student(db: Session, data: StudentCreate) -> StudentResponse:
#     try:
#         existing_user = db.scalar(
#             select(User).where(User.email == str(data.email))
#         )

#         if existing_user:
#             raise HTTPException(
#                 status_code=409,
#                 detail="An account with this email already exists",
#             )

#         existing_student = db.scalar(
#             select(Student).where(
#                 Student.student_code == data.student_code
#             )
#         )

#         if existing_student:
#             raise HTTPException(
#                 status_code=409,
#                 detail="Student code already exists",
#             )

#         user = User(
#             email=str(data.email),
#             password_hash=hash_password(data.password),
#             role="student",
#             is_active=True,
#         )

#         db.add(user)
#         db.flush()

#         student = Student(
#             student_code=data.student_code,
#             user_id=user.id,
#             full_name=data.full_name,
#             email=str(data.email),
#             mobile=data.mobile,
#             date_of_birth=data.date_of_birth,
#             gender=data.gender,
#             address=data.address,
#             admission_date=data.admission_date,
#             status="active",
#         )

#         db.add(student)
#         db.commit()
#         db.refresh(student)

#         return StudentResponse.model_validate(student)

#     except HTTPException:
#         db.rollback()
#         raise

#     except IntegrityError as exc:
#         db.rollback()
#         raise HTTPException(
#             status_code=409,
#             detail=(
#                 "Student could not be created because "
#                 "a unique value already exists"
#             ),
#         ) from exc

#     except Exception:
#         db.rollback()
#         raise

def create_student(db: Session, data: StudentCreate) -> StudentResponse:
    try:
        existing_user = db.scalar(
            select(User).where(User.email == str(data.email))
        )

        if existing_user:
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists",
            )

        existing_student = db.scalar(
            select(Student).where(
                Student.student_code == data.student_code
            )
        )

        if existing_student:
            raise HTTPException(
                status_code=409,
                detail="Student code already exists",
            )

        user = User(
            email=str(data.email),
            password_hash=hash_password(data.password),
            role="student",
            is_active=True,
        )

        db.add(user)
        db.flush()

        student = Student(
            student_code=data.student_code,
            user_id=user.id,
            full_name=data.full_name,
            email=str(data.email),
            mobile=data.mobile,
            date_of_birth=data.date_of_birth,
            gender=data.gender,
            address=data.address,
            admission_date=data.admission_date,
            status="active",
        )

        db.add(student)
        db.commit()
        db.refresh(student)

        response = StudentResponse.model_validate(student)

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail=(
                "Student could not be created because "
                "a unique value already exists"
            ),
        ) from exc

    except Exception:
        db.rollback()
        raise

    try:
        send_account_credentials(
            recipient_email=str(data.email),
            full_name=data.full_name,
            role="student",
            initial_password=data.password,
        )
    except Exception:
        import logging

        logging.getLogger(__name__).exception(
            "Student account created, but welcome email delivery failed."
        )

    return response


def list_students(
    db: Session,
    skip: int = 0,
    limit: int = 20,
) -> StudentListResponse:
    total = db.scalar(
        select(func.count()).select_from(Student)
    ) or 0

    students = db.scalars(
        select(Student)
        .order_by(Student.id.desc())
        .offset(skip)
        .limit(limit)
    ).all()

    return StudentListResponse(
        total=total,
        students=[
            StudentResponse.model_validate(student)
            for student in students
        ],
    )


def get_student(
    db: Session,
    student_id: int,
) -> StudentResponse:
    student = db.get(Student, student_id)

    if student is None:
        raise HTTPException(
            status_code=404,
            detail="Student not found",
        )

    return StudentResponse.model_validate(student)


def update_student(
    db: Session,
    student_id: int,
    data: StudentUpdate,
) -> StudentResponse:
    student = db.get(Student, student_id)

    if student is None:
        raise HTTPException(
            status_code=404,
            detail="Student not found",
        )

    updates = data.model_dump(exclude_unset=True)

    if "status" in updates and updates["status"] is None:
        raise HTTPException(
            status_code=422,
            detail="Status cannot be null",
        )

    user = db.get(User, student.user_id)

    if user is None:
        raise HTTPException(
            status_code=500,
            detail="Student account was not found",
        )

    try:
        # Keep the student email and login email synchronized.
        if "email" in updates:
            email = (
                str(updates["email"])
                if updates["email"] is not None
                else None
            )

            if email is None:
                raise HTTPException(
                    status_code=422,
                    detail="Email cannot be null",
                )

            existing_user = db.scalar(
                select(User).where(
                    User.email == email,
                    User.id != student.user_id,
                )
            )

            if existing_user:
                raise HTTPException(
                    status_code=409,
                    detail="An account with this email already exists",
                )

            user.email = email
            updates["email"] = email

        # Synchronize the student profile status and login access.
        if "status" in updates:
            user.is_active = updates["status"] == "active"

        for field, value in updates.items():
            setattr(student, field, value)

        db.commit()
        db.refresh(student)

        return StudentResponse.model_validate(student)

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail=(
                "Student update conflicts with an existing "
                "unique value"
            ),
        ) from exc

    except Exception:
        db.rollback()
        raise
    
    
    
def get_student_by_user_id(
    db: Session,
    user_id: int,
) -> StudentResponse:
    """Retrieve a student profile using the authenticated user's ID."""

    student = (
        db.query(Student)
        .filter(Student.user_id == user_id)
        .first()
    )

    if student is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile not found.",
        )

    return StudentResponse.model_validate(student)