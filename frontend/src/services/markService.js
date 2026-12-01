import { handleApiResponse } from "./apiUtils";

const API_BASE_URL = "http://127.0.0.1:8000/api/v1";

const getAuthHeaders = () => {
  const token = sessionStorage.getItem("access_token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const getMarks = async (skip = 0, limit = 100) => {
  const response = await fetch(
    `${API_BASE_URL}/marks/?skip=${skip}&limit=${limit}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleApiResponse(response);
};

export const createMark = async (markData) => {
  const response = await fetch(`${API_BASE_URL}/marks/`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(markData),
  });

  return handleApiResponse(response);
};

export const getMarkById = async (markId) => {
  const response = await fetch(`${API_BASE_URL}/marks/${markId}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  return handleApiResponse(response);
};

export const updateMark = async (markId, markData) => {
  const response = await fetch(`${API_BASE_URL}/marks/${markId}`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify(markData),
  });

  return handleApiResponse(response);
};




export const getMyResults = async () => {
  const response = await fetch(
    `${API_BASE_URL}/marks/my-results`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleApiResponse(response);
};

// ==========================================
// TEACHER MARKS ENTRY APIs
// ==========================================

// Get courses assigned to the logged-in teacher
export const getTeacherCourses = async () => {
  const response = await fetch(
    `${API_BASE_URL}/teacher/courses/`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleApiResponse(response);
};

// Get students enrolled in an assigned course
export const getTeacherCourseStudents = async (courseId) => {
  const response = await fetch(
    `${API_BASE_URL}/teacher/courses/${courseId}/students`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleApiResponse(response);
};

// Get marks and unmarked students for an assessment
export const getTeacherAssessmentMarks = async (assessmentId) => {
  const response = await fetch(
    `${API_BASE_URL}/marks/teacher/assessment/${assessmentId}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleApiResponse(response);
};

// Get assessments
export const getAssessments = async () => {
  const response = await fetch(
    `${API_BASE_URL}/assessments/`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  return handleApiResponse(response);
};


