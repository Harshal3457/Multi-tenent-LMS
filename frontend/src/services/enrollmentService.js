import { handleApiResponse } from "./apiUtils";

const API_BASE_URL = "http://127.0.0.1:8000/api/v1";

function getAuthHeaders() {
  const token = sessionStorage.getItem("access_token");

  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

export async function getMyCourses() {
  const response = await fetch(
    `${API_BASE_URL}/enrollments/my-courses`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleApiResponse(response, "Unable to load your enrolled courses.");
}