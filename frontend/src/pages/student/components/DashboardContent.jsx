import {
  GraduationCap,
  BookOpen,
  ClipboardList,
  ChartNoAxesCombined,
  ArrowRight,
  CalendarDays,
  Clock3,
  Trophy,
  UserCircle,
  Mail,
} from "lucide-react";

export default function DashboardContent({
  user,
  onNavigate,
}) {
  const firstName =
    user?.full_name?.trim()?.split(/\s+/)[0] ||
    user?.name?.trim()?.split(/\s+/)[0] ||
    "Student";

  const cards = [
    {
      title: "My Courses",
      description: "View your enrolled courses and course details.",
      icon: BookOpen,
      action: "Explore courses",
      page: "My Courses",
      iconStyle: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Assessments",
      description: "Check your assessment schedules and deadlines.",
      icon: ClipboardList,
      action: "View assessments",
      page: "Assessments",
      iconStyle: "bg-amber-50 text-amber-600",
    },
    {
      title: "My Results",
      description: "Review your published marks and academic progress.",
      icon: ChartNoAxesCombined,
      action: "View results",
      page: "My Results",
      iconStyle: "bg-emerald-50 text-emerald-600",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 p-6 text-white shadow-sm sm:p-9">
        <div className="relative z-10 max-w-2xl">
          <p className="text-sm font-medium text-indigo-100">
            YOUR LEARNING SPACE
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Welcome back, {firstName}!
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
            Stay organized, explore your courses, prepare for
            assessments, and keep track of your academic progress.
          </p>

          <button
            onClick={() => onNavigate("My Courses")}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
          >
            Explore my courses
            <ArrowRight size={17} />
          </button>
        </div>

        <GraduationCap
          size={190}
          strokeWidth={0.8}
          className="absolute -bottom-12 -right-5 hidden text-white/10 sm:block"
        />
      </section>

      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-slate-900">
            Your learning overview
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Quick access to everything you need.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map(
            ({
              title,
              description,
              icon: Icon,
              action,
              page,
              iconStyle,
            }) => (
              <button
                key={title}
                onClick={() => onNavigate(page)}
                className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div className={`rounded-xl p-3 ${iconStyle}`}>
                    <Icon size={23} />
                  </div>

                  <ArrowRight
                    size={19}
                    className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-indigo-600"
                  />
                </div>

                <h3 className="mt-5 text-lg font-bold text-slate-900">
                  {title}
                </h3>

                <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">
                  {description}
                </p>

                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600">
                  {action}
                </span>
              </button>
            )
          )}
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <UserCircle size={23} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">My account</h2>
              <p className="text-sm text-slate-500">
                Your account information
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3 rounded-xl bg-slate-50 p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
              {(user?.email || "S").charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {user?.full_name || user?.name || "Student"}
              </p>

              <p className="mt-1 flex items-center gap-2 truncate text-xs text-slate-500">
                <Mail size={13} />
                {user?.email || "Email not available"}
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigate("My Profile")}
            className="mt-5 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            View my profile →
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <CalendarDays size={23} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">Stay on track</h2>
              <p className="text-sm text-slate-500">
                Keep up with your academic activities
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <button
              onClick={() => onNavigate("Assessments")}
              className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-slate-50"
            >
              <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                <Clock3 size={19} />
              </div>

              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-800">
                  Assessment schedules
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Check upcoming assessments
                </p>
              </div>

              <ArrowRight size={17} className="text-slate-400" />
            </button>

            <button
              onClick={() => onNavigate("My Results")}
              className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-slate-50"
            >
              <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                <Trophy size={19} />
              </div>

              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-800">
                  Academic performance
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Review your published results
                </p>
              </div>

              <ArrowRight size={17} className="text-slate-400" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}