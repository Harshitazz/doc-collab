import { apiRequest, jsonBody } from "./api-client.js";

export async function getCurrentUser() {
  try {
    return (await apiRequest("/auth/me")).user;
  } catch (error) {
    if (error.status === 401 || error.status === 403) return null;
    throw error;
  }
}

export async function authenticate(mode, form) {
  const result = await apiRequest(`/auth/${mode}`, {
    method: "POST",
    body: jsonBody(form),
  });
  return result.user;
}

export function logout() {
  return apiRequest("/auth/logout", { method: "POST" });
}
