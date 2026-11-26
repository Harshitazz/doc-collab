import { apiRequest, jsonBody } from "./api-client.js";

export function listChatMessages(documentId) {
  return apiRequest(`/documents/${encodeURIComponent(documentId)}/chat`);
}

export function sendChatMessage(documentId, body) {
  return apiRequest(`/documents/${encodeURIComponent(documentId)}/chat`, {
    method: "POST",
    body: jsonBody({ body }),
  });
}
