import { useEffect, useState } from "react";
import {
  BookOpenCheck,
  UserCheck,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000/api/v1";

export default function CourseAssignmentForm() {
  const [teachers, setTeachers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [teacherId, setTeacherId] = useState("");
  const [courseId, setCourseId] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function request(endpoint, options = {}) {
    const token = sessionStorage.getItem("access_token");

    if (!token) {
      throw new Error("Session expired. Please log in again.");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        typeof data.detail === "string"
          ? data.detail
          : `Request failed (${response.status}).`
      );
    }

    return data;
  }

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      try {
        setLoading(true);
        setError("");

        const [teacherData, courseData] = await Promise.all([
          request("/teachers/?skip=0&limit=100"),
          request("/courses/?skip=0&limit=100"),
        ]);

        // API returns { total: 3, teachers: [...] }
        const teachersList = Array.isArray(teacherData)
          ? teacherData
          : Array.isArray(teacherData.teachers)
            ? teacherData.teachers
            : [];

        // Support both array and paginated course responses.
        const coursesList = Array.isArray(courseData)
          ? courseData
          : Array.isArray(courseData.courses)
            ? courseData.courses
            : [];

        if (!cancelled) {
          setTeachers(teachersList);
          setCourses(coursesList);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Unable to load teachers and courses."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadOptions();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAssign(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!teacherId || !courseId) {
      setError("Please select both a teacher and a course.");
      return;
    }

    try {
      setSubmitting(true);

      const result = await request("/course-assignments/", {
        method: "POST",
        body: JSON.stringify({
          teacher_id: Number(teacherId),
          course_id: Number(courseId),
        }),
      });

      setSuccess(
        result.message || "Course assigned successfully."
      );

      setTeacherId("");
      setCourseId("");
    } catch (err) {
      setError(err.message || "Failed to assign course.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 p-8 text-sm text-slate-500">
        <RefreshCw
          size={18}
          className="animate-spin text-indigo-600"
        />
        Loading teachers and courses...
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Course Assignments
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Assign courses to teachers and manage teaching responsibilities.
        </p>
      </div>

      <div className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-indigo-50 p-3">
            <BookOpenCheck
              className="text-indigo-600"
              size={24}
            />
          </div>

          <div>
            <h3 className="font-semibold text-slate-900">
              Assign a Course
            </h3>

            <p className="text-sm text-slate-500">
              Choose a teacher and the course they will teach.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
          >
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        {teachers.length === 0 || courses.length === 0 ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            {teachers.length === 0 ? (
              <>
                No teachers were returned by the API.
                Check the teacher endpoint response.
              </>
            ) : (
              <>
                No courses were returned by the API.
                Create a course before assigning it.
              </>
            )}
          </div>
        ) : (
          <form
            onSubmit={handleAssign}
            className="space-y-5"
          >
            <div>
              <label
                htmlFor="teacher"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Select Teacher ({teachers.length} available)
              </label>

              <div className="relative">
                <UserCheck
                  size={18}
                  className="absolute left-3 top-3 text-slate-400"
                />

                <select
                  id="teacher"
                  value={teacherId}
                  onChange={(event) =>
                    setTeacherId(event.target.value)
                  }
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="">
                    Choose a teacher
                  </option>

                  {teachers.map((teacher) => (
                    <option
                      key={teacher.id}
                      value={teacher.id}
                    >
                      {teacher.full_name || teacher.name || "Teacher"}
                      {" — "}
                      {teacher.employee_code || `ID ${teacher.id}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="course"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Select Course ({courses.length} available)
              </label>

              <div className="relative">
                <BookOpenCheck
                  size={18}
                  className="absolute left-3 top-3 text-slate-400"
                />

                <select
                  id="course"
                  value={courseId}
                  onChange={(event) =>
                    setCourseId(event.target.value)
                  }
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="">
                    Choose a course
                  </option>

                  {courses.map((course) => (
                    <option
                      key={course.id}
                      value={course.id}
                    >
                      {course.course_code
                        ? `${course.course_code} — `
                        : ""}
                      {course.course_name || course.name || `Course ${course.id}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && (
                <RefreshCw
                  size={16}
                  className="animate-spin"
                />
              )}

              {submitting
                ? "Assigning..."
                : "Assign Course to Teacher"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}