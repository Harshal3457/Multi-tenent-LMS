import { useEffect, useState } from "react";
import {
  GraduationCap, LayoutDashboard, Users, UserRound, BookOpen, ClipboardList,
  ChartNoAxesCombined, Settings, LogOut, Bell, Search, Menu, X, ArrowRight,
  ArrowUpRight, CalendarDays, ShieldCheck, CircleHelp, ChevronDown, Clock3,
  RefreshCw, Plus, Pencil, UserPlus, Mail, Phone, CheckCircle2, AlertCircle,
  Eye, EyeOff,
} from "lucide-react";

import { getStudents, createStudent, updateStudent } from "../../services/studentService";
import { getTeachers, createTeacher, updateTeacher, getTeacherProfile } from "../../services/teacherService";
import { getCourses, createCourse, updateCourse } from "../../services/courseService";
import { getAssessments, createAssessment, updateAssessment } from "../../services/assessmentService";
import { getMarks, createMark, updateMark } from "../../services/markService";

const emptyStudent = {
  email: "",
  password: "",
  student_code: "",
  full_name: "",
  mobile: "",
  date_of_birth: "",
  gender: "",
  address: "",
  admission_date: new Date().toISOString().slice(0, 10),
};

export function validateStudentField(name, value, allValues, isEdit = false) {
  const val = typeof value === "string" ? value : (value ?? "");

  switch (name) {
    case "full_name": {
      const trimmed = val.trim();
      if (!trimmed) return "Full name is required.";
      if (trimmed.length < 2) return "Full name must be at least 2 characters.";
      if (trimmed.length > 150) return "Full name cannot exceed 150 characters.";
      if (!/[a-zA-Z]/.test(trimmed)) return "Full name must contain letters.";
      return "";
    }
    case "student_code": {
      if (isEdit) return "";
      const trimmed = val.trim();
      if (!trimmed) return "Student code is required.";
      if (trimmed.length < 2) return "Student code must be at least 2 characters.";
      if (trimmed.length > 50) return "Student code cannot exceed 50 characters.";
      if (!/^[a-zA-Z0-9\-_]+$/.test(trimmed)) {
        return "Student code can only contain letters, numbers, hyphens, and underscores.";
      }
      return "";
    }
    case "email": {
      if (isEdit) return "";
      const trimmed = val.trim();
      if (!trimmed) return "Email address is required.";
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!emailRegex.test(trimmed)) {
        return "Please enter a valid email address (e.g. student@example.com).";
      }
      return "";
    }
    case "password": {
      if (isEdit) return "";
      if (!val) return "Initial password is required.";
      if (val.length < 8) return "Password must be at least 8 characters long.";
      if (val.length > 128) return "Password cannot exceed 128 characters.";
      return "";
    }
    case "mobile": {
      const trimmed = val.trim().replace(/[\s-]/g, "");
      if (!trimmed) return ""; // mobile is optional
      if (!/^\d+$/.test(trimmed)) {
        return "Mobile number must contain digits only.";
      }
      if (trimmed.length !== 10) {
        return `Mobile number must be exactly 10 digits (currently ${trimmed.length} digits).`;
      }
      if (!/^[6-9]/.test(trimmed)) {
        return "Mobile number must start with 6, 7, 8, or 9.";
      }
      return "";
    }
    case "date_of_birth": {
      if (!val) return ""; // optional
      const todayStr = new Date().toISOString().slice(0, 10);
      if (val > todayStr) return "Date of birth cannot be in the future.";
      if (val === todayStr) return "Date of birth must be a past date.";
      const year = new Date(val).getFullYear();
      if (year < 1920) return "Please enter a valid date of birth.";

      if (allValues?.admission_date) {
        if (val >= allValues.admission_date) {
          return "Date of birth must be before the admission date.";
        }
        const birthDate = new Date(val);
        const admDate = new Date(allValues.admission_date);
        const diffYears = (admDate - birthDate) / (1000 * 60 * 60 * 24 * 365.25);
        if (diffYears < 2) {
          return "Student must be at least 2 years old at admission.";
        }
      }
      return "";
    }
    case "admission_date": {
      if (isEdit) return "";
      if (!val) return "Admission date is required.";
      if (allValues?.date_of_birth) {
        if (allValues.date_of_birth >= val) {
          return "Admission date must be after the date of birth.";
        }
      }
      return "";
    }
    case "gender": {
      if (!val) return "";
      if (!["Male", "Female", "Other"].includes(val)) {
        return "Please select a valid gender option.";
      }
      return "";
    }
    case "address": {
      if (val && val.length > 500) {
        return "Address cannot exceed 500 characters.";
      }
      return "";
    }
    default:
      return "";
  }
}

export function validateStudentForm(form, isEdit = false) {
  const errors = {};
  const fieldsToCheck = [
    "full_name",
    ...(!isEdit ? ["student_code", "email", "password", "admission_date"] : []),
    "mobile",
    "date_of_birth",
    "gender",
    "address",
  ];

  for (const field of fieldsToCheck) {
    const errorMsg = validateStudentField(field, form[field], form, isEdit);
    if (errorMsg) {
      errors[field] = errorMsg;
    }
  }

  return errors;
}

function StudentForm({ initialStudent, onClose, onSaved }) {
  const isEdit = Boolean(initialStudent);
  const [form, setForm] = useState(() => ({
    ...emptyStudent,
    ...(initialStudent || {}),
    password: "",
    date_of_birth: initialStudent?.date_of_birth || "",
    admission_date:
      initialStudent?.admission_date || emptyStudent.admission_date,
  }));

  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function change(event) {
    const { name, value } = event.target;
    const nextForm = { ...form, [name]: value };
    setForm(nextForm);

    // Dynamic re-validation if field has error or is touched
    if (fieldErrors[name] || touched[name]) {
      const err = validateStudentField(name, value, nextForm, isEdit);
      setFieldErrors((prev) => ({
        ...prev,
        [name]: err,
        ...(name === "date_of_birth" && nextForm.admission_date
          ? { admission_date: validateStudentField("admission_date", nextForm.admission_date, nextForm, isEdit) }
          : {}),
        ...(name === "admission_date" && nextForm.date_of_birth
          ? { date_of_birth: validateStudentField("date_of_birth", nextForm.date_of_birth, nextForm, isEdit) }
          : {}),
      }));
    }
  }

  function handleBlur(event) {
    const { name, value } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const err = validateStudentField(name, value, form, isEdit);
    setFieldErrors((prev) => ({ ...prev, [name]: err }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    const errors = validateStudentForm(form, isEdit);
    setFieldErrors(errors);

    const allTouched = Object.keys(form).reduce((acc, k) => ({ ...acc, [k]: true }), {});
    setTouched(allTouched);

    if (Object.keys(errors).length > 0) {
      const errorCount = Object.keys(errors).length;
      setError(`Please resolve the ${errorCount} highlighted validation ${errorCount === 1 ? "error" : "errors"} before submitting.`);
      return;
    }

    setSaving(true);

    const payload = { ...form };

    // Format mobile: strip any spaces or dashes
    if (payload.mobile) {
      payload.mobile = payload.mobile.trim().replace(/[\s-]/g, "");
    }

    for (const key of ["mobile", "date_of_birth", "gender", "address"]) {
      if (!payload[key]) payload[key] = null;
    }

    try {
      if (initialStudent) {
        delete payload.password;
        delete payload.email;
        delete payload.student_code;
        delete payload.admission_date;

        await updateStudent(initialStudent.id, payload);
      } else {
        await createStudent(payload);
      }

      await onSaved();
      onClose();
    } catch (err) {
      setError(err.message || "Unable to save student.");
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
    } finally {
      setSaving(false);
    }
  }

  const fields = [
    {
      name: "full_name",
      label: "Full name",
      required: true,
      placeholder: "e.g. Harshal Chaudhari",
      hint: "Between 2 and 150 characters",
    },
    {
      name: "student_code",
      label: "Student code",
      required: true,
      placeholder: "e.g. STU1017",
      hint: "Letters, numbers, hyphens, and underscores",
      disabled: isEdit,
    },
    {
      name: "email",
      label: "Email address",
      type: "email",
      required: true,
      placeholder: "e.g. student@example.com",
      hint: "Used for login credentials and notices",
      disabled: isEdit,
    },
    {
      name: "password",
      label: "Initial password",
      type: showPassword ? "text" : "password",
      required: !isEdit,
      placeholder: "At least 8 characters",
      hint: "Must be 8 to 128 characters",
      hidden: isEdit,
      isPassword: true,
    },
    {
      name: "mobile",
      label: "Mobile number",
      type: "tel",
      placeholder: "e.g. 9876543210",
      hint: "10-digit number starting with 6-9 (optional)",
      maxLength: 10,
    },
    {
      name: "date_of_birth",
      label: "Date of birth",
      type: "date",
      hint: "Must be a past date (optional)",
      max: new Date().toISOString().slice(0, 10),
    },
    {
      name: "admission_date",
      label: "Admission date",
      type: "date",
      required: true,
      hint: "Date of student enrollment",
      disabled: isEdit,
    },
  ];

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
        className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {initialStudent ? "Edit student" : "Register student"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {initialStudent
                ? "Update the student's profile details."
                : "Create a student profile and login account."}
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
          {fields
            .filter((field) => !field.hidden)
            .map((field) => {
              const hasError = Boolean(fieldErrors[field.name]);
              return (
                <div key={field.name} className="flex flex-col">
                  <label
                    htmlFor={field.name}
                    className="text-sm font-medium text-slate-700"
                  >
                    {field.label}
                    {field.required && <span className="text-red-500"> *</span>}
                  </label>

                  <div className="relative">
                    <input
                      {...field}
                      id={field.name}
                      value={form[field.name] || ""}
                      onChange={change}
                      onBlur={handleBlur}
                      className={inputClass(hasError)}
                    />
                    {field.isPassword && (
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                        title={showPassword ? "Hide password" : "Show password"}
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    )}
                  </div>

                  {hasError ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                      <AlertCircle size={14} className="shrink-0 text-red-500" />
                      <span>{fieldErrors[field.name]}</span>
                    </p>
                  ) : field.hint ? (
                    <p className="mt-1 text-xs text-slate-400">{field.hint}</p>
                  ) : null}
                </div>
              );
            })}

          <div className="flex flex-col">
            <label
              htmlFor="gender"
              className="text-sm font-medium text-slate-700"
            >
              Gender
            </label>
            <select
              id="gender"
              name="gender"
              value={form.gender || ""}
              onChange={change}
              onBlur={handleBlur}
              className={inputClass(Boolean(fieldErrors.gender))}
            >
              <option value="">Select gender (optional)</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
            {fieldErrors.gender ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.gender}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">Select student gender</p>
            )}
          </div>

          <div className="flex flex-col sm:col-span-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="address"
                className="text-sm font-medium text-slate-700"
              >
                Address
              </label>
              <span className="text-xs text-slate-400">
                {(form.address || "").length}/500
              </span>
            </div>
            <textarea
              id="address"
              name="address"
              value={form.address || ""}
              onChange={change}
              onBlur={handleBlur}
              rows={2}
              maxLength={500}
              placeholder="Enter residential address (optional)"
              className={inputClass(Boolean(fieldErrors.address))}
            />
            {fieldErrors.address ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{fieldErrors.address}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">
                Residential address (optional, maximum 500 characters)
              </p>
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
            {saving
              ? "Saving..."
              : initialStudent
                ? "Save changes"
                : "Create student"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function StudentsPage({ onCountChange }) {
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [notice, setNotice] = useState("");
  const [changingStatusId, setChangingStatusId] = useState(null);

  async function loadStudents() {
    setLoading(true);
    setError("");

    try {
      const data = await getStudents();
      const records = data.students || [];

      setStudents(records);
      setTotal(data.total ?? records.length);
      onCountChange(data.total ?? records.length);
    } catch (err) {
      setError(err.message || "Unable to load students.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  const filteredStudents = students.filter((student) => {
    const term = search.trim().toLowerCase();

    return (
      !term ||
      student.full_name?.toLowerCase().includes(term) ||
      student.email?.toLowerCase().includes(term) ||
      student.student_code?.toLowerCase().includes(term)
    );
  });

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3500);
  }

  function openCreate() {
    setEditingStudent(null);
    setFormOpen(true);
  }

  function openEdit(student) {
    setEditingStudent(student);
    setFormOpen(true);
  }

  async function refreshAfterSave() {
    await loadStudents();
    showNotice(
      editingStudent
        ? "Student updated successfully."
        : "Student registered successfully."
    );
  }

  async function toggleStudentStatus(student) {
    const isActive = student.status === "active";
    const newStatus = isActive ? "inactive" : "active";
    const action = isActive ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${student.full_name}?`
    );

    if (!confirmed) return;

    setChangingStatusId(student.id);
    setError("");
    setNotice("");

    try {
      await updateStudent(student.id, { status: newStatus });

      // Reload the records only after the server confirms the update.
      await loadStudents();

      showNotice(
        `${student.full_name} has been ${
          newStatus === "active" ? "activated" : "deactivated"
        } successfully.`
      );
    } catch (err) {
      setError(err.message || "Unable to change student status.");
    } finally {
      setChangingStatusId(null);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-slate-500">
            Manage student profiles and accounts
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Students
          </h1>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus size={18} />
          Add student
        </button>
      </div>

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total students</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "…" : total}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Active on this page</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {loading
              ? "…"
              : students.filter((student) => student.status === "active")
                  .length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Inactive on this page</p>
          <p className="mt-2 text-3xl font-bold text-slate-500">
            {loading
              ? "…"
              : students.filter((student) => student.status === "inactive")
                  .length}
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="font-bold text-slate-900">Student directory</h2>
            <p className="mt-1 text-xs text-slate-500">
              Student records retrieved from the backend.
            </p>
          </div>

          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1 sm:w-64">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search students..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <button
              onClick={loadStudents}
              disabled={loading || changingStatusId !== null}
              title="Refresh students"
              aria-label="Refresh students"
              className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={18}
                className={loading ? "animate-spin" : ""}
              />
            </button>
          </div>
        </div>

        {notice && (
          <p
            role="status"
            className="m-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700"
          >
            {notice}
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="m-5 rounded-xl border border-red-200 bg-red-50 p-4"
          >
            <p className="text-sm font-semibold text-red-800">
              {loading ? "Could not load students" : "Operation failed"}
            </p>
            <p className="mt-1 text-sm text-red-700">{error}</p>
            <button
              onClick={loadStudents}
              className="mt-3 text-sm font-semibold text-red-800 underline"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-16 text-sm text-slate-500">
            <RefreshCw size={18} className="animate-spin" />
            Loading students...
          </div>
        ) : !error && filteredStudents.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <div className="rounded-2xl bg-slate-100 p-4 text-slate-500">
              <Users size={28} />
            </div>
            <h3 className="mt-4 font-semibold text-slate-900">
              {search ? "No matching students" : "No students found"}
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {search
                ? "Try another search term."
                : "Register your first student to get started."}
            </p>
            {!search && (
              <button
                onClick={openCreate}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <UserPlus size={17} />
                Add student
              </button>
            )}
          </div>
        ) : !error ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Student</th>
                  <th className="px-5 py-4">Student code</th>
                  <th className="px-5 py-4">Mobile</th>
                  <th className="px-5 py-4">Admission date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => {
                  const isActive = student.status === "active";
                  const changing = changingStatusId === student.id;

                  return (
                    <tr
                      key={student.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">
                            {student.full_name?.charAt(0)?.toUpperCase() ||
                              "S"}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              {student.full_name}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {student.email || "No email"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-slate-700">
                        {student.student_code}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500">
                        {student.mobile || "—"}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500">
                        {student.admission_date || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {student.status || "Unknown"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEdit(student)}
                            disabled={changing || changingStatusId !== null}
                            title="Edit student"
                            aria-label={`Edit ${student.full_name}`}
                            className="rounded-lg p-2 text-indigo-600 transition hover:bg-indigo-50 disabled:opacity-40"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            onClick={() => toggleStudentStatus(student)}
                            disabled={changing || changingStatusId !== null}
                            title={
                              isActive
                                ? "Deactivate student"
                                : "Activate student"
                            }
                            className={`min-w-[100px] rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              isActive
                                ? "bg-red-50 text-red-600 hover:bg-red-100"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {changing
                              ? "Updating..."
                              : isActive
                                ? "Deactivate"
                                : "Activate"}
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

        {!loading && !error && students.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
            Showing {filteredStudents.length} of {total} students returned by
            the current request.
          </div>
        )}
      </section>

      {formOpen && (
        <StudentForm
          initialStudent={editingStudent}
          onClose={() => setFormOpen(false)}
          onSaved={refreshAfterSave}
        />
      )}
    </div>
  );
}
