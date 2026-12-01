export default function StudentProfile({
  user,
  profileError,
  profileLoading,
}) {
  const displayName =
    user?.full_name || user?.name || "Student";

  const details = [
    { label: "Full Name", value: user?.full_name },
    { label: "Student Code", value: user?.student_code },
    { label: "Email Address", value: user?.email },
    { label: "Mobile", value: user?.mobile },
    { label: "Account Type", value: user?.role },
    { label: "User ID", value: user?.user_id || user?.id },
    { label: "Date of Birth", value: user?.date_of_birth },
    { label: "Gender", value: user?.gender },
    { label: "Admission Date", value: user?.admission_date },
    { label: "Address", value: user?.address },
    { label: "Status", value: user?.status },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          My Profile
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          View your personal and admission information.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-2xl font-bold text-indigo-700">
            {displayName.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900">
              {displayName}
            </h2>

            <p className="mt-1 break-all text-sm text-slate-500">
              {user?.email || "Email not available"}
            </p>
          </div>
        </div>

        {profileLoading && (
          <p className="mt-5 text-sm text-slate-500">
            Loading your student profile...
          </p>
        )}

        {profileError && (
          <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <p className="font-semibold">
              Unable to load your student profile.
            </p>
            <p className="mt-1">{profileError}</p>
          </div>
        )}

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {details.map(({ label, value }) => (
            <div key={label}>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {label}
              </p>

              <p className="mt-2 break-words text-sm font-medium text-slate-800">
                {value !== null &&
                value !== undefined &&
                value !== ""
                  ? value
                  : "Not available"}
              </p>
            </div>
          ))}
        </div>

        {/* {!profileError && !profileLoading && (
          <p className="mt-8 rounded-xl bg-indigo-50 p-4 text-sm leading-6 text-indigo-800">
            Your profile information is loaded from your student account.
          </p>
        )} */}
      </div>
    </div>
  );
}