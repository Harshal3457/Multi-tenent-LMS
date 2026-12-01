import { useEffect, useState } from "react";
import { BookOpen, RefreshCw, Save, ClipboardList } from "lucide-react";

import { getAssessments } from "../../services/assessmentService";
import {
  createMark,
  updateMark,
  getTeacherAssessmentMarks,
} from "../../services/markService";

const API_BASE_URL = "http://127.0.0.1:8000/api/v1";

export default function TeacherMarksEntry() {
  const [courses, setCourses] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [students, setStudents] = useState([]);

  const [courseId, setCourseId] = useState("");
  const [assessmentId, setAssessmentId] = useState("");

  const [marks, setMarks] = useState({});
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load teacher's assigned courses
  const fetchCourses = async () => {
    try {
      setError("");

      const token = sessionStorage.getItem("access_token");
        
      const response = await fetch(
        `${API_BASE_URL}/teacher/courses/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to load courses");
      }

      setCourses(data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  // Load assessments for selected course
  useEffect(() => {
    if (!courseId) {
      setAssessments([]);
      setAssessmentId("");
      setStudents([]);
      setMarks({});
      return;
    }

    const fetchCourseAssessments = async () => {
      try {
        setError("");
        setSuccess("");
        setStudents([]);
        setMarks({});
        setAssessmentId("");

        const response = await getAssessments({
          courseId,
          limit: 100,
        });

        // The assessments API may return an array or a paginated object.
        const data = Array.isArray(response)
          ? response
          : Array.isArray(response?.items)
          ? response.items
          : Array.isArray(response?.assessments)
          ? response.assessments
          : Array.isArray(response?.results)
          ? response.results
          : Array.isArray(response?.data)
          ? response.data
          : [];

        setAssessments(data);

        if (data.length === 0) {
          setError("No assessments found for this course.");
        }
      } catch (err) {
        setError(err.message);
      }
    };

    fetchCourseAssessments();
  }, [courseId]);

  // Load students and marks for selected assessment
  const fetchAssessmentMarks = async () => {
    if (!assessmentId) return;

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const data = await getTeacherAssessmentMarks(assessmentId);

      setStudents(data);

      const initialMarks = {};

      data.forEach((student) => {
        initialMarks[student.enrollment_id] = {
          obtained_marks: student.obtained_marks ?? "",
          remarks: student.remarks ?? "",
          mark_id: student.mark_id ?? null,
        };
      });

      setMarks(initialMarks);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssessmentMarks();
  }, [assessmentId]);

  const handleMarkChange = (enrollmentId, field, value) => {
    setMarks((prev) => ({
      ...prev,
      [enrollmentId]: {
        ...prev[enrollmentId],
        [field]: value,
      },
    }));
  };

  // Save or update marks
  const handleSave = async (student) => {
    const enrollmentId = student.enrollment_id;
    const markData = marks[enrollmentId];

    if (!markData || markData.obtained_marks === "") {
      setError("Please enter obtained marks.");
      return;
    }

    const obtainedMarks = Number(markData.obtained_marks);

    if (!Number.isFinite(obtainedMarks) || obtainedMarks < 0) {
      setError("Please enter valid marks (zero or above).");
      return;
    }

    try {
      setSavingId(enrollmentId);
      setError("");
      setSuccess("");

      const payload = {
        enrollment_id: enrollmentId,
        assessment_id: Number(assessmentId),
        obtained_marks: obtainedMarks,
        remarks: markData.remarks || null,
      };

      if (markData.mark_id) {
        await updateMark(markData.mark_id, payload);
      } else {
        await createMark(payload);
      }

      setSuccess(`Marks saved successfully for ${student.student_name}.`);

      // Reload marks to obtain the latest mark ID/data
      await fetchAssessmentMarks();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Marks Entry
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Enter and manage assessment marks for your students.
          </p>
        </div>

        <button
          onClick={fetchAssessmentMarks}
          disabled={!assessmentId || loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
            <BookOpen size={17} />
            Select Course
          </label>

          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Choose a course</option>

            {courses.map((course) => (
              <option
                key={course.course_id}
                value={course.course_id}
              >
                {course.course_code} - {course.course_name}
              </option>
            ))}
          </select>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
            <ClipboardList size={17} />
            Select Assessment
          </label>

          <select
            value={assessmentId}
            onChange={(e) => setAssessmentId(e.target.value)}
            disabled={!courseId}
            className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
          >
            <option value="">Choose an assessment</option>

            {(Array.isArray(assessments) ? assessments : []).map((assessment) => (
              <option
                key={assessment.id}
                value={assessment.id}
              >
                {assessment.title || assessment.name || `Assessment ${assessment.id}`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Students Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-gray-200">
          <h2 className="font-semibold text-gray-800">
            Student Marks
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            {students.length} student(s)
          </p>
        </div>

        {!assessmentId ? (
          <div className="p-10 text-center text-gray-500">
            Select a course and assessment to view students.
          </div>
        ) : loading ? (
          <div className="p-10 text-center text-gray-500">
            Loading students and marks...
          </div>
        ) : students.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            No active enrolled students found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-4 py-3">Student</th>
                  <th className="text-left px-4 py-3">Student Code</th>
                  <th className="text-left px-4 py-3">Obtained Marks</th>
                  <th className="text-left px-4 py-3">Remarks</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-left px-4 py-3">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {students.map((student) => {
                  const markData = marks[student.enrollment_id] || {};
                  const isEntered = Boolean(markData.mark_id);

                  return (
                    <tr
                      key={student.enrollment_id}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-4 py-4 font-medium text-gray-800 whitespace-nowrap">
                        {student.student_name}
                      </td>

                      <td className="px-4 py-4 text-gray-600">
                        {student.student_code}
                      </td>

                      <td className="px-4 py-4">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={markData.obtained_marks ?? ""}
                          onChange={(e) =>
                            handleMarkChange(
                              student.enrollment_id,
                              "obtained_marks",
                              e.target.value
                            )
                          }
                          className="w-28 rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                          placeholder="Marks"
                        />
                      </td>

                      <td className="px-4 py-4">
                        <input
                          type="text"
                          value={markData.remarks ?? ""}
                          onChange={(e) =>
                            handleMarkChange(
                              student.enrollment_id,
                              "remarks",
                              e.target.value
                            )
                          }
                          className="w-48 rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                          placeholder="Optional remarks"
                        />
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
                            isEntered
                              ? "bg-green-100 text-green-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {isEntered ? "Entered" : "Pending"}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <button
                          onClick={() => handleSave(student)}
                          disabled={savingId === student.enrollment_id}
                          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 text-white px-3 py-2 hover:bg-blue-700 disabled:opacity-50"
                        >
                          <Save size={15} />

                          {savingId === student.enrollment_id
                            ? "Saving..."
                            : isEntered
                            ? "Update"
                            : "Save"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}