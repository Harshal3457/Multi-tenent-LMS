import { useState } from "react";
import { FileSpreadsheet, Download, ShieldCheck, AlertCircle, CheckCircle2 } from "lucide-react";
import { downloadMarksReport } from "../../services/reportService";

export default function ReportsPage() {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleDownload = async () => {
    try {
      setDownloading(true);
      setError("");
      setSuccess("");
      await downloadMarksReport();
      setSuccess("Your Excel marks report download has started.");
    } catch (err) {
      setError(err.message || "Unable to download the report.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-sm text-slate-500">Export and review academic records</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Reports
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Download recorded student assessment marks in Excel format.
        </p>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <FileSpreadsheet size={29} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-slate-900">Student Marks Report</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Export recorded marks with student code and name, course, assessment,
              obtained marks, remarks, and record timestamps.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5">
                <ShieldCheck size={14} /> Admin access
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1.5">Excel workbook (.xlsx)</span>
            </div>

            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Download size={17} />
              {downloading ? "Preparing report..." : "Download Excel Report"}
            </button>
          </div>
        </div>
      </section>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
        <strong className="text-slate-800">Note:</strong> This report includes mark records
        that have already been entered. Students without recorded marks are not included.
      </div>
    </div>
  );
}
