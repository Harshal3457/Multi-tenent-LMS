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

const emptyAssessment = {
  course_id: "",
  assessment_name: "",
  assessment_type: "Internal",
  max_marks: 100,
  assessment_date: new Date().toISOString().slice(0, 10),
};

function validateAssessmentField(name, value) {
  const val = typeof value === "string" ? value : (value ?? "");

  switch (name) {
    case "course_id": {
      if (!val || Number(val) <= 0) return "Please select a course.";
      return "";
    }
    case "assessment_name": {
      const trimmed = val.trim();
      if (!trimmed) return "Assessment name is required.";
      if (trimmed.length < 2) return "Assessment name must be at least 2 characters.";
      if (trimmed.length > 150) return "Assessment name cannot exceed 150 characters.";
      return "";
    }
    case "assessment_type": {
      const trimmed = val.trim();
      if (!trimmed) return "Assessment type is required.";
      return "";
    }
    case "max_marks": {
      if (val === "" || val === null || val === undefined) return "Maximum marks are required.";
      const num = Number(val);
      if (isNaN(num)) return "Maximum marks must be a valid number.";
      if (num <= 0) return "Maximum marks must be greater than 0.";
      if (num > 10000) return "Maximum marks cannot exceed 10000.";
      return "";
    }
    case "assessment_date": {
      if (!val) return "Assessment date is required.";
      return "";
    }
    default:
      return "";
  }
}

function validateAssessmentForm(form) {
  const errors = {};
  const fieldsToCheck = [
    "course_id",
    "assessment_name",
    "assessment_type",
    "max_marks",
    "assessment_date",
  ];

  for (const field of fieldsToCheck) {
    const errorMsg = validateAssessmentField(field, form[field]);
    if (errorMsg) {
      errors[field] = errorMsg;
    }
  }

  return errors;
}

function AssessmentForm({ initialAssessment, courses, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({
    ...emptyAssessment,
    ...(initialAssessment || {}),
    course_id: initialAssessment?.course_id
      ? String(initialAssessment.course_id)
      : "",
    assessment_date:
      initialAssessment?.assessment_date || emptyAssessment.assessment_date,
    max_marks: initialAssessment?.max_marks ?? 100,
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
      const err = validateAssessmentField(name, value);
      setFieldErrors((prev) => ({ ...prev, [name]: err }));
    }
  }

  function handleBlur(event) {
    const { name, value } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const err = validateAssessmentField(name, value);
    setFieldErrors((prev) => ({ ...prev, [name]: err }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    const errors = validateAssessmentForm(form);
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
      course_id: Number(form.course_id),
      assessment_name: form.assessment_name.trim(),
      assessment_type: form.assessment_type.trim(),
      max_marks: Number(form.max_marks),
      assessment_date: form.assessment_date,
    };

    try {
      if (initialAssessment) {
        await updateAssessment(initialAssessment.id, payload);
      } else {
        await createAssessment(payload);
      }

      await onSaved(Boolean(initialAssessment));
      onClose();
    } catch (err) {
      setError(err.message || "Unable to save assessment.");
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
      <form onSubmit={submit} noValidate className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {initialAssessment ? "Edit assessment" : "Create assessment"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Set the course, assessment type, marks, and date.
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
          <div className="flex flex-col sm:col-span-2">
            <label htmlFor="course_id" className="text-sm font-medium text-slate-700">
              Course <span className="text-red-500">*</span>
            </label>
            <select
              id="course_id"
              name="course_id"
              value={form.course_id}
              onChange={change}
              onBlur={handleBlur}
              className={inputClass(Boolean(fieldErrors.course_id))}
            >
              <option value="">Select a course</option>
              {courses.filter((course) => course.status === "active").map((course) => (
                <option key={course.id} value={course.id}>
                  {course.course_code} — {course.course_name}
                </option>
              ))}
            </select>
            {fieldErrors.course_id ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.course_id}</span>
              </p>
            ) : courses.filter((course) => course.status === "active").length === 0 ? (
              <p className="mt-1 text-xs text-amber-700">
                No active courses are available. Create or activate a course first.
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">Target course for this assessment</p>
            )}
          </div>

          <div className="flex flex-col">
            <label htmlFor="assessment_name" className="text-sm font-medium text-slate-700">
              Assessment name <span className="text-red-500">*</span>
            </label>
            <input
              id="assessment_name"
              name="assessment_name"
              maxLength={150}
              value={form.assessment_name}
              onChange={change}
              onBlur={handleBlur}
              placeholder="e.g. Midterm Examination"
              className={inputClass(Boolean(fieldErrors.assessment_name))}
            />
            {fieldErrors.assessment_name ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.assessment_name}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">Between 2 and 150 characters</p>
            )}
          </div>

          <div className="flex flex-col">
            <label htmlFor="assessment_type" className="text-sm font-medium text-slate-700">
              Assessment type <span className="text-red-500">*</span>
            </label>
            <select
              id="assessment_type"
              name="assessment_type"
              value={form.assessment_type}
              onChange={change}
              onBlur={handleBlur}
              className={inputClass(Boolean(fieldErrors.assessment_type))}
            >
              <option value="Internal">Internal</option>
              <option value="Assignment">Assignment</option>
              <option value="Quiz">Quiz</option>
              <option value="Practical">Practical</option>
              <option value="Project">Project</option>
              <option value="Final">Final</option>
            </select>
            {fieldErrors.assessment_type ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.assessment_type}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">Assessment category</p>
            )}
          </div>

          <div className="flex flex-col">
            <label htmlFor="max_marks" className="text-sm font-medium text-slate-700">
              Maximum marks <span className="text-red-500">*</span>
            </label>
            <input
              id="max_marks"
              name="max_marks"
              type="number"
              min="0.01"
              max="10000"
              step="0.01"
              value={form.max_marks}
              onChange={change}
              onBlur={handleBlur}
              className={inputClass(Boolean(fieldErrors.max_marks))}
            />
            {fieldErrors.max_marks ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.max_marks}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">Maximum possible score (greater than 0)</p>
            )}
          </div>

          <div className="flex flex-col">
            <label htmlFor="assessment_date" className="text-sm font-medium text-slate-700">
              Assessment date <span className="text-red-500">*</span>
            </label>
            <input
              id="assessment_date"
              name="assessment_date"
              type="date"
              value={form.assessment_date}
              onChange={change}
              onBlur={handleBlur}
              className={inputClass(Boolean(fieldErrors.assessment_date))}
            />
            {fieldErrors.assessment_date ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.assessment_date}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">Date scheduled for assessment</p>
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
            disabled={saving || courses.filter((course) => course.status === "active").length === 0}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? "Saving..." : initialAssessment ? "Save changes" : "Create assessment"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function AssessmentsPage() {
  const [assessments, setAssessments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editingAssessment, setEditingAssessment] = useState(null);
  const [notice, setNotice] = useState("");

  async function loadAssessments() {
    setLoading(true);
    setError("");
    try {
      const data = await getAssessments({ skip: 0, limit: 100 });
      const records = data.assessments || [];
      setAssessments(records);
      setTotal(data.total ?? records.length);
    } catch (err) {
      setError(err.message || "Unable to load assessments.");
    } finally {
      setLoading(false);
    }
  }

  async function loadCourses() {
    try {
      const data = await getCourses({ skip: 0, limit: 100 });
      setCourses(data.courses || []);
    } catch (err) {
      setError((previous) => previous || err.message || "Unable to load courses.");
    }
  }

  useEffect(() => {
    loadAssessments();
    loadCourses();
  }, []);

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3500);
  }

  async function refreshAfterSave(wasEditing) {
    await loadAssessments();
    showNotice(wasEditing ? "Assessment updated successfully." : "Assessment created successfully.");
  }

  const courseNameById = new Map(courses.map((course) => [course.id, course]));
  const types = [...new Set(assessments.map((item) => item.assessment_type).filter(Boolean))];
  const filteredAssessments = assessments.filter((assessment) => {
    const term = search.trim().toLowerCase();
    const course = courseNameById.get(assessment.course_id);
    const matchesSearch =
      !term ||
      assessment.assessment_name?.toLowerCase().includes(term) ||
      assessment.assessment_type?.toLowerCase().includes(term) ||
      course?.course_name?.toLowerCase().includes(term) ||
      course?.course_code?.toLowerCase().includes(term);
    const matchesType = typeFilter === "all" || assessment.assessment_type === typeFilter;
    return matchesSearch && matchesType;
  });

  const upcomingCount = assessments.filter((assessment) => assessment.assessment_date >= new Date().toISOString().slice(0, 10)).length;

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-slate-500">Create assessments and manage evaluation schedules</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Assessments</h1>
        </div>
        <button
          onClick={() => {
            setEditingAssessment(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus size={18} /> Create assessment
        </button>
      </div>

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total assessments</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{loading ? "…" : total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Upcoming assessments</p>
          <p className="mt-2 text-3xl font-bold text-indigo-600">{loading ? "…" : upcomingCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Assessment types</p>
          <p className="mt-2 text-3xl font-bold text-violet-600">{loading ? "…" : types.length}</p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="font-bold text-slate-900">Assessment directory</h2>
            <p className="mt-1 text-xs text-slate-500">Assessment records retrieved from the backend.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative sm:w-56">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search assessments..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
              aria-label="Filter by assessment type"
            >
              <option value="all">All types</option>
              {types.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
            <button
              onClick={() => { loadAssessments(); loadCourses(); }}
              disabled={loading}
              title="Refresh assessments"
              aria-label="Refresh assessments"
              className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {notice && <p role="status" className="m-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
        {error && (
          <div role="alert" className="m-5 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-semibold text-red-800">Assessment operation failed</p>
            <p className="mt-1 text-sm text-red-700">{error}</p>
            <button onClick={() => { loadAssessments(); loadCourses(); }} className="mt-3 text-sm font-semibold text-red-800 underline">Try again</button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-16 text-sm text-slate-500">
            <RefreshCw size={18} className="animate-spin" /> Loading assessments...
          </div>
        ) : !error && filteredAssessments.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <div className="rounded-2xl bg-slate-100 p-4 text-slate-500"><ClipboardList size={28} /></div>
            <h3 className="mt-4 font-semibold text-slate-900">{search || typeFilter !== "all" ? "No matching assessments" : "No assessments found"}</h3>
            <p className="mt-2 text-sm text-slate-500">
              {search || typeFilter !== "all" ? "Try changing your search or filter." : "Create your first assessment to get started."}
            </p>
          </div>
        ) : !error ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Assessment</th>
                  <th className="px-5 py-4">Course</th>
                  <th className="px-5 py-4">Type</th>
                  <th className="px-5 py-4">Maximum marks</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAssessments.map((assessment) => {
                  const course = courseNameById.get(assessment.course_id);
                  return (
                    <tr key={assessment.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-800">{assessment.assessment_name}</p>
                        <p className="mt-1 text-xs text-slate-500">Assessment #{assessment.id}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-700">{course?.course_name || `Course #${assessment.course_id}`}</p>
                        <p className="mt-1 text-xs text-slate-500">{course?.course_code || "Course code unavailable"}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">{assessment.assessment_type}</span>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">{assessment.max_marks}</td>
                      <td className="px-5 py-4 text-sm text-slate-600">{assessment.assessment_date}</td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => { setEditingAssessment(assessment); setFormOpen(true); }}
                          title="Edit assessment"
                          aria-label={`Edit ${assessment.assessment_name}`}
                          className="rounded-lg p-2 text-indigo-600 transition hover:bg-indigo-50"
                        >
                          <Pencil size={17} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}

        {!loading && !error && assessments.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
            Showing {filteredAssessments.length} matching assessments from {total} total (up to 100 loaded).
          </div>
        )}
      </section>

      {formOpen && (
        <AssessmentForm
          initialAssessment={editingAssessment}
          courses={courses}
          onClose={() => setFormOpen(false)}
          onSaved={refreshAfterSave}
        />
      )}
    </div>
  );
}
