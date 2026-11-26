import { apiRequest, jsonBody } from "./api-client.js";

export function listComments(documentId) {
  return apiRequest(`/documents/${encodeURIComponent(documentId)}/comments`);
}

export function addComment(documentId, body, parentId, anchor) {
  return apiRequest(`/documents/${encodeURIComponent(documentId)}/comments`, {
    method: "POST",
    body: jsonBody({ body, parentId, anchor }),
  });
}

export function resolveComment(documentId, commentId, resolved) {
  return apiRequest(
    `/documents/${encodeURIComponent(documentId)}/comments/${encodeURIComponent(commentId)}`,
    { method: "PATCH", body: jsonBody({ resolved }) },
  );
}
