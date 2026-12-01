from io import BytesIO
from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import CurrentAdmin
from app.db.session import get_db
from app.models.assessment import Assessment
from app.models.course import Course
from app.models.enrollment import Enrollment
from app.models.mark import Mark
from app.models.student import Student

router = APIRouter(prefix="/reports", tags=["Reports"])
DbSession = Annotated[Session, Depends(get_db)]


@router.get("/marks")
def download_marks_report(
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """Download recorded student assessment marks as an Excel workbook. Admin only."""

    rows = db.execute(
        select(Mark, Enrollment, Student, Assessment, Course)
        .join(Enrollment, Enrollment.id == Mark.enrollment_id)
        .join(Student, Student.id == Enrollment.student_id)
        .join(Assessment, Assessment.id == Mark.assessment_id)
        .join(Course, Course.id == Assessment.course_id)
        # .order_by(Course.course_code, Assessment.id, Student.full_name)
        .order_by(Mark.id.desc())
    ).all()

    workbook = Workbook()
    sheet = workbook.active
    sheet.title = "Marks Report"
    sheet.append([
        "Record ID", "Student Code", "Student Name", "Course Code",
        "Course Name", "Obtained Marks", "Remarks",
        "Entered At", "Last Updated",
    ])

    for mark, enrollment, student, assessment, course in rows:
        sheet.append([
            mark.id,
            student.student_code,
            student.full_name,
            course.course_code,
            course.course_name,
            # getattr(assessment, "title", None) or getattr(assessment, "name", ""),
            float(mark.obtained_marks),
            mark.remarks or "",
            mark.created_at.isoformat() if mark.created_at else "",
            mark.updated_at.isoformat() if mark.updated_at else "",
        ])

    for column, width in {
        "A": 12,
        "B": 18,
        "C": 28,
        "D": 18,
        "E": 30,
        "F": 18,
        "G": 40,
        "H": 28,
        "I": 28,
        }.items():
        sheet.column_dimensions[column].width = width

    output = BytesIO()
    workbook.save(output)
    output.seek(0)

    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={
            "Content-Disposition": 'attachment; filename="CampusFlow_Marks_Report.xlsx"'
        },
    )