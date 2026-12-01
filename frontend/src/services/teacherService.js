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

export async function getTeachers({ skip = 0, limit = 100 } = {}) {
  const response = await fetch(
    `${API_BASE_URL}/teachers/?skip=${skip}&limit=${limit}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleApiResponse(response);
}

export async function createTeacher(teacherData) {
  const response = await fetch(`${API_BASE_URL}/teachers/`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(teacherData),
  });

  return handleApiResponse(response);
}

export async function getTeacherById(teacherId) {
  const response = await fetch(`${API_BASE_URL}/teachers/${teacherId}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  return handleApiResponse(response);
}

export async function updateTeacher(teacherId, teacherData) {
  const response = await fetch(`${API_BASE_URL}/teachers/${teacherId}`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify(teacherData),
  });

  return handleApiResponse(response);
}

export async function getTeacherProfile() {
  const response = await fetch(`${API_BASE_URL}/teachers/me`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  return handleApiResponse(response);
}
