import { useEffect, useState } from "react";
import {
  GraduationCap, LayoutDashboard, Users, UserRound, BookOpen, ClipboardList,
  ChartNoAxesCombined, Settings, LogOut, Bell, Search, Menu, X, ArrowRight,
  ArrowUpRight, CalendarDays, ShieldCheck, CircleHelp, ChevronDown, Clock3,
  RefreshCw, Plus, Pencil, UserPlus, Mail, Phone, CheckCircle2, AlertCircle,
} from "lucide-react";

import { getStudents, createStudent, updateStudent } from "../../services/studentService";
import { getTeachers, createTeacher, updateTeacher, getTeacherProfile } from "../../services/teacherService";
import { getCourses, createCourse, updateCourse } from "../../services/courseService";
import { getAssessments, createAssessment, updateAssessment } from "../../services/assessmentService";
import { getMarks, createMark, updateMark } from "../../services/markService";

import { parseApiError } from "../../services/apiUtils";

const ENROLLMENT_API_URL = "http://127.0.0.1:8000/api/v1/enrollments/";

async function enrollmentRequest(url, options = {}) {
  const token = sessionStorage.getItem("access_token");
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw parseApiError(data, response.status, `Request failed with status ${response.status}`);
  }
  return data;
}

function EnrollmentForm({ students, courses, onClose, onSaved }) {
  const [studentId, setStudentId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [enrollmentDate, setEnrollmentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function validate() {
    const errs = {};
    if (!studentId) errs.student_id = "Please select an active student.";
    if (!courseId) errs.course_id = "Please select an active course.";
    if (!enrollmentDate) errs.enrollment_date = "Enrollment date is required.";
    return errs;
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    const errs = validate();
    setFieldErrors(errs);

    if (Object.keys(errs).length > 0) {
      setError("Please fix the highlighted fields before submitting.");
      return;
    }

    setSaving(true);
    try {
      await enrollmentRequest(ENROLLMENT_API_URL, {
        method: "POST",
        body: JSON.stringify({
          student_id: Number(studentId),
          course_id: Number(courseId),
          enrollment_date: enrollmentDate,
        }),
      });
      await onSaved();
      onClose();
    } catch (err) {
      setError(err.message || "Unable to create enrollment.");
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
    } finally {
      setSaving(false);
    }
  }

  function inputClass(hasError) {
    return `mt-1.5 w-full rounded-xl border px-3.5 py-3 text-sm outline-none transition focus:ring-4 disabled:bg-slate-50 disabled:text-slate-400 ${
      hasError
        ? "border-red-400 bg-red-50/20 text-slate-900 focus:border-red-500 focus:ring-red-500/15"
        : "border-slate-200 bg-white text-slate-900 focus:border-indigo-500 focus:ring-indigo-500/10"
    }`;
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
      <form onSubmit={submit} noValidate className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Enroll student</h3>
            <p className="mt-1 text-sm text-slate-500">Assign an active student to an active course.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close form" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex flex-col">
            <label htmlFor="enroll-student" className="text-sm font-medium text-slate-700">
              Student <span className="text-red-500">*</span>
            </label>
            <select
              id="enroll-student"
              value={studentId}
              onChange={(event) => {
                setStudentId(event.target.value);
                if (fieldErrors.student_id) setFieldErrors((prev) => ({ ...prev, student_id: "" }));
              }}
              className={inputClass(Boolean(fieldErrors.student_id))}
            >
              <option value="">Select student</option>
              {students.filter((student) => student.status === "active").map((student) => (
                <option key={student.id} value={student.id}>
                  {student.student_code} — {student.full_name}
                </option>
              ))}
            </select>
            {fieldErrors.student_id && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.student_id}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col">
            <label htmlFor="enroll-course" className="text-sm font-medium text-slate-700">
              Course <span className="text-red-500">*</span>
            </label>
            <select
              id="enroll-course"
              value={courseId}
              onChange={(event) => {
                setCourseId(event.target.value);
                if (fieldErrors.course_id) setFieldErrors((prev) => ({ ...prev, course_id: "" }));
              }}
              className={inputClass(Boolean(fieldErrors.course_id))}
            >
              <option value="">Select course</option>
              {courses.filter((course) => course.status === "active").map((course) => (
                <option key={course.id} value={course.id}>
                  {course.course_code} — {course.course_name}
                </option>
              ))}
            </select>
            {fieldErrors.course_id && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.course_id}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col">
            <label htmlFor="enroll-date" className="text-sm font-medium text-slate-700">
              Enrollment date <span className="text-red-500">*</span>
            </label>
            <input
              id="enroll-date"
              type="date"
              value={enrollmentDate}
              onChange={(event) => {
                setEnrollmentDate(event.target.value);
                if (fieldErrors.enrollment_date) setFieldErrors((prev) => ({ ...prev, enrollment_date: "" }));
              }}
              className={inputClass(Boolean(fieldErrors.enrollment_date))}
            />
            {fieldErrors.enrollment_date && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.enrollment_date}</span>
              </p>
            )}
          </div>

          {students.length === 0 && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">No student records were loaded. Add students first.</p>}
          {courses.length === 0 && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">No course records were loaded. Add courses first.</p>}
        </div>

        {error && (
          <div
            role="alert"
            className="mx-6 mb-2 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/90 p-3.5 text-sm text-red-700"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-red-800">Enrollment Notice</p>
              <p className="mt-0.5 text-xs leading-relaxed text-red-700">{error}</p>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-slate-100 p-6">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
          <button type="submit" disabled={saving || students.filter((student) => student.status === "active").length === 0 || courses.filter((course) => course.status === "active").length === 0} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {saving ? "Enrolling..." : "Create enrollment"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [changingId, setChangingId] = useState(null);

  async function loadEnrollments() {
    setLoading(true);
    setError("");
    try {
      const [enrollmentData, studentData, courseData] = await Promise.all([
        enrollmentRequest(`${ENROLLMENT_API_URL}?skip=0&limit=100`),
        getStudents({ skip: 0, limit: 100 }),
        getCourses({ skip: 0, limit: 100 }),
      ]);
      setEnrollments(enrollmentData.enrollments || []);
      setTotal(enrollmentData.total ?? (enrollmentData.enrollments || []).length);
      setStudents(studentData.students || []);
      setCourses(courseData.courses || []);
    } catch (err) {
      setError(err.message || "Unable to load enrollment records.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEnrollments();
  }, []);

  const studentById = new Map(students.map((student) => [student.id, student]));
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const filteredEnrollments = enrollments.filter((enrollment) => {
    const student = studentById.get(enrollment.student_id);
    const course = courseById.get(enrollment.course_id);
    const term = search.trim().toLowerCase();
    return !term ||
      String(enrollment.id).includes(term) ||
      String(enrollment.student_id).includes(term) ||
      String(enrollment.course_id).includes(term) ||
      student?.full_name?.toLowerCase().includes(term) ||
      student?.student_code?.toLowerCase().includes(term) ||
      course?.course_name?.toLowerCase().includes(term) ||
      course?.course_code?.toLowerCase().includes(term);
  });

  async function saveAndRefresh() {
    await loadEnrollments();
    setNotice("Enrollment created successfully.");
    window.setTimeout(() => setNotice(""), 3500);
  }

  async function toggleStatus(enrollment) {
    const newStatus = enrollment.status === "active" ? "inactive" : "active";
    const action = newStatus === "active" ? "reactivate" : "deactivate";
    if (!window.confirm(`Are you sure you want to ${action} enrollment #${enrollment.id}?`)) return;

    setChangingId(enrollment.id);
    setError("");
    setNotice("");
    try {
      await enrollmentRequest(`${ENROLLMENT_API_URL}${enrollment.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      await loadEnrollments();
      setNotice(`Enrollment #${enrollment.id} ${newStatus === "active" ? "activated" : "deactivated"} successfully.`);
      window.setTimeout(() => setNotice(""), 3500);
    } catch (err) {
      setError(err.message || "Unable to update enrollment status.");
    } finally {
      setChangingId(null);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-slate-500">Connect students with courses</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Enrollment Management</h1>
        </div>
        <button onClick={() => setFormOpen(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700">
          <Plus size={18} /> Enroll student
        </button>
      </div>

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total enrollments</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{loading ? "…" : total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Active enrollments</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">{loading ? "…" : enrollments.filter((item) => item.status === "active").length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Inactive enrollments</p>
          <p className="mt-2 text-3xl font-bold text-slate-500">{loading ? "…" : enrollments.filter((item) => item.status === "inactive").length}</p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="font-bold text-slate-900">Enrollment register</h2>
            <p className="mt-1 text-xs text-slate-500">Enrollment records retrieved from the backend.</p>
          </div>
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1 sm:w-64">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search enrollments..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500" />
            </div>
            <button onClick={loadEnrollments} disabled={loading || changingId !== null} title="Refresh enrollments" aria-label="Refresh enrollments" className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50">
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {notice && <p role="status" className="m-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
        {error && (
          <div role="alert" className="m-5 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-semibold text-red-800">Enrollment operation failed</p>
            <p className="mt-1 text-sm text-red-700">{error}</p>
            <button onClick={loadEnrollments} className="mt-3 text-sm font-semibold text-red-800 underline">Try again</button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-16 text-sm text-slate-500"><RefreshCw size={18} className="animate-spin" /> Loading enrollments...</div>
        ) : !error && filteredEnrollments.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <UserPlus size={28} className="mx-auto text-slate-400" />
            <h3 className="mt-4 font-semibold text-slate-900">{search ? "No matching enrollments" : "No enrollments yet"}</h3>
            <p className="mt-2 text-sm text-slate-500">{search ? "Try another search term." : "Enroll a student in a course to get started."}</p>
          </div>
        ) : !error ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Enrollment ID</th>
                  <th className="px-5 py-4">Student</th>
                  <th className="px-5 py-4">Course</th>
                  <th className="px-5 py-4">Enrollment date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEnrollments.map((enrollment) => {
                  const student = studentById.get(enrollment.student_id);
                  const course = courseById.get(enrollment.course_id);
                  const active = enrollment.status === "active";
                  return (
                    <tr key={enrollment.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-4 text-sm font-semibold text-slate-800">#{enrollment.id}</td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-800">{student?.full_name || `Student #${enrollment.student_id}`}</p>
                        <p className="mt-1 text-xs text-slate-500">{student?.student_code || `ID ${enrollment.student_id}`}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-800">{course?.course_name || `Course #${enrollment.course_id}`}</p>
                        <p className="mt-1 text-xs text-slate-500">{course?.course_code || `ID ${enrollment.course_id}`}</p>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-500">{enrollment.enrollment_date || "—"}</td>
                      <td className="px-5 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{enrollment.status}</span></td>
                      <td className="px-5 py-4 text-right">
                        <button onClick={() => toggleStatus(enrollment)} disabled={changingId !== null} className={`min-w-[100px] rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${active ? "bg-red-50 text-red-600 hover:bg-red-100" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}>
                          {changingId === enrollment.id ? "Updating..." : active ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}

        {!loading && !error && enrollments.length > 0 && <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">Showing {filteredEnrollments.length} of {total} enrollments returned by the current request.</div>}
      </section>

      {formOpen && <EnrollmentForm students={students} courses={courses} onClose={() => setFormOpen(false)} onSaved={saveAndRefresh} />}
    </div>
  );
}
