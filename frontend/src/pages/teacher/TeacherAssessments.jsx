  import { useEffect, useState } from "react";
  import {
    ClipboardList,
    RefreshCw,
    Plus,
    BookOpen,
    CalendarDays,
    Award,
    AlertCircle,
    X,
    Search,
  } from "lucide-react";

  import {
    getAssessments,
    createAssessment,
  } from "../../services/assessmentService";

  const API_URL = "http://127.0.0.1:8000/api/v1";

  function formatDate(value) {
    if (!value) return "Date unavailable";
    return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function TeacherAssessmentModal({ courses, onClose, onSaved }) {
    const [courseId, setCourseId] = useState(
      courses.length > 0 ? String(courses[0].course_id) : ""
    );
    const [assessmentName, setAssessmentName] = useState("");
    const [assessmentType, setAssessmentType] = useState("Internal");
    const [maxMarks, setMaxMarks] = useState("100");
    const [assessmentDate, setAssessmentDate] = useState(
      new Date().toISOString().slice(0, 10)
    );
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    async function submit(event) {
      event.preventDefault();
      setSaving(true);
      setError("");

      try {
        await createAssessment({
          course_id: Number(courseId),
          assessment_name: assessmentName.trim(),
          assessment_type: assessmentType.trim(),
          max_marks: Number(maxMarks),
          assessment_date: assessmentDate,
        });

        await onSaved();
        onClose();
      } catch (err) {
        setError(err.message || "Failed to create assessment.");
      } finally {
        setSaving(false);
      }
    }

    const inputClass =
      "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10";

    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
        <form
          onSubmit={submit}
          className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-slate-100 p-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Create Course Assessment
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Create an evaluation for your assigned courses.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <X size={20} />
            </button>
          </div>

          <div className="space-y-4 p-6">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Assigned Course <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className={inputClass}
              >
                {courses.map((c) => (
                  <option key={c.course_id} value={c.course_id}>
                    {c.course_code} — {c.course_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Assessment Name <span className="text-red-500">*</span>
              </label>
              <input
                required
                minLength={2}
                maxLength={150}
                value={assessmentName}
                onChange={(e) => setAssessmentName(e.target.value)}
                placeholder="e.g. Midterm Practical Exam"
                className={inputClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Assessment Type <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={assessmentType}
                  onChange={(e) => setAssessmentType(e.target.value)}
                  className={inputClass}
                >
                  <option value="Internal">Internal</option>
                  <option value="Assignment">Assignment</option>
                  <option value="Quiz">Quiz</option>
                  <option value="Practical">Practical</option>
                  <option value="Project">Project</option>
                  <option value="Final">Final</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Maximum Marks <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max="1000"
                  step="0.01"
                  value={maxMarks}
                  onChange={(e) => setMaxMarks(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Assessment Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={assessmentDate}
                onChange={(e) => setAssessmentDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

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
              disabled={saving || courses.length === 0}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Create Assessment"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  export default function TeacherAssessments() {
    const [courses, setCourses] = useState([]);
    const [selectedCourse, setSelectedCourse] = useState("");
    const [assessments, setAssessments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [notice, setNotice] = useState("");

    async function loadAssignedCourses() {
      const token = sessionStorage.getItem("access_token");
      if (!token) return [];

      const response = await fetch(`${API_URL}/teacher/courses/`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Unable to load assigned courses.");
      }

      const data = await response.json();
      return Array.isArray(data) ? data : [];
    }

    async function loadData(filterCourseId = selectedCourse) {
      setLoading(true);
      setError("");

      try {
        const assigned = await loadAssignedCourses();
        setCourses(assigned);

        const res = await getAssessments({
          courseId: filterCourseId ? Number(filterCourseId) : undefined,
          skip: 0,
          limit: 100,
        });

        setAssessments(res.assessments || []);
      } catch (err) {
        setError(err.message || "Failed to load assessments.");
      } finally {
        setLoading(false);
      }
    }

    useEffect(() => {
      loadData();
    }, [selectedCourse]);

    function handleSaved() {
      setNotice("Assessment created successfully.");
      window.setTimeout(() => setNotice(""), 3500);
      loadData(selectedCourse);
    }

    const today = new Date().toISOString().slice(0, 10);
    const filtered = assessments.filter((a) => {
      const term = search.trim().toLowerCase();
      const cName = a.course?.course_name || "";
      const cCode = a.course?.course_code || "";
      return (
        !term ||
        a.assessment_name.toLowerCase().includes(term) ||
        a.assessment_type.toLowerCase().includes(term) ||
        cName.toLowerCase().includes(term) ||
        cCode.toLowerCase().includes(term)
      );
    });

    const upcomingCount = assessments.filter(
      (a) => a.assessment_date >= today
    ).length;

    return (
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Course Assessments
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage evaluations for your assigned subjects.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => loadData(selectedCourse)}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>

            {courses.length > 0 && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                <Plus size={18} />
                Create Assessment
              </button>
            )}
          </div>
        </div>

        {notice && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
          >
            {notice}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Summary Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Assessments
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {loading ? "…" : assessments.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              In your assigned courses
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Upcoming Evaluations
            </p>
            <p className="mt-2 text-3xl font-bold text-indigo-600">
              {loading ? "…" : upcomingCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Scheduled for future dates
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Assigned Courses
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {courses.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Active teaching subjects
            </p>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search assessments..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div className="sm:w-64">
              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              >
                <option value="">All Assigned Courses ({courses.length})</option>
                {courses.map((c) => (
                  <option key={c.course_id} value={c.course_id}>
                    {c.course_code} — {c.course_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <span className="text-xs font-medium text-slate-500">
            Showing {filtered.length} assessment(s)
          </span>
        </div>

        {/* Assessments Content */}
        {loading ? (
          <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-16">
            <RefreshCw size={22} className="animate-spin text-indigo-600" />
            <p className="text-sm font-medium text-slate-600">
              Loading assessments...
            </p>
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
            <BookOpen size={42} className="mx-auto text-slate-300" />
            <h3 className="mt-4 text-base font-semibold text-slate-800">
              No assigned courses yet
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Assessments will appear here once an administrator assigns courses to your account.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
            <ClipboardList size={42} className="mx-auto text-slate-300" />
            <h3 className="mt-4 text-base font-semibold text-slate-800">
              {search ? "No matching assessments" : "No assessments found"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {search
                ? "Try adjusting your search terms or course filter."
                : "No evaluations have been scheduled for this course yet."}
            </p>
            {!search && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus size={16} />
                Create First Assessment
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => {
              const courseName =
                item.course?.course_name || `Course #${item.course_id}`;
              const courseCode = item.course?.course_code || `C-${item.course_id}`;
              const isUpcoming = item.assessment_date >= today;

              return (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="flex items-center justify-between bg-gradient-to-r from-indigo-700 to-violet-600 p-4 text-white">
                    <div className="flex items-center gap-2">
                      <div className="rounded-lg bg-white/15 p-2">
                        <ClipboardList size={20} />
                      </div>
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-100">
                        {item.assessment_type}
                      </span>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        isUpcoming
                          ? "bg-emerald-400/20 text-emerald-100 border border-emerald-400/30"
                          : "bg-white/15 text-slate-200"
                      }`}
                    >
                      {isUpcoming ? "Upcoming" : "Concluded"}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <span className="w-fit rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
                      {courseCode} · {courseName}
                    </span>

                    <h3
                      className="mt-3 text-lg font-bold text-slate-900"
                      title={item.assessment_name}
                    >
                      {item.assessment_name}
                    </h3>

                    <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs">
                      <span className="text-slate-500 font-medium">
                        Maximum Score
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-indigo-700">
                        <Award size={15} className="text-amber-500" />
                        {Number(item.max_marks)} Marks
                      </span>
                    </div>

                    <div className="mt-auto pt-4">
                      <div className="flex items-center gap-3 border-t border-slate-100 pt-4">
                        <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
                          <CalendarDays size={18} />
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Evaluation date</p>
                          <p className="mt-0.5 text-sm font-medium text-slate-800">
                            {formatDate(item.assessment_date)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                        <span>Assessment #{item.id}</span>
                        <span>Course #{item.course_id}</span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {modalOpen && (
          <TeacherAssessmentModal
            courses={courses}
            onClose={() => setModalOpen(false)}
            onSaved={handleSaved}
          />
        )}
      </section>
    );
  }
