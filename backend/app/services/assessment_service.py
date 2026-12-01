from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.models.assessment import Assessment
from app.models.course import Course
from app.models.course_teacher import CourseTeacher
from app.models.enrollment import Enrollment
from app.models.student import Student
from app.models.teacher import Teacher
from app.models.user import User
from app.schemas.assessment import AssessmentCreate, AssessmentUpdate


def get_user_authorized_course_ids(
    db: Session,
    current_user: User,
) -> list[int] | None:
    """Return course IDs authorized for the user, or None if unrestricted (admin)."""
    role = getattr(current_user.role, "value", current_user.role)
    role_str = str(role).lower()

    if role_str == "admin":
        return None

    if role_str == "teacher":
        teacher = db.scalar(
            select(Teacher).where(Teacher.user_id == current_user.id)
        )
        if not teacher or teacher.status != "active":
            return []

        return list(
            db.scalars(
                select(CourseTeacher.course_id).where(
                    CourseTeacher.teacher_id == teacher.id
                )
            ).all()
        )

    if role_str == "student":
        student = db.scalar(
            select(Student).where(Student.user_id == current_user.id)
        )
        if not student or student.status != "active":
            return []

        return list(
            db.scalars(
                select(Enrollment.course_id).where(
                    Enrollment.student_id == student.id,
                    Enrollment.status == "active",
                )
            ).all()
        )

    return []


def create_assessment(
    db: Session,
    assessment_data: AssessmentCreate,
    created_by: int,
    current_user: User | None = None,
) -> Assessment:
    """Create an assessment after validating the course and user authorization."""
    course = db.get(Course, assessment_data.course_id)

    if course is None:
        raise ValueError("Course not found.")

    if course.status != "active":
        raise ValueError("Cannot create an assessment for an inactive course.")

    if current_user is not None:
        role = getattr(current_user.role, "value", current_user.role)
        role_str = str(role).lower()

        if role_str == "teacher":
            teacher = db.scalar(
                select(Teacher).where(Teacher.user_id == current_user.id)
            )
            if not teacher or teacher.status != "active":
                raise PermissionError("Teacher profile is not active.")

            is_assigned = db.scalar(
                select(CourseTeacher).where(
                    CourseTeacher.teacher_id == teacher.id,
                    CourseTeacher.course_id == assessment_data.course_id,
                )
            )
            if not is_assigned:
                raise PermissionError(
                    "You can only create assessments for courses assigned to you."
                )
        elif role_str == "student":
            raise PermissionError("Students cannot create assessments.")

    assessment = Assessment(
        course_id=assessment_data.course_id,
        assessment_name=assessment_data.assessment_name.strip(),
        assessment_type=assessment_data.assessment_type.strip(),
        max_marks=assessment_data.max_marks,
        assessment_date=assessment_data.assessment_date,
        created_by=created_by,
    )

    db.add(assessment)

    try:
        db.commit()
        db.refresh(assessment)
        return assessment
    except IntegrityError as exc:
        db.rollback()
        raise ValueError(
            "Unable to create assessment due to a database constraint."
        ) from exc


def list_assessments(
    db: Session,
    current_user: User,
    course_id: int | None = None,
    skip: int = 0,
    limit: int = 100,
) -> dict:
    """Return paginated assessments filtered by user role, assignments/enrollments, and optional course."""
    role = getattr(current_user.role, "value", current_user.role)
    role_str = str(role).lower()

    authorized_courses = get_user_authorized_course_ids(db, current_user)

    if course_id is not None:
        course = db.get(Course, course_id)
        if course is None:
            raise ValueError("Course not found.")

        if authorized_courses is not None and course_id not in authorized_courses:
            if role_str == "teacher":
                raise PermissionError(
                    "You are not authorized to view assessments for this course."
                )
            elif role_str == "student":
                raise PermissionError(
                    "You are not enrolled in this course."
                )
            else:
                raise PermissionError(
                    "You do not have permission to access assessments for this course."
                )

        query = select(Assessment).where(Assessment.course_id == course_id)
    else:
        if authorized_courses is None:
            query = select(Assessment)
        elif not authorized_courses:
            return {"total": 0, "assessments": []}
        else:
            query = select(Assessment).where(
                Assessment.course_id.in_(authorized_courses)
            )

    count_stmt = select(func.count()).select_from(query.subquery())
    total = db.scalar(count_stmt) or 0

    assessments = list(
        db.scalars(
            query.options(joinedload(Assessment.course))
            .order_by(Assessment.assessment_date.desc(), Assessment.id.desc())
            .offset(skip)
            .limit(limit)
        ).unique().all()
    )

    return {
        "total": total,
        "assessments": assessments,
    }


def get_assessment(
    db: Session,
    assessment_id: int,
    current_user: User,
) -> Assessment:
    """Retrieve an assessment by ID with strict role-based course authorization."""
    assessment = db.scalar(
        select(Assessment)
        .options(joinedload(Assessment.course))
        .where(Assessment.id == assessment_id)
    )

    if assessment is None:
        raise ValueError("Assessment not found.")

    role = getattr(current_user.role, "value", current_user.role)
    role_str = str(role).lower()

    authorized_courses = get_user_authorized_course_ids(db, current_user)
    if authorized_courses is not None and assessment.course_id not in authorized_courses:
        if role_str == "teacher":
            raise PermissionError(
                "You are not authorized to view this assessment."
            )
        elif role_str == "student":
            raise PermissionError(
                "You are not enrolled in the course for this assessment."
            )
        else:
            raise PermissionError(
                "You do not have permission to access this assessment."
            )

    return assessment


def update_assessment(
    db: Session,
    assessment_id: int,
    assessment_data: AssessmentUpdate,
    current_user: User,
) -> Assessment:
    """Update an assessment while verifying user permissions and course assignment."""
    assessment = get_assessment(db, assessment_id, current_user)

    role = getattr(current_user.role, "value", current_user.role)
    role_str = str(role).lower()

    if role_str not in ("admin", "teacher"):
        raise PermissionError("You do not have permission to edit assessments.")

    updates = assessment_data.model_dump(exclude_unset=True)

    if not updates:
        raise ValueError("No assessment fields were provided for update.")

    if "course_id" in updates and updates["course_id"] is not None:
        new_course = db.get(Course, updates["course_id"])

        if new_course is None:
            raise ValueError("Course not found.")

        if new_course.status != "active":
            raise ValueError("Cannot assign an assessment to an inactive course.")

        if role_str == "teacher":
            teacher = db.scalar(
                select(Teacher).where(Teacher.user_id == current_user.id)
            )
            is_assigned = db.scalar(
                select(CourseTeacher).where(
                    CourseTeacher.teacher_id == teacher.id,
                    CourseTeacher.course_id == updates["course_id"],
                )
            )
            if not is_assigned:
                raise PermissionError(
                    "You can only assign assessments to courses assigned to you."
                )

    for field in ("assessment_name", "assessment_type"):
        if field in updates and updates[field] is not None:
            updates[field] = updates[field].strip()

    for field, value in updates.items():
        setattr(assessment, field, value)

    try:
        db.commit()
        db.refresh(assessment)
        return assessment
    except IntegrityError as exc:
        db.rollback()
        raise ValueError(
            "Unable to update assessment due to a database constraint."
        ) from exc