
const API_BASE_URL = "http://127.0.0.1:8000/api/v1";

export async function downloadMarksReport() {
  const token = sessionStorage.getItem("access_token");

  if (!token) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const response = await fetch(`${API_BASE_URL}/reports/marks`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    let message = `Report download failed (${response.status}).`;

    try {
      const data = await response.json();

      if (typeof data.detail === "string") {
        message = data.detail;
      }
    } catch {
      // The server may return a non-JSON error.
    }

    throw new Error(message);
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = "CampusFlow_Marks_Report.xlsx";

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  // Delay cleanup to avoid interrupting the download.
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
