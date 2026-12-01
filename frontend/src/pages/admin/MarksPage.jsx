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

const emptyMark = {
  enrollment_id: "",
  assessment_id: "",
  obtained_marks: "",
  remarks: "",
};

function MarkForm({ initialMark, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({
    enrollment_id: initialMark?.enrollment_id ?? "",
    assessment_id: initialMark?.assessment_id ?? "",
    obtained_marks: initialMark?.obtained_marks ?? "",
    remarks: initialMark?.remarks ?? "",
  }));
  const [assessments, setAssessments] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      try {
        const [assessmentData, enrollmentData, studentData, courseData] =
          await Promise.all([
            getAssessments({ skip: 0, limit: 100 }),
            enrollmentRequest(`${ENROLLMENT_API_URL}?skip=0&limit=100`),
            getStudents({ skip: 0, limit: 100 }),
            getCourses({ skip: 0, limit: 100 }),
          ]);

        if (!cancelled) {
          setAssessments(assessmentData.assessments || []);
          setEnrollments(enrollmentData.enrollments || []);
          setStudents(studentData.students || []);
          setCourses(courseData.courses || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load student, course, enrollment, and assessment options.");
        }
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    }

    loadOptions();
    return () => {
      cancelled = true;
    };
  }, []);

  const studentById = new Map(students.map((student) => [student.id, student]));
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const selectedEnrollment = enrollments.find(
    (enrollment) => enrollment.id === Number(form.enrollment_id)
  );
  const availableAssessments = selectedEnrollment
    ? assessments.filter(
        (assessment) => Number(assessment.course_id) === Number(selectedEnrollment.course_id)
      )
    : assessments;

  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});

  function validateMarkField(name, value, currentForm) {
    const val = typeof value === "string" ? value : (value ?? "");

    switch (name) {
      case "enrollment_id": {
        if (!initialMark && (!val || Number(val) <= 0)) {
          return "Please select a student enrollment.";
        }
        return "";
      }
      case "assessment_id": {
        if (!initialMark && (!val || Number(val) <= 0)) {
          return "Please select an assessment.";
        }
        return "";
      }
      case "obtained_marks": {
        if (val === "" || val === null || val === undefined) {
          return "Obtained marks are required.";
        }
        const num = Number(val);
        if (isNaN(num)) return "Obtained marks must be a valid number.";
        if (num < 0) return "Obtained marks cannot be negative.";
        const targetAssessmentId = Number(currentForm?.assessment_id || form?.assessment_id);
        const selAssessment = assessments.find((a) => a.id === targetAssessmentId);
        if (selAssessment && num > Number(selAssessment.max_marks)) {
          return `Obtained marks cannot exceed ${selAssessment.max_marks}.`;
        }
        return "";
      }
      case "remarks": {
        if (val && val.length > 500) return "Remarks cannot exceed 500 characters.";
        return "";
      }
      default:
        return "";
    }
  }

  function change(event) {
    const { name, value } = event.target;
    const nextForm = {
      ...form,
      [name]: value,
      ...(name === "enrollment_id" && !initialMark ? { assessment_id: "" } : {}),
    };
    setForm(nextForm);

    if (fieldErrors[name] || touched[name]) {
      const err = validateMarkField(name, value, nextForm);
      setFieldErrors((prev) => ({
        ...prev,
        [name]: err,
        ...(name === "assessment_id"
          ? { obtained_marks: validateMarkField("obtained_marks", nextForm.obtained_marks, nextForm) }
          : {}),
      }));
    }
  }

  function handleBlur(event) {
    const { name, value } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const err = validateMarkField(name, value, form);
    setFieldErrors((prev) => ({ ...prev, [name]: err }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    const errs = {};
    if (!initialMark) {
      const eErr = validateMarkField("enrollment_id", form.enrollment_id, form);
      if (eErr) errs.enrollment_id = eErr;
      const aErr = validateMarkField("assessment_id", form.assessment_id, form);
      if (aErr) errs.assessment_id = aErr;
    }
    const mErr = validateMarkField("obtained_marks", form.obtained_marks, form);
    if (mErr) errs.obtained_marks = mErr;
    const rErr = validateMarkField("remarks", form.remarks, form);
    if (rErr) errs.remarks = rErr;

    setFieldErrors(errs);
    setTouched({ enrollment_id: true, assessment_id: true, obtained_marks: true, remarks: true });

    if (Object.keys(errs).length > 0) {
      const errorCount = Object.keys(errs).length;
      setError(`Please resolve the ${errorCount} highlighted validation ${errorCount === 1 ? "error" : "errors"} before submitting.`);
      return;
    }

    setSaving(true);

    const payload = {
      obtained_marks: Number(form.obtained_marks),
      remarks: form.remarks.trim() || null,
    };

    if (!initialMark) {
      payload.enrollment_id = Number(form.enrollment_id);
      payload.assessment_id = Number(form.assessment_id);
    }

    try {
      if (initialMark) {
        await updateMark(initialMark.id, payload);
      } else {
        await createMark(payload);
      }
      await onSaved(Boolean(initialMark));
      onClose();
    } catch (err) {
      setError(err.message || "Unable to save marks.");
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
    } finally {
      setSaving(false);
    }
  }

  function inputClass(hasError) {
    return `mt-1.5 w-full rounded-xl border px-3.5 py-3 text-sm outline-none transition focus:ring-4 disabled:bg-slate-50 disabled:text-slate-500 ${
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
            <h3 className="text-lg font-bold text-slate-900">
              {initialMark ? "Edit marks" : "Enter marks"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {initialMark
                ? "Update the obtained marks and remarks."
                : "Choose a student enrollment and the matching course assessment."}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close form" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X size={20} />
          </button>
        </div>

        <div className="grid gap-4 p-6 sm:grid-cols-2">
          <div className="flex flex-col sm:col-span-2">
            <label htmlFor="enrollment_id" className="text-sm font-medium text-slate-700">
              Student enrollment <span className="text-red-500">*</span>
            </label>
            <select
              id="enrollment_id"
              name="enrollment_id"
              disabled={Boolean(initialMark) || loadingOptions}
              value={form.enrollment_id}
              onChange={change}
              onBlur={handleBlur}
              className={inputClass(Boolean(fieldErrors.enrollment_id))}
            >
              <option value="">
                {loadingOptions ? "Loading enrollments..." : "Select student and course"}
              </option>
              {enrollments.filter((enrollment) => enrollment.status === "active").map((enrollment) => {
                const student = studentById.get(enrollment.student_id);
                const course = courseById.get(enrollment.course_id);
                return (
                  <option key={enrollment.id} value={enrollment.id}>
                    {student?.student_code || `Student #${enrollment.student_id}`} — {student?.full_name || `Student ${enrollment.student_id}`} | {course?.course_code || `Course #${enrollment.course_id}`} — {course?.course_name || `Course ${enrollment.course_id}`}
                  </option>
                );
              })}
            </select>
            {fieldErrors.enrollment_id ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.enrollment_id}</span>
              </p>
            ) : !initialMark ? (
              <p className="mt-1 text-xs text-slate-400">
                Select the student's name and enrolled course
              </p>
            ) : null}
          </div>

          <div className="flex flex-col sm:col-span-2">
            <label htmlFor="assessment_id" className="text-sm font-medium text-slate-700">
              Assessment <span className="text-red-500">*</span>
            </label>
            <select
              id="assessment_id"
              name="assessment_id"
              disabled={Boolean(initialMark) || loadingOptions || !form.enrollment_id}
              value={form.assessment_id}
              onChange={change}
              onBlur={handleBlur}
              className={inputClass(Boolean(fieldErrors.assessment_id))}
            >
              <option value="">
                {loadingOptions
                  ? "Loading assessments..."
                  : !form.enrollment_id
                    ? "Select a student enrollment first"
                    : "Select assessment"}
              </option>
              {availableAssessments.map((assessment) => (
                <option key={assessment.id} value={assessment.id}>
                  {assessment.assessment_name} (max {assessment.max_marks})
                </option>
              ))}
            </select>
            {fieldErrors.assessment_id ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.assessment_id}</span>
              </p>
            ) : !loadingOptions && form.enrollment_id && availableAssessments.length === 0 ? (
              <p className="mt-1 text-xs text-amber-700">
                No assessments are configured for this student's course.
              </p>
            ) : null}
          </div>

          {initialMark && (
            <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 sm:col-span-2">
              Student enrollment and assessment cannot be changed while editing an existing mark record.
            </p>
          )}

          <div className="flex flex-col sm:col-span-2">
            <label htmlFor="obtained_marks" className="text-sm font-medium text-slate-700">
              Obtained marks <span className="text-red-500">*</span>
            </label>
            <input
              id="obtained_marks"
              type="number"
              name="obtained_marks"
              min="0"
              step="0.01"
              value={form.obtained_marks}
              onChange={change}
              onBlur={handleBlur}
              placeholder="Enter marks obtained"
              className={inputClass(Boolean(fieldErrors.obtained_marks))}
            />
            {fieldErrors.obtained_marks ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.obtained_marks}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">
                Score received by the student (0 up to maximum marks)
              </p>
            )}
          </div>

          <div className="flex flex-col sm:col-span-2">
            <div className="flex items-center justify-between">
              <label htmlFor="marks-remarks" className="text-sm font-medium text-slate-700">
                Remarks
              </label>
              <span className="text-xs text-slate-400">{(form.remarks || "").length}/500</span>
            </div>
            <textarea
              id="marks-remarks"
              name="remarks"
              rows={3}
              maxLength={500}
              value={form.remarks}
              onChange={change}
              onBlur={handleBlur}
              placeholder="Optional remarks (e.g. Excellent work, Good effort)"
              className={inputClass(Boolean(fieldErrors.remarks))}
            />
            {fieldErrors.remarks ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.remarks}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">Optional feedback or performance notes</p>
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
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
          <button type="submit" disabled={saving || loadingOptions || (!initialMark && (!form.enrollment_id || !form.assessment_id))} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {saving ? "Saving..." : initialMark ? "Save changes" : "Save marks"}
          </button>
        </div>
      </form>
    </div>
  );
}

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
    throw new Error(data.detail || `Request failed with status ${response.status}`);
  }
  return data;
}

export default function MarksPage() {
  const [marks, setMarks] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingMark, setEditingMark] = useState(null);
  const [notice, setNotice] = useState("");

  async function loadMarks() {
    setLoading(true);
    setError("");
    try {
      const [data, enrollmentData, studentData, courseData, assessmentData] =
        await Promise.all([
          getMarks(0, 100),
          enrollmentRequest(`${ENROLLMENT_API_URL}?skip=0&limit=100`),
          getStudents({ skip: 0, limit: 100 }),
          getCourses({ skip: 0, limit: 100 }),
          getAssessments({ skip: 0, limit: 100 }),
        ]);
      const records = data.marks || [];
      setMarks(records);
      setEnrollments(enrollmentData.enrollments || []);
      setStudents(studentData.students || []);
      setCourses(courseData.courses || []);
      setAssessments(assessmentData.assessments || []);
      setTotal(data.total ?? records.length);
    } catch (err) {
      setError(err.message || "Unable to load marks.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMarks();
  }, []);

  const studentById = new Map(students.map((student) => [student.id, student]));
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const enrollmentById = new Map(enrollments.map((enrollment) => [enrollment.id, enrollment]));
  const assessmentById = new Map(assessments.map((assessment) => [assessment.id, assessment]));

  const filteredMarks = marks.filter((mark) => {
    const term = search.trim().toLowerCase();
    const enrollment = enrollmentById.get(mark.enrollment_id);
    const student = enrollment ? studentById.get(enrollment.student_id) : null;
    const course = enrollment ? courseById.get(enrollment.course_id) : null;
    const assessment = assessmentById.get(mark.assessment_id);
    return (
      !term ||
      String(mark.id).includes(term) ||
      String(mark.enrollment_id).includes(term) ||
      String(mark.assessment_id).includes(term) ||
      String(mark.obtained_marks).includes(term) ||
      student?.full_name?.toLowerCase().includes(term) ||
      student?.student_code?.toLowerCase().includes(term) ||
      course?.course_name?.toLowerCase().includes(term) ||
      course?.course_code?.toLowerCase().includes(term) ||
      assessment?.assessment_name?.toLowerCase().includes(term) ||
      mark.remarks?.toLowerCase().includes(term)
    );
  });

  async function refreshAfterSave(wasEditing) {
    await loadMarks();
    setNotice(wasEditing ? "Marks updated successfully." : "Marks entered successfully.");
    window.setTimeout(() => setNotice(""), 3500);
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500";

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-slate-500">Record and maintain student assessment marks</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Marks Management</h1>
        </div>
        <button
          onClick={() => {
            setEditingMark(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus size={18} /> Enter marks
        </button>
      </div>

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total mark records</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "…" : total}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Records shown</p>
          <p className="mt-2 text-3xl font-bold text-indigo-600">
            {loading ? "…" : filteredMarks.length}
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="font-bold text-slate-900">Marks register</h2>
            <p className="mt-1 text-xs text-slate-500">Marks returned by the backend API.</p>
          </div>
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1 sm:w-64">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search mark records..."
                className={inputClass}
              />
            </div>
            <button
              onClick={loadMarks}
              disabled={loading}
              title="Refresh marks"
              aria-label="Refresh marks"
              className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {notice && (
          <p role="status" className="m-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
            {notice}
          </p>
        )}

        {error && (
          <div role="alert" className="m-5 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-semibold text-red-800">Unable to load marks</p>
            <p className="mt-1 text-sm text-red-700">{error}</p>
            <button onClick={loadMarks} className="mt-3 text-sm font-semibold text-red-800 underline">
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-16 text-sm text-slate-500">
            <RefreshCw size={18} className="animate-spin" /> Loading marks...
          </div>
        ) : !error && filteredMarks.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <CheckCircle2 size={28} className="mx-auto text-slate-400" />
            <h3 className="mt-4 font-semibold text-slate-900">
              {search ? "No matching marks" : "No marks entered yet"}
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {search ? "Try another search term." : "Enter marks to populate this register."}
            </p>
          </div>
        ) : !error ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Record ID</th>
                  <th className="px-5 py-4">Student</th>
                  <th className="px-5 py-4">Course / Assessment</th>
                  <th className="px-5 py-4">Obtained marks</th>
                  <th className="px-5 py-4">Remarks</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMarks.map((mark) => {
                  const enrollment = enrollmentById.get(mark.enrollment_id);
                  const student = enrollment ? studentById.get(enrollment.student_id) : null;
                  const course = enrollment ? courseById.get(enrollment.course_id) : null;
                  const assessment = assessmentById.get(mark.assessment_id);
                  return (
                  <tr key={mark.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">#{mark.id}</td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-800">{student?.full_name || `Student #${enrollment?.student_id ?? "?"}`}</p>
                      <p className="mt-1 text-xs text-slate-500">{student?.student_code || `Enrollment #${mark.enrollment_id}`}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-800">{course?.course_name || `Course #${enrollment?.course_id ?? "?"}`}</p>
                      <p className="mt-1 text-xs text-slate-500">{assessment?.assessment_name || `Assessment #${mark.assessment_id}`}</p>
                    </td>
                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">{mark.obtained_marks}</td>
                    <td className="max-w-xs truncate px-5 py-4 text-sm text-slate-500">{mark.remarks || "—"}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end">
                        <button
                          onClick={() => {
                            setEditingMark(mark);
                            setFormOpen(true);
                          }}
                          title="Edit marks"
                          aria-label={`Edit mark record ${mark.id}`}
                          className="rounded-lg p-2 text-indigo-600 transition hover:bg-indigo-50"
                        >
                          <Pencil size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}

        {!loading && !error && marks.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
            Showing {filteredMarks.length} of {total} mark records returned by the current request.
          </div>
        )}
      </section>

      {formOpen && (
        <MarkForm
          initialMark={editingMark}
          onClose={() => setFormOpen(false)}
          onSaved={refreshAfterSave}
        />
      )}
    </div>
  );
}
