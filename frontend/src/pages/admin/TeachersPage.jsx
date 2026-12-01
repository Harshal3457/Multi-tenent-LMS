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

const emptyTeacher = {
  email: "",
  password: "",
  employee_code: "",
  full_name: "",
  mobile: "",
};

function validateTeacherField(name, value, isEdit = false) {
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
    case "employee_code": {
      if (isEdit) return "";
      const trimmed = val.trim();
      if (!trimmed) return "Employee code is required.";
      if (trimmed.length < 2) return "Employee code must be at least 2 characters.";
      if (trimmed.length > 50) return "Employee code cannot exceed 50 characters.";
      if (!/^[a-zA-Z0-9\-_]+$/.test(trimmed)) {
        return "Employee code can only contain letters, numbers, hyphens, and underscores.";
      }
      return "";
    }
    case "email": {
      const trimmed = val.trim();
      if (!trimmed) return "Email address is required.";
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!emailRegex.test(trimmed)) {
        return "Please enter a valid email address (e.g. teacher@example.com).";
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
      if (!trimmed) return "";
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
    default:
      return "";
  }
}

function validateTeacherForm(form, isEdit = false) {
  const errors = {};
  const fieldsToCheck = [
    "full_name",
    ...(!isEdit ? ["employee_code", "password"] : []),
    "email",
    "mobile",
  ];

  for (const field of fieldsToCheck) {
    const errorMsg = validateTeacherField(field, form[field], isEdit);
    if (errorMsg) {
      errors[field] = errorMsg;
    }
  }

  return errors;
}

function TeacherForm({ initialTeacher, onClose, onSaved }) {
  const isEdit = Boolean(initialTeacher);
  const [form, setForm] = useState(() => ({
    ...emptyTeacher,
    ...(initialTeacher || {}),
    password: "",
    mobile: initialTeacher?.mobile || "",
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

    if (fieldErrors[name] || touched[name]) {
      const err = validateTeacherField(name, value, isEdit);
      setFieldErrors((prev) => ({ ...prev, [name]: err }));
    }
  }

  function handleBlur(event) {
    const { name, value } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const err = validateTeacherField(name, value, isEdit);
    setFieldErrors((prev) => ({ ...prev, [name]: err }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    const errors = validateTeacherForm(form, isEdit);
    setFieldErrors(errors);

    const allTouched = Object.keys(form).reduce((acc, k) => ({ ...acc, [k]: true }), {});
    setTouched(allTouched);

    if (Object.keys(errors).length > 0) {
      const errorCount = Object.keys(errors).length;
      setError(`Please resolve the ${errorCount} highlighted validation ${errorCount === 1 ? "error" : "errors"} before submitting.`);
      return;
    }

    setSaving(true);

    try {
      if (initialTeacher) {
        await updateTeacher(initialTeacher.id, {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          mobile: form.mobile.trim().replace(/[\s-]/g, "") || null,
        });
      } else {
        await createTeacher({
          email: form.email.trim(),
          password: form.password,
          employee_code: form.employee_code.trim(),
          full_name: form.full_name.trim(),
          mobile: form.mobile.trim().replace(/[\s-]/g, "") || null,
        });
      }

      await onSaved(Boolean(initialTeacher));
      onClose();
    } catch (err) {
      setError(err.message || "Unable to save teacher.");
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

  const fields = [
    {
      name: "full_name",
      label: "Full name",
      required: true,
      placeholder: "e.g. Eleanor Vance",
      hint: "Between 2 and 150 characters",
    },
    {
      name: "employee_code",
      label: "Employee code",
      required: true,
      placeholder: "e.g. TCH1001",
      hint: "Unique teacher identifier",
      hidden: isEdit,
    },
    {
      name: "email",
      label: "Email address",
      type: "email",
      required: true,
      placeholder: "teacher@example.com",
      hint: "Account username and notification email",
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
      autoComplete: "new-password",
    },
    {
      name: "mobile",
      label: "Mobile number",
      type: "tel",
      placeholder: "e.g. 9876543210",
      hint: "10-digit number starting with 6-9 (optional)",
      maxLength: 10,
    },
  ];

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
              {initialTeacher ? "Edit teacher" : "Create teacher account"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {initialTeacher
                ? "Update the teacher's profile details."
                : "Create a teacher profile and login account."}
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
                    htmlFor={`teacher-${field.name}`}
                    className="text-sm font-medium text-slate-700"
                  >
                    {field.label}
                    {field.required && <span className="text-red-500"> *</span>}
                  </label>

                  <div className="relative">
                    <input
                      {...field}
                      id={`teacher-${field.name}`}
                      name={field.name}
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
              : initialTeacher
                ? "Save changes"
                : "Create teacher"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function TeachersPage({ onCountChange }) {
  const [teachers, setTeachers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [notice, setNotice] = useState("");
  const [changingStatusId, setChangingStatusId] = useState(null);

  async function loadTeachers() {
    setLoading(true);
    setError("");
    try {
      const data = await getTeachers();
      const records = data.teachers || [];
      setTeachers(records);
      setTotal(data.total ?? records.length);
      onCountChange(data.total ?? records.length);
    } catch (err) {
      setError(err.message || "Unable to load teachers.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTeachers();
  }, []);

  const filteredTeachers = teachers.filter((teacher) => {
    const term = search.trim().toLowerCase();
    return (
      !term ||
      teacher.full_name?.toLowerCase().includes(term) ||
      teacher.email?.toLowerCase().includes(term) ||
      teacher.employee_code?.toLowerCase().includes(term)
    );
  });

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3500);
  }

  async function refreshAfterSave(wasEditing) {
    await loadTeachers();
    showNotice(wasEditing ? "Teacher updated successfully." : "Teacher account created successfully.");
  }

  async function toggleTeacherStatus(teacher) {
    const newStatus = teacher.status === "active" ? "inactive" : "active";
    const action = newStatus === "active" ? "activate" : "deactivate";
    if (!window.confirm(`Are you sure you want to ${action} ${teacher.full_name}?`)) return;

    setChangingStatusId(teacher.id);
    setError("");
    setNotice("");
    try {
      await updateTeacher(teacher.id, { status: newStatus });
      await loadTeachers();
      showNotice(`${teacher.full_name} has been ${newStatus === "active" ? "activated" : "deactivated"} successfully.`);
    } catch (err) {
      setError(err.message || "Unable to change teacher status.");
    } finally {
      setChangingStatusId(null);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500";

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-slate-500">Manage teacher profiles and login accounts</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Teachers</h1>
        </div>
        <button
          onClick={() => { setEditingTeacher(null); setFormOpen(true); }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus size={18} /> Add teacher
        </button>
      </div>

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total teachers</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{loading ? "…" : total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Active on this page</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {loading ? "…" : teachers.filter((teacher) => teacher.status === "active").length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Inactive on this page</p>
          <p className="mt-2 text-3xl font-bold text-slate-500">
            {loading ? "…" : teachers.filter((teacher) => teacher.status === "inactive").length}
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="font-bold text-slate-900">Teacher directory</h2>
            <p className="mt-1 text-xs text-slate-500">Teacher records retrieved from the backend.</p>
          </div>
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1 sm:w-64">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search teachers..."
                className={inputClass}
              />
            </div>
            <button
              onClick={loadTeachers}
              disabled={loading || changingStatusId !== null}
              title="Refresh teachers"
              aria-label="Refresh teachers"
              className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {notice && <p role="status" className="m-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
        {error && (
          <div role="alert" className="m-5 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-semibold text-red-800">{loading ? "Could not load teachers" : "Operation failed"}</p>
            <p className="mt-1 text-sm text-red-700">{error}</p>
            <button onClick={loadTeachers} className="mt-3 text-sm font-semibold text-red-800 underline">Try again</button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-16 text-sm text-slate-500">
            <RefreshCw size={18} className="animate-spin" /> Loading teachers...
          </div>
        ) : !error && filteredTeachers.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <div className="rounded-2xl bg-slate-100 p-4 text-slate-500"><UserRound size={28} /></div>
            <h3 className="mt-4 font-semibold text-slate-900">{search ? "No matching teachers" : "No teachers found"}</h3>
            <p className="mt-2 text-sm text-slate-500">{search ? "Try another search term." : "Create your first teacher account to get started."}</p>
            {!search && (
              <button
                onClick={() => { setEditingTeacher(null); setFormOpen(true); }}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <UserPlus size={17} /> Add teacher
              </button>
            )}
          </div>
        ) : !error ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Teacher</th>
                  <th className="px-5 py-4">Employee code</th>
                  <th className="px-5 py-4">Mobile</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.map((teacher) => {
                  const isActive = teacher.status === "active";
                  const changing = changingStatusId === teacher.id;
                  return (
                    <tr key={teacher.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-sm font-bold text-violet-700">
                            {teacher.full_name?.charAt(0)?.toUpperCase() || "T"}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{teacher.full_name}</p>
                            <p className="mt-1 text-xs text-slate-500">{teacher.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm font-medium text-slate-700">{teacher.employee_code}</td>
                      <td className="px-5 py-4 text-sm text-slate-500">{teacher.mobile || "—"}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                          {teacher.status || "Unknown"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => { setEditingTeacher(teacher); setFormOpen(true); }}
                            disabled={changing || changingStatusId !== null}
                            title="Edit teacher"
                            aria-label={`Edit ${teacher.full_name}`}
                            className="rounded-lg p-2 text-indigo-600 transition hover:bg-indigo-50 disabled:opacity-40"
                          >
                            <Pencil size={17} />
                          </button>
                          <button
                            onClick={() => toggleTeacherStatus(teacher)}
                            disabled={changing || changingStatusId !== null}
                            title={isActive ? "Deactivate teacher" : "Activate teacher"}
                            className={`min-w-[100px] rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${isActive ? "bg-red-50 text-red-600 hover:bg-red-100" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}
                          >
                            {changing ? "Updating..." : isActive ? "Deactivate" : "Activate"}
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

        {!loading && !error && teachers.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
            Showing {filteredTeachers.length} of {total} teachers returned by the current request.
          </div>
        )}
      </section>

      {formOpen && (
        <TeacherForm
          initialTeacher={editingTeacher}
          onClose={() => setFormOpen(false)}
          onSaved={refreshAfterSave}
        />
      )}
    </div>
  );
}
