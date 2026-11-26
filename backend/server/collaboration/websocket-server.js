import * as Y from "yjs";
import { WebSocketServer } from "ws";
import { cookieValue, userFromToken } from "./websocket-auth.js";
import { sessionCookieName } from "../config/runtime-config.js";
import {
  canAccess,
  findDocument,
  saveDocument,
} from "../documents/document-repository.js";
import {
  documentText,
  sanitizeDocumentContent,
} from "../documents/content-sanitizer.js";
import {
  broadcastToRoom,
  getRoom,
  removeFromRoom,
  roomPresence,
} from "./room-manager.js";
import {
  isLocalUpdate,
  publishDocumentUpdate,
  subscribeDocument as subscribeDocumentUpdate,
} from "./redis-bus.js";

const documentRooms = new Map();

export function createCollaborationServer(httpServer, allowedOrigins = []) {
  const websocketServer = new WebSocketServer({
    server: httpServer,
    path: "/ws",
  });
  websocketServer.on("connection", async (socket, request) => {
    const origin = request.headers.origin;
    if (origin && !allowedOrigins.includes(new URL(origin).origin)) {
      socket.close(1008, "Origin is not allowed");
      return;
    }
    const url = new URL(request.url, "http://localhost");
    const documentId = url.searchParams.get("documentId");
    if (
      !documentId ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        documentId,
      )
    ) {
      socket.close(1008, "Valid document ID required");
      return;
    }
    const token =
      url.searchParams.get("token") || cookieValue(request, sessionCookieName);
    const user = await userFromToken(token);
    if (!user || !(await canAccess(documentId, user.id))) {
      socket.close(1008, "Authentication or document access required");
      return;
    }

    const room = getRoom(documentId);
    const role = (await canAccess(documentId, user.id, "editor"))
      ? "editor"
      : "viewer";
    socket.meta = {
      userId: user.id,
      name: user.name,
      role,
      color: ["#d97757", "#5f8f86", "#b7791f", "#6d5cae"][room.size % 4],
    };
    room.add(socket);
    const shared = await getSharedDocument(documentId);
    socket.meta.shared = shared;
    await subscribeDocumentUpdate(documentId, (message) =>
      applyRemoteUpdate(documentId, message),
    );
    socket.send(
      JSON.stringify({
        type: "init",
        document: await findDocument(documentId),
        role,
        state: encodeState(shared.doc),
        collaborators: roomPresence(documentId),
      }),
    );
    broadcastPresence(documentId);
    socket.on("message", (raw) => handleMessage(socket, documentId, raw));
    socket.on("close", () => {
      removeFromRoom(documentId, socket);
      broadcastPresence(documentId);
    });
  });
  return websocketServer;
}

async function getSharedDocument(documentId) {
  if (!documentRooms.has(documentId)) {
    const doc = new Y.Doc();
    const stored = await findDocument(documentId);
    doc.getText("content").insert(0, documentText(stored.content));
    documentRooms.set(documentId, { doc, version: stored.version });
  }
  return documentRooms.get(documentId);
}

async function handleMessage(socket, documentId, raw) {
  let message;
  try {
    message = JSON.parse(raw.toString());
  } catch {
    return;
  }
  if (message.type !== "crdt-update") return;
  if (socket.meta.role === "viewer") {
    socket.send(
      JSON.stringify({
        type: "forbidden",
        role: socket.meta.role,
        error: "Viewer access is read-only",
      }),
    );
    return;
  }
  const shared = socket.meta.shared;
  const update = Buffer.from(message.update, "base64");
  Y.applyUpdate(shared.doc, update, socket);
  await persistSharedDocument(documentId, shared, socket.meta.name);
  broadcastToRoom(
    documentId,
    { type: "crdt-update", update: message.update, author: socket.meta.name },
    socket,
  );
  publishDocumentUpdate(documentId, message.update);
}

async function applyRemoteUpdate(documentId, message) {
  if (isLocalUpdate(message)) return;
  const shared = documentRooms.get(documentId);
  if (!shared) return;
  const update = Buffer.from(message.update, "base64");
  Y.applyUpdate(shared.doc, update);
  await persistSharedDocument(documentId, shared, "Remote collaborator");
  broadcastToRoom(documentId, {
    type: "crdt-update",
    update: message.update,
    author: "Remote collaborator",
  });
}

async function persistSharedDocument(documentId, shared, author) {
  const content = sanitizeDocumentContent(
    shared.doc.getText("content").toString(),
  );
  const current = await findDocument(documentId);
  const document = await saveDocument({
    id: documentId,
    title: current.title,
    content,
    author,
    summary: "Collaborative edit",
  });
  shared.version = document.version;
}

function encodeState(doc) {
  return Buffer.from(Y.encodeStateAsUpdate(doc)).toString("base64");
}

function broadcastPresence(documentId) {
  broadcastToRoom(documentId, {
    type: "presence",
    collaborators: roomPresence(documentId),
  });
}
