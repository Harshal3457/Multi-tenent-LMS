import { useEffect, useState } from "react";
import {
  GraduationCap, LayoutDashboard, Users, UserRound, BookOpen, ClipboardList,
  ChartNoAxesCombined, Settings, LogOut, Bell, Search, Menu, X, ArrowRight,
  ArrowUpRight, CalendarDays, ShieldCheck, CircleHelp, ChevronDown, Clock3,
  RefreshCw, Plus, Pencil, UserPlus, Mail, Phone, CheckCircle2, AlertCircle,BookOpenCheck,
UserCheck, FileSpreadsheet,
} from "lucide-react";
import { getStudents } from "../../services/studentService";
import { getTeachers } from "../../services/teacherService";
import { getCourses } from "../../services/courseService";
import StudentsPage from "./StudentsPage";
import TeachersPage from "./TeachersPage";
import CoursesPage from "./CoursesPage";
import EnrollmentsPage from "./EnrollmentsPage";
import AssessmentsPage from "./AssessmentsPage";
import MarksPage from "./MarksPage";
import ReportsPage from "./ReportsPage";
import CourseAssignmentForm from "../../components/CourseAssignmentForm";
import CampusChatbot from "../../components/CampusChatbot";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Students", icon: Users },
  { name: "Teachers", icon: UserRound },
  { name: "Courses", icon: BookOpen },
  { name: "Course Assignments", icon: BookOpenCheck },
  { name: "Enrollment Students", icon: UserPlus },
  { name: "Assessments", icon: ClipboardList },
  { name: "Marks", icon: CheckCircle2 },
  // { name: "Results", icon: ChartNoAxesCombined },
  { name: "Reports", icon: FileSpreadsheet },
];

const pageDetails = {
  Teachers: {
    icon: UserRound,
    description: "Manage teacher accounts and course assignments.",
    tasks: ["Create teacher accounts", "View teacher records", "Assign courses"],
  },
  Courses: {
    icon: BookOpen,
    description: "Organize courses, credits, and teaching assignments.",
    tasks: ["Create courses", "View course records", "Assign teachers"],
  },
  Assessments: {
    icon: ClipboardList,
    description: "Create assessments and manage marks.",
    tasks: ["Create assessments", "Enter marks", "Review assessment records"],
  },
  Results: {
    icon: ChartNoAxesCombined,
    description: "Review, publish, and report student results.",
    tasks: ["Review results", "Publish results", "Generate reports"],
  },
  Reports: {
    icon: FileSpreadsheet,
    description: "Download recorded student assessment marks as Excel reports.",
    tasks: ["Export marks to Excel", "Review student and assessment details"],
  },
  Settings: {
    icon: Settings,
    description: "Manage your campus workspace settings.",
    tasks: ["Review application settings", "Configure preferences"],
  },
};


function Sidebar({
  activePage,
  setActivePage,
  onLogout,
  mobileOpen,
  setMobileOpen,
}) {
  return (
    <>
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-600 p-2.5 text-white">
              <GraduationCap size={24} />
            </div>
            <div>
              <h1 className="font-bold tracking-tight text-slate-900">
                CampusFlow
              </h1>
              <p className="text-[11px] text-slate-500">
                Management System
              </p>
            </div>
          </div>

          <button
            onClick={() => setMobileOpen(false)}
            className="text-slate-500 lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

       <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-7 pb-4">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map(({ name, icon: Icon }) => (
              <button
                key={name}
                onClick={() => {
                  setActivePage(name);
                  setMobileOpen(false);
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
          {/* <div className="mb-4 rounded-2xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-slate-700">
              <CircleHelp size={18} />
              <span className="text-sm font-semibold">
                Need assistance?
              </span>
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">
              Your campus management workspace.
            </p>
          </div> */}

          <button
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={19} />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}

function DashboardHome({ setActivePage, studentCount, teacherCount, courseCount }) {
  const [dashboardStats, setDashboardStats] = useState({
  students: studentCount ?? null,
  teachers: null,
  courses: null,
  loading: true,
  error: "",
});

  useEffect(() => {
    let cancelled = false;

    async function loadDashboardStats() {
      try {
        const [studentsData, teachersData, coursesData] = await Promise.all([
          getStudents({ skip: 0, limit: 1 }),
          getTeachers({ skip: 0, limit: 1 }),
          getCourses({ skip: 0, limit: 1 }),
          ]);

          if (!cancelled) {
          setDashboardStats({
            students: studentsData.total ?? 0,
            teachers: teachersData.total ?? 0,
            courses: coursesData.total ?? 0,
            loading: false,
            error: "",
          });
          }
      } catch (error) {
        if (!cancelled) {
          setDashboardStats((previous) => ({
            ...previous,
            loading: false,
            error: error.message || "Unable to load dashboard statistics.",
          }));
        }
      }
    }

    loadDashboardStats();

    return () => {
      cancelled = true;
    };
  }, []);

  const stats = [
    {
      title: "Total Students",
      value: dashboardStats.loading
        ? "..."
        : dashboardStats.students ?? "—",
      description: "From student records",
      icon: Users,
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Total Teachers",
      value: dashboardStats.loading
        ? "..."
        : dashboardStats.teachers ?? "—",
      description: "From teacher records",
      icon: UserRound,
      color: "bg-violet-50 text-violet-600",
    },
    
    {
  title: "Total Courses",
  value: dashboardStats.loading
    ? "..."
    : dashboardStats.courses ?? "—",
  description: "From course records",
  icon: BookOpen,
  color: "bg-amber-50 text-amber-600",
},
    // {
    // //   title: "Total Courses",
    // //   value: courseCount ?? "—",
    // //   description: courseCount === null ? "Open Courses to load course totals" : "From course records",
    // //   icon: BookOpen,
    // //   color: "bg-amber-50 text-amber-600",
    // // },
    {
      title: "Published Results",
      value: "—",
      description: "Results API integration pending",
      icon: ChartNoAxesCombined,
      color: "bg-emerald-50 text-emerald-600",
    },
  ];

  const actions = [
    {
      title: "Add a student",
      description: "Register a student and create their account.",
      icon: Users,
      color: "bg-blue-50 text-blue-600",
      page: "Students",
    },
    {
      title: "Manage teachers",
      description: "Create and manage teacher accounts.",
      icon: UserRound,
      color: "bg-violet-50 text-violet-600",
      page: "Teachers",
    },
    {
      title: "Create a course",
      description: "Organize your campus courses.",
      icon: BookOpen,
      color: "bg-amber-50 text-amber-600",
      page: "Courses",
    },
  ];

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-4">
        {stats.map(({ title, value, description, icon: Icon, color }) => (
          <article
            key={title}
            className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <div className={`rounded-xl p-3 ${color}`}>
                <Icon size={21} />
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {["Total Students", "Total Teachers"].includes(title) ? "Live data" : "Pending"}
              </span>
            </div>
            <p className="mt-5 text-sm font-medium text-slate-500">{title}</p>
            <h3 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              {value}
            </h3>
            <p className="mt-2 text-xs text-slate-400">{description}</p>
          </article>
        ))}
      </div>

      <div className="mt-7 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900">Quick actions</h3>
              <p className="mt-1 text-sm text-slate-500">
                Common administrative tasks.
              </p>
            </div>
            <ArrowUpRight size={20} className="text-indigo-500" />
          </div>

          <div className="mt-5 space-y-3">
            {actions.map(({ title, description, icon: Icon, color, page }) => (
              <button
                key={title}
                onClick={() => setActivePage(page)}
                className="flex w-full items-center gap-4 rounded-xl border border-slate-100 p-4 text-left transition hover:border-indigo-200 hover:bg-indigo-50/30"
              >
                <div className={`rounded-xl p-3 ${color}`}>
                  <Icon size={21} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800">
                    {title}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {description}
                  </p>
                </div>
                <ArrowUpRight size={18} className="text-slate-400" />
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="font-bold text-slate-900">System status</h3>
          <div className="mt-6 space-y-5">
            {[
              ["Authentication", "JWT login implemented", true],
              ["Database", "PostgreSQL configured", true],
              ["Student module", "Student API connected", true],
              ["Other modules", "Integration pending", false],
            ].map(([label, value, ready]) => (
              <div key={label} className="flex items-start gap-3">
                <span
                  className={`mt-1.5 h-2 w-2 rounded-full ${
                    ready ? "bg-emerald-500" : "bg-amber-400"
                  }`}
                />
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    {label}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

function PlaceholderPage({ page }) {
  const details = pageDetails[page] || pageDetails.Teachers;
  const Icon = details.icon;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-12">
      <div className="mx-auto max-w-lg text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <Icon size={30} />
        </div>

        <h3 className="mt-6 text-2xl font-bold text-slate-900">{page}</h3>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          {details.description}
        </p>

        <div className="mt-8 space-y-3 text-left">
          {details.tasks.map((task) => (
            <div
              key={task}
              className="flex items-center gap-3 rounded-xl border border-slate-100 p-4"
            >
              <span className="h-2 w-2 rounded-full bg-indigo-500" />
              <span className="text-sm text-slate-700">{task}</span>
            </div>
          ))}
        </div>

        <div className="mt-8 inline-flex items-center gap-2 rounded-lg bg-amber-50 px-4 py-2 text-xs font-medium text-amber-700">
          <Clock3 size={15} />
          Module integration pending
        </div>
      </div>
    </section>
  );
}


export default function AdminDashboard({ onLogout }) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [studentCount, setStudentCount] = useState(null);
  const [teacherCount, setTeacherCount] = useState(null);
  const [courseCount, setCourseCount] = useState(null);

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        onLogout={onLogout}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <div className="min-h-screen lg:pl-64">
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
              <h2 className="text-lg font-bold text-slate-900">
                {activePage}
              </h2>
              <p className="hidden text-xs text-slate-500 sm:block">
                Student Management System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 md:flex">
              <Search size={16} className="text-slate-400" />
              <span className="text-xs text-slate-400">
                Search coming soon
              </span>
            </div>

            <button
              aria-label="Notifications"
              title="Notifications"
              className="relative rounded-xl p-2.5 text-slate-500 hover:bg-slate-100"
            >
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-indigo-500" />
            </button>

            <div className="flex items-center gap-2 border-l border-slate-200 pl-3 sm:pl-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-sm font-bold text-indigo-700">
                A
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-slate-800">
                  Administrator
                </p>
                <p className="text-xs text-slate-500">Admin account</p>
              </div>
              <ChevronDown size={16} className="hidden text-slate-400 sm:block" />
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-8">
          {activePage === "Dashboard" && (
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm text-slate-500">
                  Welcome to your workspace
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Campus overview
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                  Manage your institution from one central dashboard.
                </p>
              </div>

              <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
                <CalendarDays size={17} className="text-indigo-600" />
                Academic workspace
              </div>
            </div>
          )}

          {activePage === "Dashboard" ? (
            <DashboardHome
              setActivePage={setActivePage}
              studentCount={studentCount ?? "—"}
              teacherCount={teacherCount ?? "—"}
              courseCount={courseCount}
            />
          ) : activePage === "Students" ? (
            <StudentsPage onCountChange={setStudentCount} />
          ) : activePage === "Teachers" ? (
            <TeachersPage onCountChange={setTeacherCount} />
          ) : activePage === "Courses" ? (
            <CoursesPage onCountChange={setCourseCount} />
          ) : activePage === "Enrollment Students" ? (
            <EnrollmentsPage />
          ) : activePage === "Assessments" ? (
            <AssessmentsPage />
          ) : activePage === "Marks" ? (
            <MarksPage />
          ) : activePage === "Reports" ? (
            <ReportsPage />
          ) : activePage === "Course Assignments" ? (
            <CourseAssignmentForm />
          ) : (
            <PlaceholderPage page={activePage} />
          )}

          <footer className="mt-10 flex flex-col justify-between gap-2 border-t border-slate-200 py-6 text-xs text-slate-400 sm:flex-row">
            <p>© 2026 CampusFlow · Student Management System</p>
            <p>Built for connected campus management</p>
          </footer>
        </main>
      </div>

      <CampusChatbot
        role="admin"
        currentPage={activePage}
        allowedPages={navigation.map((item) => item.name)}
        onNavigate={setActivePage}
      />
    </div>
  );
}