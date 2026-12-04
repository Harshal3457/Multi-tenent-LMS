import { useEffect, useState } from "react";

import {
  GraduationCap,
  LogOut,
  Menu,
  X,
} from "lucide-react";

import { getMyStudentProfile } from "../../services/studentService";

import DashboardContent from "./components/DashboardContent";
import StudentProfile from "./components/StudentProfile";
import StudentSection from "./components/StudentSection";
import { studentNavigation } from "./studentNavigation";
import CampusChatbot from "../../components/CampusChatbot";

export default function StudentPortal({ user, onLogout }) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [studentProfile, setStudentProfile] = useState(null);
  const [profileError, setProfileError] = useState("");
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadStudentProfile() {
      try {
        const profile = await getMyStudentProfile();

        if (!cancelled) {
          setStudentProfile(profile);
          setProfileError("");
        }
      } catch (error) {
        if (!cancelled) {
          setProfileError(
            error.message || "Unable to load your student profile."
          );
        }
      } finally {
        if (!cancelled) {
          setProfileLoading(false);
        }
      }
    }

    loadStudentProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const currentUser = {
    ...user,
    ...(studentProfile || {}),
    user_id: user?.id || studentProfile?.user_id,
  };

  const navigateTo = (page) => {
    setActivePage(page);
    setMobileOpen(false);
  };

  const renderPage = () => {
    switch (activePage) {
      case "Dashboard":
        return (
          <DashboardContent
            user={currentUser}
            onNavigate={navigateTo}
          />
        );

      case "My Profile":
        return (
          <StudentProfile
            user={currentUser}
            profileError={profileError}
            profileLoading={profileLoading}
          />
        );

      case "My Courses":
      case "Assessments":
      case "My Results":
        return <StudentSection page={activePage} />;

      default:
        return (
          <DashboardContent
            user={currentUser}
            onNavigate={navigateTo}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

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
            <h1 className="font-bold tracking-tight text-slate-900">
              CampusFlow
            </h1>
            <p className="text-[11px] text-slate-500">
              Student Portal
            </p>
          </div>
        </div>

        <div className="px-4 pt-7">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
            My workspace
          </p>

          <nav className="space-y-1">
            {studentNavigation.map(({ name, icon: Icon }) => (
              <button
                key={name}
                type="button"
                onClick={() => navigateTo(name)}
                aria-current={
                  activePage === name ? "page" : undefined
                }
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
          <div className="mb-4 rounded-2xl bg-indigo-50 p-4">
            <p className="text-sm font-semibold text-indigo-900">
              Your learning space
            </p>

            <p className="mt-2 text-xs leading-5 text-indigo-700">
              Explore your courses, prepare for assessments, and
              review your published results.
            </p>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={19} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {activePage}
              </h2>

              <p className="hidden text-xs text-slate-500 sm:block">
                CampusFlow Student Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-sm font-bold text-indigo-700">
              {(currentUser?.full_name || currentUser?.email || "S")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="hidden sm:block">
              <p className="max-w-48 truncate text-sm font-semibold text-slate-800">
                {currentUser?.full_name || currentUser?.email || "Student"}
              </p>

              <p className="text-xs capitalize text-slate-500">
                {currentUser?.role || "student"} account
              </p>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-8">
          {renderPage()}

          <footer className="mt-10 border-t border-slate-200 py-6 text-xs text-slate-400">
            © 2026 CampusFlow · Student Portal
          </footer>
        </main>
      </div>

      <CampusChatbot
        role="student"
        currentPage={activePage}
        allowedPages={studentNavigation.map((item) => item.name)}
        onNavigate={navigateTo}
      />
    </div>
  );
}