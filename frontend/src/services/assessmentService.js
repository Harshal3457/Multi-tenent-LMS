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

export async function getAssessments({ courseId, skip = 0, limit = 100 } = {}) {
  const params = new URLSearchParams({ skip: String(skip), limit: String(limit) });
  if (courseId) {
    params.append("course_id", String(courseId));
  }

  const response = await fetch(
    `${API_BASE_URL}/assessments/?${params.toString()}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleApiResponse(response);
}


export async function createAssessment(assessmentData) {
  const response = await fetch(`${API_BASE_URL}/assessments/`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(assessmentData),
  });

  return handleApiResponse(response);
}

export async function getAssessmentById(assessmentId) {
  const response = await fetch(
    `${API_BASE_URL}/assessments/${assessmentId}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleApiResponse(response);
}

export async function updateAssessment(assessmentId, assessmentData) {
  const response = await fetch(
    `${API_BASE_URL}/assessments/${assessmentId}`,
    {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(assessmentData),
    }
  );

  return handleApiResponse(response);
}