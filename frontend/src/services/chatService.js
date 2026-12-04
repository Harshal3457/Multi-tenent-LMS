import { handleApiResponse } from "./apiUtils";

const API_BASE_URL = "http://127.0.0.1:8000/api/v1";
const REQUEST_TIMEOUT_MS = 25000;

function buildOptionalAuthHeaders() {
  const headers = {
    "Content-Type": "application/json",
  };
  const token = sessionStorage.getItem("access_token");
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function getChatSuggestions() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}/chat/suggestions`, {
      method: "GET",
      headers: buildOptionalAuthHeaders(),
      signal: controller.signal,
    });
    return await handleApiResponse(
      response,
      "Unable to load assistant suggestions."
    );
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("Assistant suggestions request timed out.", { cause: err });
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function sendChatMessage({
  message,
  conversationId = null,
  guestSessionToken = null,
  currentPage = null,
}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const payload = {
    message,
    conversation_id: conversationId || null,
    guest_session_token: guestSessionToken || null,
    current_page: currentPage || null,
  };

  try {
    const response = await fetch(`${API_BASE_URL}/chat/`, {
      method: "POST",
      headers: buildOptionalAuthHeaders(),
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    return await handleApiResponse(
      response,
      "Unable to get a response from the CampusFlow assistant."
    );
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error(
        "The assistant took too long to respond. Please try again.",
        { cause: err }
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}
