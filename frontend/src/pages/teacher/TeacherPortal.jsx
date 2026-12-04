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
import AssignedStudents from "./AssignedStudents";
import TeacherAssessments from "./TeacherAssessments";
import TeacherMarksEntry from "./TeacherMarksEntry";
import CampusChatbot from "../../components/CampusChatbot";

const teacherNavigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Profile", icon: UserRound },
  { name: "My Courses", icon: BookOpen },
  { name: "Assigned Students", icon: Users },
  { name: "Assessments", icon: ClipboardList },
  { name: "Marks Entry", icon: ChartNoAxesCombined },
];



export default function TeacherPortal({ user, onLogout }) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState("");

  async function fetchProfile() {
    setLoading(true);
    setError("");
    try {
      const data = await getTeacherProfile();
      setTeacher(data);
    } catch (err) {
      setError(err.message || "Failed to load teacher profile.");
    } finally {
      setLoading(false);
    }
  }

  async function fetchMyCourses() {
    setCoursesLoading(true);
    setCoursesError("");

    try {
      const token = sessionStorage.getItem("access_token");

      if (!token) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const response = await fetch(
        "http://127.0.0.1:8000/api/v1/teacher/courses/",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.detail || `Failed to load courses (${response.status}).`
        );
      }

      const data = await response.json();
      setCourses(Array.isArray(data) ? data : []);
    } catch (err) {
      setCoursesError(err.message || "Failed to load assigned courses.");
    } finally {
      setCoursesLoading(false);
    }
  }

  useEffect(() => {
    fetchProfile();
  }, []);

  const pendingModules = {
    "My Courses": {
      title: "My Assigned Courses",
      badge: "Module 1 & 2 Integration Pending",
      description: "Manage your teaching courses, credit loads, and curriculum details.",
      notice: "Course Management (Module 1) and Teacher-Course Assignments (Module 2) are currently being integrated. As soon as courses are assigned to you by an administrator, they will appear here.",
      features: [
        { label: "Assigned Course Catalog", desc: "View all courses and subject areas assigned to your profile." },
        { label: "Credit & Syllabus Details", desc: "Inspect academic credits, course codes, and descriptions." },
        { label: "Course Status", desc: "Track active and archived course terms." },
      ],
    },
    "Assigned Students": {
      title: "Students in Assigned Courses",
      badge: "Module 3 Integration Pending",
      description: "Inspect student rosters and academic enrollments across your active courses.",
      notice: "Student Enrollments (Module 3) is scheduled next. When students are enrolled in your assigned courses, you will be able to review their class list and contact details here.",
      features: [
        { label: "Class Rosters", desc: "Filter and view students enrolled in your specific subjects." },
        { label: "Enrollment Verification", desc: "Confirm active student participation and registration status." },
        { label: "Direct Student Identification", desc: "Access student codes and names for marking and attendance." },
      ],
    },
    Assessments: {
      title: "Course Assessments",
      badge: "Module 4 Integration Pending",
      description: "Design, schedule, and configure course evaluations and exams.",
      notice: "Assessments (Module 4) is scheduled next. Teachers assigned to courses will create tests, quizzes, and end-term exams with configured maximum marks here.",
      features: [
        { label: "Assessment Creation", desc: "Set up quizzes, midterms, assignments, and practicals for assigned courses." },
        { label: "Score Thresholds", desc: "Define total maximum marks and submission deadlines." },
        { label: "Course Authorization", desc: "Enforce course-specific teacher ownership for every assessment." },
      ],
    },
    // "Marks Entry": {
    //   title: "Marks & Evaluation Entry",
    //   badge: "Module 5 & 6 Integration Pending",
    //   description: "Enter student marks against maximum limits with automated validation.",
    //   notice: "Marks Entry (Module 5) and Grading Criteria (Module 6) are scheduled next. You will input marks for enrolled students, validate against maximums, and submit them for admin review.",
    //   features: [
    //     { label: "Direct Mark Entry", desc: "Safely record scores for students in your assigned courses." },
    //     { label: "Input Validation", desc: "Automatic bounds checking to prevent scores exceeding maximum marks." },
    //     { label: "Administrative Review", desc: "Stages marks for final administrator calculation and publication." },
    //   ],
    // },
  };

  const displayName = teacher?.full_name || user.email.split("@")[0];
  const initial = (teacher?.full_name || user.email || "T").charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50">
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[76px] items-center gap-3 border-b border-slate-100 px-6">
          <div className="rounded-xl bg-indigo-600 p-2.5 text-white">
            <GraduationCap size={24} />
          </div>
          <div>
            <h1 className="font-bold tracking-tight text-slate-900">CampusFlow</h1>
            <p className="text-[11px] text-slate-500">Teacher Portal</p>
          </div>
        </div>

        <div className="px-4 pt-7">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Teacher Workspace
          </p>
          <nav className="space-y-1">
            {teacherNavigation.map(({ name, icon: Icon }) => (
              <button
                key={name}
                onClick={() => {
                  setActivePage(name);
                  setMobileOpen(false);

                  if (name === "My Courses") {
                    fetchMyCourses();
                  }
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                  activePage === name
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon size={19} />
                {name}
                {activePage === name && (
                  <span className="ml-auto h-5 w-1 rounded-full bg-indigo-600" />
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto p-4">
          <div className="mb-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 p-4">
            <div className="flex items-center gap-2 text-indigo-900 font-semibold text-xs">
              <ShieldCheck size={16} className="text-indigo-600" />
              <span>Teacher Workspace</span>
            </div>
            <p className="mt-2 text-xs leading-5 text-indigo-700">
              Access your assigned classes, assessments, and marks securely.
            </p>
          </div>
          <button
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={19} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="min-h-screen lg:pl-64">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu size={22} />
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{activePage}</h2>
              <p className="hidden text-xs text-slate-500 sm:block">
                CampusFlow Teacher Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-sm font-bold text-indigo-700">
              {initial}
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-slate-800">{displayName}</p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 capitalize">
                  {teacher?.employee_code ? `Code: ${teacher.employee_code}` : "Teacher account"}
                </span>
                {teacher?.status === "active" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Active
                  </span>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-8">
          {activePage === "My Courses" && (
            <div className="max-w-6xl space-y-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    My Assigned Courses
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    View your assigned courses and course details.
                  </p>
                </div>
                <button
                  onClick={fetchMyCourses}
                  disabled={coursesLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw
                    size={16}
                    className={coursesLoading ? "animate-spin" : ""}
                  />
                  Refresh Courses
                </button>
              </div>

              {coursesError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <p>{coursesError}</p>
                  <button
                    onClick={fetchMyCourses}
                    className="mt-2 font-semibold underline"
                  >
                    Try again
                  </button>
                </div>
              )}

              {coursesLoading ? (
                <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-12">
                  <RefreshCw size={20} className="animate-spin text-indigo-600" />
                  <p className="text-sm text-slate-500">Loading your courses...</p>
                </div>
              ) : !coursesError && courses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                  <BookOpen size={40} className="mx-auto text-slate-400" />
                  <h3 className="mt-4 font-semibold text-slate-900">
                    No courses assigned yet
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    Courses assigned to your teacher account will appear here.
                  </p>
                </div>
              ) : (
                !coursesError && (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {courses.map((course) => (
                        <div
                          key={course.assignment_id}
                          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                              <BookOpen size={23} />
                            </div>
                            <span
                              className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                                course.status === "active"
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-slate-200 bg-slate-50 text-slate-600"
                              }`}
                            >
                              {course.status || "Unknown"}
                            </span>
                          </div>

                          <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-indigo-600">
                            {course.course_code || "Course code unavailable"}
                          </p>
                          <h3 className="mt-2 text-lg font-bold text-slate-900">
                            {course.course_name || "Untitled course"}
                          </h3>
                          <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500">
                            {course.description || "No course description available."}
                          </p>

                          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                            <span className="text-sm text-slate-500">Credits</span>
                            <span className="font-semibold text-slate-800">
                              {course.credits ?? "N/A"}
                            </span>
                          </div>
                          <p className="mt-3 text-xs text-slate-400">
                            Assigned: {course.assigned_at
                              ? new Date(course.assigned_at).toLocaleDateString()
                              : "N/A"}
                          </p>
                        </div>
                      ))}
                    </div>
                    <p className="text-sm text-slate-500">
                      Total assigned courses: {" "}
                      <span className="font-semibold text-slate-800">
                        {courses.length}
                      </span>
                    </p>
                  </>
                )
              )}
            </div>
          )}
          {activePage === "Dashboard" && (
            <>
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm text-slate-500">Welcome back</p>
                  <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Faculty Dashboard
                  </h1>
                  <p className="mt-2 text-sm text-slate-500">
                    Manage your assigned courses, enrolled students, assessments, and marks.
                  </p>
                </div>
                <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
                  <CalendarDays size={17} className="text-indigo-600" />
                  <span>Academic Semester 2026</span>
                </div>
              </div>

              {/* Profile Summary Card */}
              {loading ? (
                <div className="mb-8 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <RefreshCw size={20} className="animate-spin text-indigo-600" />
                  <p className="text-sm text-slate-500">Loading your faculty credentials...</p>
                </div>
              ) : error ? (
                <div className="mb-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
                  <div className="flex items-center justify-between">
                    <span>{error}</span>
                    <button
                      onClick={fetchProfile}
                      className="rounded-lg bg-red-100 px-3 py-1 font-semibold text-red-800 hover:bg-red-200"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              ) : teacher ? (
                <div className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white shadow-sm">
                          {initial}
                        </div>
                        <div>
                          <h2 className="text-lg font-bold text-slate-900">{teacher.full_name}</h2>
                          <p className="text-xs text-slate-500">
                            Employee Code: <span className="font-semibold text-slate-700">{teacher.employee_code}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 size={13} className="text-emerald-600" />
                          Faculty Account Active
                        </span>
                        <button
                          onClick={() => setActivePage("My Profile")}
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                        >
                          View Full Profile
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                    <div className="p-6">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Institutional Email</p>
                      <p className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-800">
                        <Mail size={16} className="text-slate-400" />
                        {teacher.email}
                      </p>
                    </div>
                    <div className="p-6">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Contact Number</p>
                      <p className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-800">
                        <Phone size={16} className="text-slate-400" />
                        {teacher.mobile || "Not specified"}
                      </p>
                    </div>
                    <div className="p-6">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Database Reference</p>
                      <p className="mt-2 text-sm font-medium text-slate-800">
                        Teacher ID #{teacher.id} <span className="text-slate-400 font-normal">(User #{teacher.user_id})</span>
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Notice Banner */}
              {/* <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <Clock3 className="mt-0.5 text-amber-600 shrink-0" size={19} />
                  <div>
                    <h3 className="text-sm font-semibold text-amber-900">Academic Workflow Integrations in Progress</h3>
                    <p className="mt-1 text-xs leading-5 text-amber-800">
                      Teacher login, authentication verification, and your personal profile are fully active. As administrators complete Course Management (Module 1), Teacher-Course Assignments (Module 2), Student Enrollments (Module 3), Assessments (Module 4), and Marks Entry (Module 5), each module will automatically activate with your real data.
                    </p>
                  </div>
                </div>
              </div> */}

              {/* Quick Actions Grid */}
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {[
                  {
                    title: "My Profile",
                    desc: "View your verified faculty credentials and contact information.",
                    icon: UserRound,
                    status: "Ready",
                    statusColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
                  },
                  {
                    title: "My Courses",
                    desc: "Review your assigned courses, syllabus, and credit requirements.",
                    icon: BookOpen,
                    status: "Module 1 & 2",
                    statusColor: "bg-amber-50 text-amber-700 border-amber-200",
                  },
                  {
                    title: "Assigned Students",
                    desc: "Access student rosters and enrollments for your assigned courses.",
                    icon: Users,
                    status: "Module 3",
                    statusColor: "bg-amber-50 text-amber-700 border-amber-200",
                  },
                  {
                    title: "Assessments",
                    desc: "View and create assessments for your assigned courses.",
                    icon: ClipboardList,
                    status: "Ready",
                    statusColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
                  },
                  {
                    title: "Marks Entry",
                    desc: "Enter student marks against maximum limits with automated validation.",
                    icon: ChartNoAxesCombined,
                    status: "Module 5",
                    statusColor: "bg-amber-50 text-amber-700 border-amber-200",
                  },
                ].map(({ title, desc, icon: Icon, status, statusColor }) => (
                  <button
                    key={title}
                    onClick={() => {
                      setActivePage(title);
                      if (title === "My Courses") {
                        fetchMyCourses();
                      }
                    }}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 text-left transition hover:border-indigo-300 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="inline-flex rounded-xl bg-indigo-50 p-3 text-indigo-600">
                        <Icon size={22} />
                      </div>
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusColor}`}>
                        {status}
                      </span>
                    </div>
                    <h3 className="font-semibold text-slate-900">{title}</h3>
                    <p className="mt-2 text-xs leading-5 text-slate-500">{desc}</p>
                    <span className="mt-auto pt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600">
                      Open section <ArrowRight size={14} />
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {activePage === "My Profile" && (
            <div className="max-w-4xl space-y-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Faculty Profile
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Your institutional record and system credentials.
                  </p>
                </div>
                <button
                  onClick={fetchProfile}
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw size={16} className={loading ? "animate-spin text-indigo-600" : "text-slate-500"} />
                  Refresh
                </button>
              </div>

              {loading ? (
                <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
                  <div className="flex items-center gap-3 text-sm text-slate-500">
                    <RefreshCw size={20} className="animate-spin text-indigo-600" />
                    Loading profile from CampusFlow...
                  </div>
                </div>
              ) : error ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
                  <div className="flex items-start gap-3">
                    <AlertCircle size={20} className="text-red-600 shrink-0" />
                    <div className="space-y-2">
                      <p className="font-semibold">Failed to load profile</p>
                      <p>{error}</p>
                      <button
                        onClick={fetchProfile}
                        className="rounded-lg bg-red-100 px-3 py-1 font-semibold text-red-800 hover:bg-red-200"
                      >
                        Try Again
                      </button>
                    </div>
                  </div>
                </div>
              ) : teacher ? (
                <div className="space-y-6">
                  {/* Primary Info Card */}
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 bg-gradient-to-r from-indigo-50/50 via-white to-slate-50/50 p-6">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-4">
                          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-2xl font-bold text-white shadow-md">
                            {initial}
                          </div>
                          <div>
                            <h2 className="text-xl font-bold text-slate-900">{teacher.full_name}</h2>
                            <p className="text-sm text-slate-500">
                              Employee Code: <span className="font-semibold text-indigo-600">{teacher.employee_code}</span>
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 size={14} className="text-emerald-600" />
                          Account {teacher.status.toUpperCase()}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-2 md:divide-x md:divide-y-0">
                      <div className="p-6 space-y-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Contact & Identity Information
                        </h3>
                        <div>
                          <p className="text-xs text-slate-400">Institutional Email</p>
                          <p className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-800">
                            <Mail size={16} className="text-slate-400" />
                            {teacher.email}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">Mobile Phone</p>
                          <p className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-800">
                            <Phone size={16} className="text-slate-400" />
                            {teacher.mobile || "Not specified in record"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">Employee Identification Code</p>
                          <p className="mt-1 text-sm font-mono font-medium text-slate-800">
                            {teacher.employee_code}
                          </p>
                        </div>
                      </div>

                      <div className="p-6 space-y-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          System & Security Information
                        </h3>
                        {/* <div>
                          <p className="text-xs text-slate-400">Database Record Identifiers</p>
                          <p className="mt-1 text-sm font-medium text-slate-800">
                            Teacher Primary Key #{teacher.id} · Linked User #{teacher.user_id}
                          </p>
                        </div> */}
                        <div>
                          <p className="text-xs text-slate-400">Account Role & Privileges</p>
                          <p className="mt-1 text-sm font-medium text-slate-800 capitalize">
                            Faculty  (Role-restricted access)
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">Profile Registered</p>
                          <p className="mt-1 text-sm font-medium text-slate-800">
                            {new Date(teacher.created_at).toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            })}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Administrative Note */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-start gap-3">
                      <ShieldCheck size={20} className="text-indigo-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900">Security & Profile Updates</h4>
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          Teacher profile fields, employee codes, and login synchronization are managed under administrative governance. To request modifications to your registered details or email address, contact the CampusFlow administrator.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {activePage === "Assigned Students" && (
            <AssignedStudents />
          )}

          {activePage === "Marks Entry" && <TeacherMarksEntry />}

          {activePage === "Assessments" && (
            <TeacherAssessments />
          )}

          {pendingModules[activePage] &&
            activePage !== "My Courses" &&
            activePage !== "Assigned Students" &&
            activePage !== "Assessments" && (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {pendingModules[activePage].title}
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          {pendingModules[activePage].description}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 font-semibold text-slate-900">
          Module Capabilities
        </h3>

        <div className="grid gap-4 sm:grid-cols-3">
          {pendingModules[activePage].features.map(({ label, desc }) => (
            <div
              key={label}
              className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
            >
              <h4 className="text-xs font-bold text-slate-800">
                {label}
              </h4>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )}

          <footer className="mt-10 border-t border-slate-200 py-6 text-xs text-slate-400">
            © 2026 CampusFlow · Teacher Portal
          </footer>
        </main>
      </div>

      <CampusChatbot
        role="teacher"
        currentPage={activePage}
        allowedPages={teacherNavigation.map((item) => item.name)}
        onNavigate={setActivePage}
      />
    </div>
  );
}