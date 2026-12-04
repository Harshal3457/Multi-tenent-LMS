from app.models.user import User
from app.models.student import Student
from app.models.teacher import Teacher
from app.models.course import Course
from app.models.course_teacher import CourseTeacher
from app.models.enrollment import Enrollment
from app.models.assessment import Assessment
from app.models.mark import Mark
from app.models.chat_conversation import ChatConversation

__all__ = [
    "User",
    "Student",
    "Teacher",
    "Course",
    "CourseTeacher",
    "Enrollment",
    "Assessment",
    "Mark",
    "ChatConversation",
]