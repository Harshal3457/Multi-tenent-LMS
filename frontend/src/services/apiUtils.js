/**
 * Utility functions for API response handling and error normalization.
 */

export function parseApiError(data, status, fallbackMessage = "The request could not be completed.") {
  const fieldErrors = {};

  if (!data) {
    const error = new Error(fallbackMessage);
    error.fieldErrors = fieldErrors;
    error.status = status;
    return error;
  }

  // Case 1: FastAPI returned string detail (e.g. 400, 404, 409)
  if (typeof data.detail === "string") {
    const msg = data.detail;
    const lower = msg.toLowerCase();

    if (lower.includes("email")) {
      fieldErrors.email = msg;
    } else if (lower.includes("student code") || lower.includes("student_code")) {
      fieldErrors.student_code = msg;
    } else if (lower.includes("employee code") || lower.includes("employee_code")) {
      fieldErrors.employee_code = msg;
    } else if (lower.includes("course code") || lower.includes("course_code")) {
      fieldErrors.course_code = msg;
    }

    const error = new Error(msg);
    error.fieldErrors = fieldErrors;
    error.status = status;
    return error;
  }

  // Case 2: FastAPI / Pydantic returned array of validation errors (422)
  if (Array.isArray(data.detail)) {
    const messages = [];

    for (const item of data.detail) {
      const field = Array.isArray(item.loc) && item.loc.length > 0
        ? String(item.loc[item.loc.length - 1])
        : "";

      let cleanMsg = item.msg || "Invalid value";

      // Strip "Value error, " prefix from pydantic custom validators
      cleanMsg = cleanMsg.replace(/^Value error,\s*/i, "");

      // Make common Pydantic messages user-friendly
      if (item.type === "string_too_short" && field === "password") {
        cleanMsg = "Password must be at least 8 characters long.";
      } else if (item.type === "string_too_short" && field === "mobile") {
        cleanMsg = "Mobile number must be a 10-digit number.";
      } else if (item.type === "string_pattern_mismatch" && field === "mobile") {
        cleanMsg = "Mobile number must be a valid 10-digit number starting with 6, 7, 8, or 9.";
      }

      if (field) {
        fieldErrors[field] = cleanMsg;
        const fieldName = field.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
        messages.push(`${fieldName}: ${cleanMsg}`);
      } else {
        messages.push(cleanMsg);
      }
    }

    const fullMessage = messages.length > 0 ? messages.join(". ") : fallbackMessage;
    const error = new Error(fullMessage);
    error.fieldErrors = fieldErrors;
    error.status = status;
    return error;
  }

  if (typeof data.message === "string") {
    const error = new Error(data.message);
    error.fieldErrors = fieldErrors;
    error.status = status;
    return error;
  }

  const error = new Error(fallbackMessage);
  error.fieldErrors = fieldErrors;
  error.status = status;
  return error;
}

export async function handleApiResponse(response, defaultError = "The request could not be completed.") {
  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    sessionStorage.removeItem("access_token");
    window.location.reload();
    throw new Error("Your session has expired. Please log in again.");
  }

  if (!response.ok) {
    throw parseApiError(data, response.status, defaultError);
  }

  return data;
}
