const apiOrigin = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
export const API_BASE = `${apiOrigin}/api`;

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const result = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    const error = new Error(result?.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return result;
}

export function jsonBody(value) {
  return JSON.stringify(value);
}
