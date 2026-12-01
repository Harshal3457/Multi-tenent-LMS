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

export async function getStudents({ skip = 0, limit = 100 } = {}) {
  const response = await fetch(
    `${API_BASE_URL}/students/?skip=${skip}&limit=${limit}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleApiResponse(response);
}

export async function createStudent(studentData) {
  const response = await fetch(`${API_BASE_URL}/students/`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(studentData),
  });

  return handleApiResponse(response);
}

export async function getStudentById(studentId) {
  const response = await fetch(
    `${API_BASE_URL}/students/${studentId}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleApiResponse(response);
}

export async function updateStudent(studentId, studentData) {
  const response = await fetch(
    `${API_BASE_URL}/students/${studentId}`,
    {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(studentData),
    }
  );

  return handleApiResponse(response);
}

export async function getMyStudentProfile() {
  const response = await fetch(`${API_BASE_URL}/students/me`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  return handleApiResponse(response);
}