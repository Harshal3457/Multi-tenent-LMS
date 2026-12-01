import { useEffect, useState } from "react";
import {
  Users,
  RefreshCw,
  BookOpen,
  AlertCircle,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000/api/v1";

export default function AssignedStudents() {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [students, setStudents] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [error, setError] = useState("");

  async function apiRequest(endpoint) {
    const token = sessionStorage.getItem("access_token");

    if (!token) {
      throw new Error("Session expired. Please sign in again.");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.detail || `Request failed (${response.status}).`
      );
    }

    return data;
  }

  async function loadCourses() {
    setLoadingCourses(true);
    setError("");

    try {
      const data = await apiRequest("/teacher/courses/");
      const assignedCourses = Array.isArray(data) ? data : [];

      setCourses(assignedCourses);

      if (assignedCourses.length > 0) {
        setSelectedCourse((previous) =>
          assignedCourses.some(
            (course) => String(course.course_id) === previous
          )
            ? previous
            : String(assignedCourses[0].course_id)
        );
      } else {
        setSelectedCourse("");
        setStudents([]);
      }
    } catch (err) {
      setError(err.message || "Unable to load assigned courses.");
    } finally {
      setLoadingCourses(false);
    }
  }

  async function loadStudents(courseId) {
    if (!courseId) {
      setStudents([]);
      return;
    }

    setLoadingStudents(true);
    setError("");

    try {
      const data = await apiRequest(
        `/teacher/courses/${courseId}/students`
      );

      setStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      setStudents([]);
      setError(err.message || "Unable to load enrolled students.");
    } finally {
      setLoadingStudents(false);
    }
  }

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      loadStudents(selectedCourse);
    }
  }, [selectedCourse]);

  const course = courses.find(
    (item) => String(item.course_id) === selectedCourse
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Assigned Students
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            View students enrolled in your assigned courses.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (selectedCourse) {
              loadStudents(selectedCourse);
            } else {
              loadCourses();
            }
          }}
          disabled={loadingCourses || loadingStudents}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={
              loadingCourses || loadingStudents ? "animate-spin" : ""
            }
          />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-5">
        <label
          htmlFor="assigned-course"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          Select Assigned Course
        </label>

        <select
          id="assigned-course"
          value={selectedCourse}
          onChange={(event) => setSelectedCourse(event.target.value)}
          disabled={loadingCourses || courses.length === 0}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
        >
          <option value="">
            {loadingCourses
              ? "Loading courses..."
              : courses.length === 0
                ? "No assigned courses"
                : "Select a course"}
          </option>

          {courses.map((item) => (
            <option
              key={item.course_id}
              value={item.course_id}
            >
              {item.course_code} — {item.course_name}
            </option>
          ))}
        </select>

        {course && (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-indigo-50 p-4">
            <BookOpen className="text-indigo-600" size={22} />

            <div>
              <p className="font-semibold text-slate-900">
                {course.course_name}
              </p>
              <p className="text-xs text-slate-500">
                {course.course_code}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h3 className="font-bold text-slate-900">
              Enrolled Students
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {loadingStudents
                ? "Loading student records..."
                : `${students.length} student(s) returned`}
            </p>
          </div>

          <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
            <Users size={22} />
          </div>
        </div>

        {loadingStudents ? (
          <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
            <RefreshCw size={17} className="animate-spin" />
            Loading students...
          </div>
        ) : students.length === 0 && !error ? (
          <div className="p-10 text-center">
            <Users
              size={32}
              className="mx-auto text-slate-300"
            />
            <p className="mt-3 font-semibold text-slate-700">
              No enrolled students
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Students enrolled in this course will appear here.
            </p>
          </div>
        ) : students.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Student Code</th>
                  <th className="px-5 py-4">Student Name</th>
                  <th className="px-5 py-4">Enrollment Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {students.map((student) => (
                  <tr
                    key={student.enrollment_id}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-5 py-4 text-sm font-medium text-indigo-600">
                      {student.student_code || `#${student.student_id}`}
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                      {student.full_name}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium capitalize text-emerald-700">
                        {student.status || "enrolled"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </section>
  );
}