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

const emptyCourse = {
  course_code: "",
  course_name: "",
  description: "",
  credits: 3,
  status: "active",
};

function validateCourseField(name, value, isEdit = false) {
  const val = typeof value === "string" ? value : (value ?? "");

  switch (name) {
    case "course_code": {
      if (isEdit) return "";
      const trimmed = val.trim();
      if (!trimmed) return "Course code is required.";
      if (trimmed.length < 1) return "Course code cannot be empty.";
      if (trimmed.length > 30) return "Course code cannot exceed 30 characters.";
      if (!/^[a-zA-Z0-9\-_]+$/.test(trimmed)) {
        return "Course code can only contain letters, numbers, hyphens, and underscores.";
      }
      return "";
    }
    case "course_name": {
      const trimmed = val.trim();
      if (!trimmed) return "Course name is required.";
      if (trimmed.length < 2) return "Course name must be at least 2 characters.";
      if (trimmed.length > 150) return "Course name cannot exceed 150 characters.";
      return "";
    }
    case "credits": {
      if (val === "" || val === null || val === undefined) return "Credits are required.";
      const num = Number(val);
      if (isNaN(num) || !Number.isInteger(num)) return "Credits must be a whole number.";
      if (num < 1) return "Credits must be at least 1.";
      if (num > 30) return "Credits cannot exceed 30.";
      return "";
    }
    case "description": {
      if (val && val.length > 1000) return "Description cannot exceed 1000 characters.";
      return "";
    }
    default:
      return "";
  }
}

function validateCourseForm(form, isEdit = false) {
  const errors = {};
  const fieldsToCheck = [
    ...(!isEdit ? ["course_code"] : []),
    "course_name",
    "credits",
    "description",
  ];

  for (const field of fieldsToCheck) {
    const errorMsg = validateCourseField(field, form[field], isEdit);
    if (errorMsg) {
      errors[field] = errorMsg;
    }
  }

  return errors;
}

function CourseForm({ initialCourse, onClose, onSaved }) {
  const isEdit = Boolean(initialCourse);
  const [form, setForm] = useState(() => ({
    ...emptyCourse,
    ...(initialCourse || {}),
    description: initialCourse?.description || "",
  }));
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function change(event) {
    const { name, value } = event.target;
    const nextForm = { ...form, [name]: value };
    setForm(nextForm);

    if (fieldErrors[name] || touched[name]) {
      const err = validateCourseField(name, value, isEdit);
      setFieldErrors((prev) => ({ ...prev, [name]: err }));
    }
  }

  function handleBlur(event) {
    const { name, value } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const err = validateCourseField(name, value, isEdit);
    setFieldErrors((prev) => ({ ...prev, [name]: err }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    const errors = validateCourseForm(form, isEdit);
    setFieldErrors(errors);

    const allTouched = Object.keys(form).reduce((acc, k) => ({ ...acc, [k]: true }), {});
    setTouched(allTouched);

    if (Object.keys(errors).length > 0) {
      const errorCount = Object.keys(errors).length;
      setError(`Please resolve the ${errorCount} highlighted validation ${errorCount === 1 ? "error" : "errors"} before submitting.`);
      return;
    }

    setSaving(true);

    const payload = {
      course_code: form.course_code.trim(),
      course_name: form.course_name.trim(),
      description: form.description.trim() || null,
      credits: Number(form.credits),
      status: form.status,
    };

    try {
      if (initialCourse) {
        await updateCourse(initialCourse.id, {
          course_name: payload.course_name,
          description: payload.description,
          credits: payload.credits,
          status: payload.status,
        });
      } else {
        await createCourse(payload);
      }

      await onSaved(Boolean(initialCourse));
      onClose();
    } catch (err) {
      setError(err.message || "Unable to save course.");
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
      <form
        onSubmit={submit}
        noValidate
        className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {initialCourse ? "Edit course" : "Create course"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Maintain course details and credit information.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="grid gap-4 p-6 sm:grid-cols-2">
          <div className="flex flex-col">
            <label htmlFor="course_code" className="text-sm font-medium text-slate-700">
              Course code <span className="text-red-500">*</span>
            </label>
            <input
              id="course_code"
              name="course_code"
              maxLength={30}
              value={form.course_code}
              onChange={change}
              onBlur={handleBlur}
              disabled={isEdit}
              placeholder="e.g. CS101"
              className={inputClass(Boolean(fieldErrors.course_code))}
            />
            {fieldErrors.course_code ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.course_code}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">Unique identifier for the course</p>
            )}
          </div>

          <div className="flex flex-col">
            <label htmlFor="course_name" className="text-sm font-medium text-slate-700">
              Course name <span className="text-red-500">*</span>
            </label>
            <input
              id="course_name"
              name="course_name"
              maxLength={150}
              value={form.course_name}
              onChange={change}
              onBlur={handleBlur}
              placeholder="Enter course name"
              className={inputClass(Boolean(fieldErrors.course_name))}
            />
            {fieldErrors.course_name ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.course_name}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">Between 2 and 150 characters</p>
            )}
          </div>

          <div className="flex flex-col">
            <label htmlFor="credits" className="text-sm font-medium text-slate-700">
              Credits <span className="text-red-500">*</span>
            </label>
            <input
              id="credits"
              name="credits"
              type="number"
              min="1"
              max="30"
              step="1"
              value={form.credits}
              onChange={change}
              onBlur={handleBlur}
              className={inputClass(Boolean(fieldErrors.credits))}
            />
            {fieldErrors.credits ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.credits}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">Course credit value (1 to 30)</p>
            )}
          </div>

          <div className="flex flex-col">
            <label htmlFor="course-status" className="text-sm font-medium text-slate-700">
              Status
            </label>
            <select
              id="course-status"
              name="status"
              value={form.status}
              onChange={change}
              className={inputClass(false)}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <p className="mt-1 text-xs text-slate-400">Controls student enrollment availability</p>
          </div>

          <div className="flex flex-col sm:col-span-2">
            <div className="flex items-center justify-between">
              <label htmlFor="course-description" className="text-sm font-medium text-slate-700">
                Description
              </label>
              <span className="text-xs text-slate-400">{(form.description || "").length}/1000</span>
            </div>
            <textarea
              id="course-description"
              name="description"
              rows={3}
              maxLength={1000}
              value={form.description}
              onChange={change}
              onBlur={handleBlur}
              placeholder="Optional course syllabus or overview"
              className={inputClass(Boolean(fieldErrors.description))}
            />
            {fieldErrors.description ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.description}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">Optional description of course content</p>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mx-6 mb-2 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/90 p-3.5 text-sm text-red-700"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-red-800">
                {Object.keys(fieldErrors).some((k) => fieldErrors[k])
                  ? "Validation notice"
                  : "Request failed"}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-red-700">{error}</p>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-slate-100 p-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? "Saving..." : initialCourse ? "Save changes" : "Create course"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function CoursesPage({ onCountChange }) {
  const [courses, setCourses] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [notice, setNotice] = useState("");

  async function loadCourses() {
    setLoading(true);
    setError("");

    try {
      const data = await getCourses({ skip: 0, limit: 100 });
      const records = data.courses || [];
      setCourses(records);
      setTotal(data.total ?? records.length);
      onCountChange(data.total ?? records.length);
    } catch (err) {
      setError(err.message || "Unable to load courses.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCourses();
  }, []);

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3500);
  }

  async function refreshAfterSave(wasEditing) {
    await loadCourses();
    showNotice(wasEditing ? "Course updated successfully." : "Course created successfully.");
  }

  const filteredCourses = courses.filter((course) => {
    const term = search.trim().toLowerCase();
    return (
      !term ||
      course.course_code?.toLowerCase().includes(term) ||
      course.course_name?.toLowerCase().includes(term) ||
      course.description?.toLowerCase().includes(term)
    );
  });

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-slate-500">Manage course records and credit information</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Courses</h1>
        </div>
        <button
          onClick={() => {
            setEditingCourse(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus size={18} /> Add course
        </button>
      </div>

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total courses</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{loading ? "…" : total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Active courses (loaded)</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {loading ? "…" : courses.filter((course) => course.status === "active").length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Inactive courses (loaded)</p>
          <p className="mt-2 text-3xl font-bold text-slate-500">
            {loading ? "…" : courses.filter((course) => course.status === "inactive").length}
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="font-bold text-slate-900">Course directory</h2>
            <p className="mt-1 text-xs text-slate-500">Course records retrieved from PostgreSQL.</p>
          </div>
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1 sm:w-64">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search courses..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <button
              onClick={loadCourses}
              disabled={loading}
              title="Refresh courses"
              aria-label="Refresh courses"
              className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {notice && <p role="status" className="m-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}

        {error && (
          <div role="alert" className="m-5 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-semibold text-red-800">Course operation failed</p>
            <p className="mt-1 text-sm text-red-700">{error}</p>
            <button onClick={loadCourses} className="mt-3 text-sm font-semibold text-red-800 underline">
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-16 text-sm text-slate-500">
            <RefreshCw size={18} className="animate-spin" /> Loading courses...
          </div>
        ) : !error && filteredCourses.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <div className="rounded-2xl bg-slate-100 p-4 text-slate-500"><BookOpen size={28} /></div>
            <h3 className="mt-4 font-semibold text-slate-900">{search ? "No matching courses" : "No courses found"}</h3>
            <p className="mt-2 text-sm text-slate-500">
              {search ? "Try another search term." : "Create your first course to get started."}
            </p>
          </div>
        ) : !error ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Course</th>
                  <th className="px-5 py-4">Code</th>
                  <th className="px-5 py-4">Credits</th>
                  <th className="px-5 py-4">Description</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCourses.map((course) => (
                  <tr key={course.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-800">{course.course_name}</p>
                      <p className="mt-1 text-xs text-slate-500">Course ID #{course.id}</p>
                    </td>
                    <td className="px-5 py-4 text-sm font-medium text-slate-700">{course.course_code}</td>
                    <td className="px-5 py-4 text-sm text-slate-600">{course.credits}</td>
                    <td className="max-w-xs px-5 py-4 text-sm text-slate-500">{course.description || "—"}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                        course.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                      }`}>
                        {course.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => {
                          setEditingCourse(course);
                          setFormOpen(true);
                        }}
                        title="Edit course"
                        aria-label={`Edit ${course.course_name}`}
                        className="rounded-lg p-2 text-indigo-600 transition hover:bg-indigo-50"
                      >
                        <Pencil size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {!loading && !error && courses.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
            Showing {filteredCourses.length} matching courses from {total} total courses (up to 100 loaded).
          </div>
        )}
      </section>

      {formOpen && (
        <CourseForm
          initialCourse={editingCourse}
          onClose={() => setFormOpen(false)}
          onSaved={refreshAfterSave}
        />
      )}
    </div>
  );
}
