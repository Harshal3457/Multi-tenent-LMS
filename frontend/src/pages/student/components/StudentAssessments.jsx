import { useEffect, useState, useMemo } from "react";
import {
  ClipboardList,
  CalendarDays,
  BookOpen,
  Award,
  Search,
  Filter,
  RefreshCw,
  AlertCircle,
  GraduationCap,
  Clock3,
} from "lucide-react";
import { getAssessments } from "../../../services/assessmentService";
import { getMyCourses } from "../../../services/enrollmentService";
import EmptyState from "./EmptyState";

function formatAssessmentDate(value) {
  if (!value) return "Date not scheduled";
  try {
    return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return value;
  }
}

export default function StudentAssessments() {
  const [assessments, setAssessments] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData(courseIdToFilter) {
    try {
      setLoading(true);
      setError("");

      // 1. Fetch student's enrolled courses to populate filter and empty-state check
      const enrolledCoursesData = await getMyCourses();
      const enrolledList = Array.isArray(enrolledCoursesData) ? enrolledCoursesData : [];
      setEnrollments(enrolledList);

      // If student has no enrollments, they will have no assessments
      if (enrolledList.length === 0) {
        setAssessments([]);
        setLoading(false);
        return;
      }

      // 2. Fetch assessments for authorized courses
      const params = {};
      if (courseIdToFilter) {
        params.courseId = Number(courseIdToFilter);
      }
      const data = await getAssessments(params);
      const items = Array.isArray(data) ? data : (data?.assessments || []);
      setAssessments(items);
    } catch (err) {
      setError(err.message || "Failed to load assessments.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(selectedCourseId);
  }, [selectedCourseId]);

  const filteredAssessments = useMemo(() => {
    return assessments.filter((a) => {
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      const nameMatch = (a.assessment_name || a.name || "")
        .toLowerCase()
        .includes(term);
      const courseNameMatch = a.course?.course_name?.toLowerCase().includes(term);
      const courseCodeMatch = a.course?.course_code?.toLowerCase().includes(term);
      const typeMatch = a.assessment_type?.toLowerCase().includes(term);
      return nameMatch || courseNameMatch || courseCodeMatch || typeMatch;
    });
  }, [assessments, searchTerm]);

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="space-y-6">
      {/* Top Header & Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            My Course Assessments
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Assessments, quizzes, and tests scheduled for your enrolled courses.
          </p>
        </div>

        <button
          onClick={() => loadData(selectedCourseId)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin text-indigo-600" : "text-slate-500"} />
          Refresh
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by assessment name, course, or type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter size={18} className="text-slate-400 shrink-0" />
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">All Enrolled Courses ({enrollments.length})</option>
            {enrollments.map((enr) => {
              const c = enr.course;
              const courseId = c?.id || enr.course_id;
              const courseName = c?.course_name || `Course #${courseId}`;
              const courseCode = c?.course_code ? `(${c.course_code})` : "";
              return (
                <option key={enr.id} value={courseId}>
                  {courseName} {courseCode}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          <div className="flex items-start gap-3">
            <AlertCircle size={20} className="text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Unable to load assessments</p>
              <p className="mt-1">{error}</p>
              <button
                onClick={() => loadData(selectedCourseId)}
                className="mt-3 inline-flex items-center rounded-lg bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-200"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <RefreshCw size={28} className="animate-spin text-indigo-600" />
          <p className="mt-4 text-sm font-medium text-slate-600">Loading your assessments...</p>
        </div>
      ) : !error && enrollments.length === 0 ? (
        /* Empty State: Student not enrolled in any courses */
        <EmptyState
          icon={GraduationCap}
          title="No Course Enrollments Found"
          description="You are not currently enrolled in any active courses. Once an administrator enrolls you in courses, their scheduled assessments will appear here."
        />
      ) : !error && assessments.length === 0 ? (
        /* Empty State: Enrolled in courses, but no assessments scheduled */
        <EmptyState
          icon={ClipboardList}
          title="No Assessments Scheduled"
          description={
            selectedCourseId
              ? "There are currently no assessments scheduled for the selected course."
              : "No assessments have been scheduled yet for your enrolled courses. Check back later or contact your course instructors."
          }
        />
      ) : !error && filteredAssessments.length === 0 ? (
        /* Empty State: Search match failure */
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Search size={36} className="mx-auto text-slate-400" />
          <h3 className="mt-4 font-semibold text-slate-900">No matching assessments</h3>
          <p className="mt-2 text-sm text-slate-500">
            No assessments match "{searchTerm}". Try clearing or modifying your search filter.
          </p>
          <button
            onClick={() => setSearchTerm("")}
            className="mt-4 rounded-xl bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            Clear Search
          </button>
        </div>
      ) : (
        /* Assessment Cards Grid */
        !error && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 px-1">
              <span>Showing {filteredAssessments.length} assessment{filteredAssessments.length === 1 ? "" : "s"}</span>
              <span>Sorted by latest schedule</span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredAssessments.map((assessment) => {
                const isUpcoming = assessment.assessment_date >= today;
                const formattedDate = formatAssessmentDate(assessment.assessment_date);
                const maxMarks = parseFloat(assessment.max_marks || 0);
                const courseName = assessment.course?.course_name || `Course #${assessment.course_id}`;
                const courseCode = assessment.course?.course_code || `CID-${assessment.course_id}`;

                return (
                  <article
                    key={assessment.id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md"
                  >
                    <div>
                      {/* Top banner / header */}
                      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 p-4">
                        <span className="inline-block rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
                          {courseCode}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            isUpcoming
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isUpcoming ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                          />
                          {isUpcoming ? "Upcoming" : "Past"}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="p-5 space-y-4">
                        <div>
                          <p className="text-xs font-semibold text-slate-400">
                            {courseName}
                          </p>
                          <h3
                            className="mt-1 text-lg font-bold text-slate-900 line-clamp-2"
                            title={assessment.assessment_name || assessment.name}
                          >
                            {assessment.assessment_name || assessment.name}
                          </h3>
                        </div>

                        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                          <div>
                            <span className="text-[11px] font-medium text-slate-400">Type</span>
                            <p className="mt-0.5 text-sm font-semibold capitalize text-slate-800">
                              {assessment.assessment_type || "Standard"}
                            </p>
                          </div>
                          <div>
                            <span className="text-[11px] font-medium text-slate-400">Maximum Marks</span>
                            <p className="mt-0.5 text-sm font-bold text-indigo-600 flex items-center gap-1">
                              <Award size={15} className="text-amber-500" />
                              {maxMarks} pts
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="border-t border-slate-100 bg-white p-4">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <CalendarDays size={15} className="text-indigo-600" />
                          <span className="font-medium text-slate-700">{formattedDate}</span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-400">
                          #{assessment.id}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )
      )}
    </div>
  );
}
