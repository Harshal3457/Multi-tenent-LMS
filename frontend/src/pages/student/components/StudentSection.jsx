import { useEffect, useState } from "react";

import {
  BookMarked,
  BookOpen,
  ClipboardList,
  ChartNoAxesCombined,
  CalendarDays,
  GraduationCap,
  RefreshCw,
  Award,
  UserCheck,
} from "lucide-react";

import EmptyState from "./EmptyState";
import StudentAssessments from "./StudentAssessments";
import { pageDescriptions } from "../studentNavigation";
import { getMyCourses } from "../../../services/enrollmentService";
import StudentResults from "./StudentResults";


const sections = {
  "My Courses": {
    icon: BookMarked,
    title: "Your courses will appear here",
    description:
      "Your enrolled courses, course codes, credits, and assigned teachers will appear here when the courses API is connected.",
  },

  Assessments: {
    icon: ClipboardList,
    title: "Your assessments will appear here",
    description:
      "View assessment names, course details, scheduled dates, maximum marks, and completion status when the assessment API is connected.",
  },

  "My Results": {
    icon: ChartNoAxesCombined,
    title: "Your results will appear here",
    description:
      "Your published marks, percentages, grades, and academic performance will appear here when the results API is connected.",
  },
};

function formatDate(value) {
  if (!value) {
    return "Date unavailable";
  }

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function MyCoursesContent() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCourses() {
      try {
        setLoading(true);
        setError("");

        const data = await getMyCourses();

        if (!cancelled) {
          setCourses(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load your courses.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCourses();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16">
        <RefreshCw size={28} className="animate-spin text-indigo-600" />

        <p className="mt-4 text-sm font-medium text-slate-600">
          Loading your courses...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <h3 className="font-semibold text-red-800">
          Unable to load courses
        </h3>

        <p className="mt-2 text-sm text-red-700">{error}</p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
        >
          Reload page
        </button>
      </div>
    );
  }

  if (courses.length === 0) {
    return (
      <EmptyState
        icon={BookMarked}
        title="No enrolled courses yet"
        description="Your active course enrollments will appear here when an administrator enrolls you in a course."
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Your enrolled courses
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Access the courses assigned to your student account.
          </p>
        </div>

        <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-700">
          {courses.length} {courses.length === 1 ? "Course" : "Courses"}
        </span>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {courses.map((enrollment) => {
          const course = enrollment.course;
          const courseName =
            course?.course_name || `Course ${enrollment.course_id}`;
          const courseCode =
            course?.course_code || `ID: ${enrollment.course_id}`;
          const description = course?.description;
          const credits = course?.credits;
          const teachers = course?.teachers || [];

          return (
            <article
              key={enrollment.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md"
            >
              <div className="flex items-center justify-between bg-gradient-to-r from-indigo-700 to-violet-600 p-5 text-white">
                <div className="rounded-xl bg-white/15 p-3">
                  <GraduationCap size={26} />
                </div>

                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold capitalize">
                  {enrollment.status}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-block rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
                    {courseCode}
                  </span>

                  {credits != null && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                      <Award size={14} className="text-amber-500" />
                      {credits} {credits === 1 ? "Credit" : "Credits"}
                    </span>
                  )}
                </div>

                <h3
                  className="mt-3 text-lg font-bold text-slate-900"
                  title={courseName}
                >
                  {courseName}
                </h3>

                {description ? (
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-2">
                    {description}
                  </p>
                ) : (
                  <p className="mt-2 text-xs italic text-slate-400">
                    No course description provided.
                  </p>
                )}

                <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs">
                  <div className="flex items-center gap-2 text-slate-500">
                    <UserCheck size={15} className="shrink-0 text-indigo-600" />
                    <span className="font-semibold text-slate-700">
                      {teachers.length > 1
                        ? "Assigned Teachers"
                        : "Assigned Teacher"}
                    </span>
                  </div>

                  <div className="mt-1 pl-6">
                    {teachers.length > 0 ? (
                      <p className="font-medium text-slate-800">
                        {teachers.map((t) => t.full_name).join(", ")}
                      </p>
                    ) : (
                      <p className="italic text-slate-400">
                        Instructor to be announced
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-auto pt-4">
                  <div className="flex items-center gap-3 border-t border-slate-100 pt-4">
                    <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
                      <CalendarDays size={18} />
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Enrollment date
                      </p>

                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {formatDate(enrollment.enrollment_date)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                    <span>Enrollment #{enrollment.id}</span>
                    <span>Course ID: {enrollment.course_id}</span>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default function StudentSection({ page }) {
  const section = sections[page];

  if (!section) {
    return null;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {page}
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          {pageDescriptions[page]}
        </p>
      </div>

      {page === "My Courses" ? (
  <MyCoursesContent />
) : page === "Assessments" ? (
  <StudentAssessments />
) : page === "My Results" ? (
  <StudentResults />
) : (
  <EmptyState
    icon={section.icon}
    title={section.title}
    description={section.description}
  />
)}
    </div>
  );
}