from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models import Teacher, User
from app.schemas.teacher import TeacherCreate, TeacherUpdate
from app.services.email_service import send_account_credentials

# def create_teacher(db: Session, teacher_data: TeacherCreate) -> Teacher:
#     """Create a teacher account and profile in one transaction."""

#     existing_user = (
#         db.query(User)
#         .filter(User.email == teacher_data.email)
#         .first()
#     )

#     if existing_user:
#         raise ValueError("An account with this email already exists.")

#     existing_teacher = (
#         db.query(Teacher)
#         .filter(
#             or_(
#                 Teacher.employee_code == teacher_data.employee_code,
#                 Teacher.email == teacher_data.email,
#             )
#         )
#         .first()
#     )

#     if existing_teacher:
#         if existing_teacher.employee_code == teacher_data.employee_code:
#             raise ValueError("This employee code is already registered.")

#         raise ValueError("A teacher with this email already exists.")

#     if teacher_data.mobile:
#         existing_mobile = (
#             db.query(Teacher)
#             .filter(Teacher.mobile == teacher_data.mobile)
#             .first()
#         )

#         if existing_mobile:
#             raise ValueError(
#                 "A teacher with this mobile number already exists."
#             )

#     try:
#         user = User(
#             email=teacher_data.email,
#             password_hash=hash_password(teacher_data.password),
#             role="teacher",
#             is_active=True,
#         )

#         db.add(user)
#         db.flush()

#         teacher = Teacher(
#             employee_code=teacher_data.employee_code,
#             user_id=user.id,
#             full_name=teacher_data.full_name,
#             email=teacher_data.email,
#             mobile=teacher_data.mobile,
#             status="active",
#         )

#         db.add(teacher)
#         db.commit()
#         db.refresh(teacher)

#         return teacher

#     except IntegrityError as exc:
#         db.rollback()
#         raise ValueError(
#             "A teacher with the provided email, employee code, "
#             "or mobile number already exists."
#         ) from exc

#     except Exception:
#         db.rollback()
#         raise

def create_teacher(db: Session, teacher_data: TeacherCreate) -> Teacher:
    """Create a teacher account and profile, then email login details."""

    existing_user = (
        db.query(User)
        .filter(User.email == teacher_data.email)
        .first()
    )

    if existing_user:
        raise ValueError("An account with this email already exists.")

    existing_teacher = (
        db.query(Teacher)
        .filter(
            or_(
                Teacher.employee_code == teacher_data.employee_code,
                Teacher.email == teacher_data.email,
            )
        )
        .first()
    )

    if existing_teacher:
        if existing_teacher.employee_code == teacher_data.employee_code:
            raise ValueError("This employee code is already registered.")

        raise ValueError("A teacher with this email already exists.")

    if teacher_data.mobile:
        existing_mobile = (
            db.query(Teacher)
            .filter(Teacher.mobile == teacher_data.mobile)
            .first()
        )

        if existing_mobile:
            raise ValueError(
                "A teacher with this mobile number already exists."
            )

    try:
        user = User(
            email=teacher_data.email,
            password_hash=hash_password(teacher_data.password),
            role="teacher",
            is_active=True,
        )

        db.add(user)
        db.flush()

        teacher = Teacher(
            employee_code=teacher_data.employee_code,
            user_id=user.id,
            full_name=teacher_data.full_name,
            email=teacher_data.email,
            mobile=teacher_data.mobile,
            status="active",
        )

        db.add(teacher)
        db.commit()
        db.refresh(teacher)

    except IntegrityError as exc:
        db.rollback()
        raise ValueError(
            "A teacher with the provided email, employee code, "
            "or mobile number already exists."
        ) from exc

    except Exception:
        db.rollback()
        raise

    try:
        send_account_credentials(
            recipient_email=teacher_data.email,
            full_name=teacher_data.full_name,
            role="teacher",
            initial_password=teacher_data.password,
        )
    except Exception:
        import logging

        logging.getLogger(__name__).exception(
            "Teacher account created, but welcome email delivery failed."
        )

    return teacher

def list_teachers(
    db: Session,
    skip: int = 0,
    limit: int = 20,
) -> dict:
    """Return a paginated list of teachers."""

    query = db.query(Teacher).order_by(Teacher.id.desc())

    total = query.count()

    teachers = (
        query.offset(skip)
        .limit(limit)
        .all()
    )

    return {
        "total": total,
        "teachers": teachers,
    }


def get_teacher(db: Session, teacher_id: int) -> Teacher:
    """Retrieve one teacher by ID."""

    teacher = db.get(Teacher, teacher_id)

    if teacher is None:
        raise ValueError("Teacher not found.")

    return teacher


def get_teacher_by_user_id(db: Session, user_id: int) -> Teacher:
    """Retrieve teacher profile by associated user ID."""

    teacher = (
        db.query(Teacher)
        .filter(Teacher.user_id == user_id)
        .first()
    )

    if teacher is None:
        raise ValueError("Teacher not found.")

    return teacher


def update_teacher(
    db: Session,
    teacher_id: int,
    teacher_data: TeacherUpdate,
) -> Teacher:
    """Update teacher details and synchronize account status."""

    teacher = db.get(Teacher, teacher_id)

    if teacher is None:
        raise ValueError("Teacher not found.")

    user = db.get(User, teacher.user_id)

    if user is None:
        raise ValueError("The teacher's user account was not found.")

    updates = teacher_data.model_dump(exclude_unset=True)

    new_email = updates.get("email")

    if new_email is not None and new_email != teacher.email:
        existing_user = (
            db.query(User)
            .filter(
                User.email == new_email,
                User.id != user.id,
            )
            .first()
        )

        if existing_user:
            raise ValueError("An account with this email already exists.")

        existing_teacher = (
            db.query(Teacher)
            .filter(
                Teacher.email == new_email,
                Teacher.id != teacher.id,
            )
            .first()
        )

        if existing_teacher:
            raise ValueError(
                "A teacher with this email already exists."
            )

        user.email = new_email
        teacher.email = new_email

    if updates.get("mobile") is not None:
        existing_mobile = (
            db.query(Teacher)
            .filter(
                Teacher.mobile == updates["mobile"],
                Teacher.id != teacher.id,
            )
            .first()
        )

        if existing_mobile:
            raise ValueError(
                "A teacher with this mobile number already exists."
            )

    new_status = updates.get("status")

    if new_status is not None:
        if new_status not in {"active", "inactive"}:
            raise ValueError(
                "Status must be either 'active' or 'inactive'."
            )

        user.is_active = new_status == "active"

    for field in ("full_name", "mobile"):
        if field in updates:
            setattr(teacher, field, updates[field])

    if new_status is not None:
        teacher.status = new_status

    try:
        db.commit()
        db.refresh(teacher)
        return teacher

    except IntegrityError as exc:
        db.rollback()
        raise ValueError(
            "The update conflicts with an existing teacher record."
        ) from exc

    except Exception:
        db.rollback()
        raise