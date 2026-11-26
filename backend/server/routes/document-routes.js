import { Router } from "express";
import { requireAuthentication } from "../auth/auth-middleware.js";
import { broadcastToRoom } from "../collaboration/room-manager.js";
import {
  canAccess,
  createChatMessage,
  createComment,
  createDocument,
  createInvite,
  acceptInvite,
  findDocument,
  findMembership,
  listComments,
  listChatMessages,
  listDocumentsForUser,
  listRevisions,
  setCommentResolved,
  updateDocumentTitle,
} from "../documents/document-repository.js";

export const documentRouter = Router();
documentRouter.use(requireAuthentication);
documentRouter.param("documentId", (request, response, next, documentId) => {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      documentId,
    )
  ) {
    return response.status(400).json({ error: "Invalid document ID" });
  }
  next();
});

documentRouter.get("/", async (request, response) => {
  response.json(await listDocumentsForUser(request.user.id));
});

documentRouter.get("/:documentId", async (request, response) => {
  const { documentId } = request.params;
  const document = await findDocument(documentId);
  if (!document)
    return response.status(404).json({ error: "Document not found" });
  if (!(await canAccess(documentId, request.user.id))) {
    return response
      .status(403)
      .json({ error: "You do not have access to this document" });
  }
  response.json({
    document,
    revisions: await listRevisions(documentId),
    role: (await findMembership(documentId, request.user.id)).role,
  });
});

documentRouter.patch("/:documentId", async (request, response) => {
  const { documentId } = request.params;
  if (!(await canAccess(documentId, request.user.id, "editor"))) {
    return response.status(403).json({ error: "Editor access is required" });
  }
  const title = String(request.body.title || "").trim();
  if (!title || title.length > 160) {
    return response.status(400).json({ error: "Title must be 1–160 characters" });
  }
  const document = await updateDocumentTitle({
    id: documentId,
    title,
    author: request.user.name,
  });
  if (!document) return response.status(404).json({ error: "Document not found" });
  response.json({ document });
});

documentRouter.get("/:documentId/chat", async (request, response) => {
  const { documentId } = request.params;
  if (!(await canAccess(documentId, request.user.id))) {
    return response.status(403).json({ error: "You do not have access to this document" });
  }
  response.json(await listChatMessages(documentId));
});

documentRouter.post("/:documentId/chat", async (request, response) => {
  const { documentId } = request.params;
  if (!(await canAccess(documentId, request.user.id))) {
    return response.status(403).json({ error: "You do not have access to this document" });
  }
  const body = String(request.body.body || "").trim();
  if (!body || body.length > 4000) {
    return response.status(400).json({ error: "Message must be 1–4,000 characters" });
  }
  const message = await createChatMessage({
    documentId,
    userId: request.user.id,
    body,
  });
  broadcastToRoom(documentId, { type: "chat-message", message });
  response.status(201).json(message);
});

documentRouter.get("/:documentId/comments", async (request, response) => {
  const { documentId } = request.params;
  if (!(await canAccess(documentId, request.user.id))) {
    return response.status(403).json({ error: "You do not have access to this document" });
  }
  response.json(await listComments(documentId));
});

documentRouter.post("/:documentId/comments", async (request, response) => {
  const { documentId } = request.params;
  if (!(await canAccess(documentId, request.user.id))) {
    return response.status(403).json({ error: "You do not have access to this document" });
  }
  const body = String(request.body.body || "").trim();
  if (!body || body.length > 4000) {
    return response.status(400).json({ error: "Comment must be 1–4,000 characters" });
  }
  const rawAnchor = request.body.anchor;
  const anchor = rawAnchor && typeof rawAnchor.text === "string"
    ? {
        text: rawAnchor.text.slice(0, 2000),
        prefix: typeof rawAnchor.prefix === "string" ? rawAnchor.prefix.slice(-80) : "",
        suffix: typeof rawAnchor.suffix === "string" ? rawAnchor.suffix.slice(0, 80) : "",
        start: Number.isInteger(rawAnchor.start) ? rawAnchor.start : null,
        end: Number.isInteger(rawAnchor.end) ? rawAnchor.end : null,
      }
    : null;
  const comment = await createComment({
    documentId,
    userId: request.user.id,
    body,
    parentId: request.body.parentId,
    anchor,
  });
  if (!comment) {
    return response.status(400).json({ error: "Reply target is not in this document" });
  }
  const result = { ...comment, author: request.user.name };
  broadcastToRoom(documentId, { type: "comment", comment: result });
  response.status(201).json(result);
});

documentRouter.patch("/:documentId/comments/:commentId", async (request, response) => {
  const { documentId, commentId } = request.params;
  if (!(await canAccess(documentId, request.user.id))) {
    return response.status(403).json({ error: "You do not have access to this document" });
  }
  const resolved = request.body.resolved;
  if (typeof resolved !== "boolean") {
    return response.status(400).json({ error: "A resolved boolean is required" });
  }
  const comment = await setCommentResolved(documentId, commentId, resolved);
  if (!comment) return response.status(404).json({ error: "Comment not found" });
  broadcastToRoom(documentId, {
    type: "comment-resolved",
    commentId,
    resolvedAt: comment.resolved_at,
  });
  response.json(comment);
});

documentRouter.post("/", async (request, response) => {
  const document = await createDocument({
    userId: request.user.id,
    author: request.user.name,
    title: request.body.title,
  });
  response.status(201).json({ id: document.id });
});

documentRouter.post("/:documentId/invites", async (request, response) => {
  const { documentId } = request.params;
  if (!(await canAccess(documentId, request.user.id, "owner"))) {
    return response
      .status(403)
      .json({ error: "Only document owners can invite collaborators" });
  }
  const role = ["editor", "viewer"].includes(request.body.role)
    ? request.body.role
    : "viewer";
  if (!request.body.email)
    return response.status(400).json({ error: "Invite email is required" });
  response.status(201).json(
    await createInvite({
      documentId,
      email: request.body.email,
      role,
      inviterId: request.user.id,
    }),
  );
});

documentRouter.post("/invites/:inviteId/accept", async (request, response) => {
  const invite = await acceptInvite(
    request.params.inviteId,
    request.user.id,
    request.user.email,
  );
  if (!invite)
    return response.status(404).json({
      error: "Invite is invalid, expired, or not addressed to your account",
    });
  response.json({ documentId: invite.document_id, role: invite.role });
});
