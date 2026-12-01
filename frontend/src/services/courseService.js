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

export async function getCourses({ skip = 0, limit = 100 } = {}) {
  const response = await fetch(
    `${API_BASE_URL}/courses/?skip=${skip}&limit=${limit}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleApiResponse(response);
}

export async function createCourse(courseData) {
  const response = await fetch(`${API_BASE_URL}/courses/`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(courseData),
  });

  return handleApiResponse(response);
}

export async function getCourseById(courseId) {
  const response = await fetch(`${API_BASE_URL}/courses/${courseId}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  return handleApiResponse(response);
}

export async function updateCourse(courseId, courseData) {
  const response = await fetch(`${API_BASE_URL}/courses/${courseId}`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify(courseData),
  });

  return handleApiResponse(response);
}