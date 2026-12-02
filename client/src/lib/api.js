// Talks to the PawHaven API. The login token is kept in localStorage.
export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");
const TOKEN_KEY = "pawhaven-token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY));

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/**
 * api("/pets", { method, body, form, params })
 * body: sent as JSON; form: a FormData (file uploads); params: query string values
 */
export async function api(path, { method = "GET", body, form, params } = {}) {
  const url = new URL(`${API_URL}/api${path}`);
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
  });

  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(url, { method, headers, body: form || (body !== undefined ? JSON.stringify(body) : undefined) });
  } catch {
    throw new ApiError("Can't reach the server. It may be waking up, so try again in a moment.", 0);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.message || `Request failed (${response.status})`, response.status);
  return data;
}

/** Uploaded files come back as "/api/media/<id>": make them absolute */
export const mediaUrl = (url) => (url?.startsWith("/api/") ? `${API_URL}${url}` : url);
