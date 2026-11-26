import { apiRequest, jsonBody } from "./api-client.js";

export function createInvite(documentId, email, role) {
  return apiRequest(`/documents/${encodeURIComponent(documentId)}/invites`, {
    method: "POST",
    body: jsonBody({ email, role }),
  });
}

export function acceptInvite(inviteId) {
  return apiRequest(`/documents/invites/${encodeURIComponent(inviteId)}/accept`, {
    method: "POST",
  });
}
