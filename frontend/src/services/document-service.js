import { apiRequest, jsonBody } from "./api-client.js";

export async function listDocuments() {
  return apiRequest("/documents");
}

export async function getDocument(documentId) {
  return apiRequest(`/documents/${encodeURIComponent(documentId)}`);
}

export async function createDocument(title = "Untitled document") {
  return apiRequest("/documents", {
    method: "POST",
    body: jsonBody({ title }),
  });
}

export async function renameDocument(documentId, title) {
  const result = await apiRequest(`/documents/${encodeURIComponent(documentId)}`, {
    method: "PATCH",
    body: jsonBody({ title }),
  });
  return result.document;
}
