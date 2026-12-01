import { useEffect, useState } from "react";
import { getMyResults } from "../../../services/markService";

export default function StudentResults() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchResults = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getMyResults();
        setResults(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || "Failed to load results.");
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, []);

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-500">
        Loading your results...
      </div>
    );
  }

  if (error) {
    return (
      <div className="m-4 rounded-lg bg-red-50 p-4 text-red-600">
        {error}
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
        <h3 className="text-lg font-semibold text-gray-800">
          No Results Available
        </h3>
        <p className="mt-2 text-sm text-gray-500">
          Your assessment results will appear here once they are published.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-gray-800">
          My Results
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          View your assessment marks.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-4 py-3">Assessment ID</th>
              <th className="px-4 py-3">Obtained Marks</th>
              <th className="px-4 py-3">Remarks</th>
              <th className="px-4 py-3">Last Updated</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {results.map((result) => (
              <tr key={result.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-800">
                  {result.assessment_id}
                </td>

                <td className="px-4 py-3 font-semibold text-gray-800">
                  {result.obtained_marks}
                </td>

                <td className="px-4 py-3 text-gray-600">
                  {result.remarks || "—"}
                </td>

                <td className="px-4 py-3 text-gray-600">
                  {result.updated_at
                    ? new Date(result.updated_at).toLocaleDateString()
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}