import { useEffect, useState } from "react";
import {
  GraduationCap, LayoutDashboard, Users, UserRound, BookOpen, ClipboardList,
  ChartNoAxesCombined, Settings, LogOut, Bell, Search, Menu, X, ArrowRight,
  ArrowUpRight, CalendarDays, ShieldCheck, CircleHelp, ChevronDown, Clock3,
  RefreshCw, Plus, Pencil, UserPlus, Mail, Phone, CheckCircle2, AlertCircle,
} from "lucide-react";
import CampusChatbot from "../../components/CampusChatbot";

export default function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/v1/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.detail || "Unable to sign in.");
        return;
      }

      sessionStorage.setItem("access_token", data.access_token);
      onLogin();
    } catch {
      setError(
        "Cannot connect to FastAPI. Check that the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-14 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-indigo-600/30 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="rounded-xl bg-indigo-600 p-3">
            <GraduationCap size={27} />
          </div>
          <div>
            <h1 className="text-lg font-bold">CampusFlow</h1>
            <p className="text-xs text-slate-400">
              Student Management System
            </p>
          </div>
        </div>

        <div className="relative max-w-xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-400">
            Campus administration
          </p>
          <h2 className="mt-6 text-5xl font-bold leading-tight">
            Everything your campus needs,
            <span className="block text-indigo-400">in one place.</span>
          </h2>
          <p className="mt-6 max-w-md leading-7 text-slate-400">
            Manage students, teachers, courses, assessments, and results
            through one connected workspace.
          </p>
        </div>

        <p className="relative text-xs text-slate-500">
          © 2026 CampusFlow
        </p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-6 py-12">
        <form onSubmit={handleLogin} className="w-full max-w-md">
          <div className="mb-8 inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700">
            <ShieldCheck size={16} />
            SECURE CAMPUS PORTAL
          </div>

          <h2 className="text-3xl font-bold text-slate-900">
            Welcome back
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            Sign in to continue to your campus workspace.
          </p>

          <label
            htmlFor="login-email"
            className="mb-2 mt-8 block text-sm font-semibold text-slate-700"
          >
            Email address
          </label>

          <input
            id="login-email"
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="uesr@yourcampus.com"
            className="w-full rounded-xl border border-slate-200 px-4 py-3.5 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
          />

          <div className="mb-2 mt-5 flex justify-between">
            <label
              htmlFor="login-password"
              className="text-sm font-semibold text-slate-700"
            >
              Password
            </label>
          </div>

          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-200 px-4 py-3.5 pr-20 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
            />

            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-500"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in to dashboard"}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>
      </section>

      <CampusChatbot role="guest" currentPage="Login" allowedPages={[]} />
    </main>
  );
}
