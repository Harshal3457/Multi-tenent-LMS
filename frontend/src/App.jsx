import { useEffect, useState } from "react";
import { GraduationCap, RefreshCw } from "lucide-react";

import LoginPage from "./pages/auth/LoginPage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import TeacherPortal from "./pages/teacher/TeacherPortal";
import StudentPortal from "./pages/student/StudentPortal";

export default function App() {
  const [authenticated, setAuthenticated] = useState(
    () => Boolean(sessionStorage.getItem("access_token"))
  );

  const [currentUser, setCurrentUser] = useState(null);

  const [checkingSession, setCheckingSession] = useState(
    () => Boolean(sessionStorage.getItem("access_token"))
  );

  const [sessionError, setSessionError] = useState("");

  async function loadCurrentUser() {
    const token = sessionStorage.getItem("access_token");

    if (!token) {
      setAuthenticated(false);
      setCurrentUser(null);
      setCheckingSession(false);
      return;
    }

    setCheckingSession(true);
    setSessionError("");

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/v1/auth/me",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        sessionStorage.removeItem("access_token");
        setAuthenticated(false);
        setCurrentUser(null);

        setSessionError(
          response.status === 401
            ? "Your session has expired. Please sign in again."
            : data.detail || "Unable to verify your account."
        );

        return;
      }

      if (!["admin", "student", "teacher"].includes(data.role)) {
        sessionStorage.removeItem("access_token");
        setAuthenticated(false);
        setCurrentUser(null);
        setSessionError("Your account has an unsupported role.");
        return;
      }

      setCurrentUser(data);
      setAuthenticated(true);
    } catch {
      setSessionError(
        "Cannot connect to FastAPI. Check that the backend is running."
      );

      setAuthenticated(false);
      setCurrentUser(null);
    } finally {
      setCheckingSession(false);
    }
  }

  useEffect(() => {
    if (sessionStorage.getItem("access_token")) {
      loadCurrentUser();
    } else {
      setCheckingSession(false);
    }
  }, []);

  function handleLogout() {
    sessionStorage.removeItem("access_token");
    setAuthenticated(false);
    setCurrentUser(null);
    setSessionError("");
  }


  // important checks 
  
  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-5 text-sm text-slate-600 shadow-sm">
          <RefreshCw
            size={18}
            className="animate-spin text-indigo-600"
          />
          Verifying your session...
        </div>
      </main>
    );
  }

  if (!authenticated || !currentUser) {
    return (
      <>
        {sessionError && (
          <div
            role="alert"
            className="fixed inset-x-4 top-4 z-[100] mx-auto max-w-lg rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
          >
            {sessionError}
          </div>
        )}

        <LoginPage onLogin={loadCurrentUser} />
      </>
    );
  }

  if (currentUser.role === "admin") {
    return <AdminDashboard onLogout={handleLogout} />;
  }

  if (currentUser.role === "teacher") {
    return (
      <TeacherPortal
        user={currentUser}
        onLogout={handleLogout}
      />
    );
  }

  if (currentUser.role === "student") {
    return (
      <StudentPortal
        user={currentUser}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <section className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <GraduationCap
          className="mx-auto text-indigo-600"
          size={36}
        />

        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Unsupported Role
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Your account does not have access to a portal.
        </p>

        <button
          onClick={handleLogout}
          className="mt-6 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Sign out
        </button>
      </section>
    </main>
  );
}