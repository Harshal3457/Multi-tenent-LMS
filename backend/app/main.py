from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.v1.auth import router as auth_router
from app.api.v1.students import router as students_router
from app.api.v1.teachers import router as teachers_router
from app.api.v1.courses import router as courses_router
from app.api.v1.assessments import router as assessments_router

from app.api.v1.marks import router as marks_router
from app.api.v1.enrollments import router as enrollments_router
from app.api.v1 import teacher_courses
from app.api.v1 import course_assignments

app = FastAPI(
    title=settings.APP_NAME,
    debug=settings.DEBUG,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "message": "Student Management System API is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


# Register API routes
app.include_router(
    auth_router,
    prefix="/api/v1",
)

app.include_router(
    students_router,
    prefix="/api/v1",
)

app.include_router(
    teachers_router,
    prefix="/api/v1",
)

app.include_router(
    courses_router, 
    prefix="/api/v1",
)

app.include_router(
    assessments_router,
    prefix="/api/v1"
)


app.include_router(
    marks_router, 
    prefix="/api/v1"
)

app.include_router(
    enrollments_router,
    prefix="/api/v1",
)


app.include_router(
    teacher_courses.router, 
    prefix="/api/v1")

app.include_router(
    course_assignments.router,
    prefix="/api/v1",
)

from app.api.v1 import reports
from app.api.v1 import chat

app.include_router(
    reports.router,
    prefix='/api/v1'
)

app.include_router(
    chat.router,
    prefix="/api/v1",
)

@app.on_event("startup")
def debug_student_routes():
    for route in app.routes:
        if getattr(route, "path", None) == "/api/v1/students/me":
            print("\n--- STUDENT ME ROUTE DEBUG ---")
            print("Path:", route.path)
            print("Endpoint:", route.endpoint.__name__)
            print("Dependencies:")

            for dependency in route.dependant.dependencies:
                print(" -", dependency.call)

            print("--- END DEBUG ---\n")