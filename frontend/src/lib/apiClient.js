const localHostname =
  ["localhost", "127.0.0.1"].includes(window.location.hostname)
    ? window.location.hostname
    : "localhost";
const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
export const API_BASE_URL = (
  configuredApiBaseUrl || `http://${localHostname}:8000/api/v1`
).replace(/\/+$/, "");
export const API_ORIGIN = new URL(API_BASE_URL).origin;

let csrfToken = "";

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

function getRequestUrl(path) {
  return /^https?:\/\//i.test(path)
    ? path
    : `${API_BASE_URL}/${String(path).replace(/^\/+/, "")}`;
}

function getErrorMessage(payload, status) {
  if (typeof payload === "string" && payload.trim()) return payload;
  if (typeof payload?.detail === "string") return payload.detail;
  const apiError = payload?.error;
  if (apiError && typeof apiError === "object") {
    const errors = apiError.errors;
    if (errors && typeof errors === "object") {
      const messages = Object.entries(errors).flatMap(([field, value]) => {
        const details = Array.isArray(value) ? value : [value];
        return details
          .filter((entry) => typeof entry === "string")
          .map((entry) =>
            field === "non_field_errors" ? entry : `${field}: ${entry}`,
          );
      });
      if (messages.length) return messages.join(" ");
    }
    if (typeof apiError.message === "string" && apiError.message) {
      return apiError.message;
    }
  }
  if (payload && typeof payload === "object") {
    const messages = Object.entries(payload).flatMap(([field, value]) => {
      const details = Array.isArray(value) ? value : [value];
      return details
        .filter((entry) => typeof entry === "string")
        .map((entry) => (field === "non_field_errors" ? entry : `${field}: ${entry}`));
    });
    if (messages.length) return messages.join(" ");
  }
  return `The request failed with status ${status}.`;
}

async function readResponse(response) {
  if (response.status === 204) return null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) return response.json();
  const text = await response.text();
  if (text) throw new ApiError(text, response.status, text);
  return null;
}

async function getCsrfToken() {
  const response = await fetch(getRequestUrl("/auth/csrf/"), {
    credentials: "include",
  });
  const payload = await readResponse(response);
  if (!response.ok) {
    throw new ApiError(
      getErrorMessage(payload, response.status),
      response.status,
      payload,
    );
  }
  if (typeof payload?.csrfToken !== "string" || !payload.csrfToken) {
    throw new ApiError("The backend did not return a CSRF token.", response.status, payload);
  }
  csrfToken = payload.csrfToken;
  return csrfToken;
}

export function invalidateCsrfToken() {
  csrfToken = "";
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});
  const requestOptions = { ...options, method, headers, credentials: "include" };
  delete requestOptions.body;

  if (!["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)) {
    headers.set("X-CSRFToken", csrfToken || (await getCsrfToken()));
  }

  let body = options.body;
  if (body !== undefined && body !== null && !(body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(body);
  }

  const response = await fetch(getRequestUrl(path), {
    ...requestOptions,
    body,
  });
  const payload = await readResponse(response);
  if (!response.ok) {
    throw new ApiError(
      getErrorMessage(payload, response.status),
      response.status,
      payload,
    );
  }
  return payload;
}

export function resolveMediaUrl(url) {
  if (typeof url !== "string" || !url) return "";
  if (/^https?:\/\//i.test(url) || url.startsWith("data:")) return url;
  return new URL(url, API_ORIGIN).href;
}
