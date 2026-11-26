import { randomUUID } from "node:crypto";
import { runQuery, runTransaction } from "../data/database.js";

const starterContent = "<p>Start writing here...</p>";

export async function findDocument(id) {
  return (await runQuery("SELECT * FROM documents WHERE id = $1", [id]))[0];
}

export async function listDocumentsForUser(userId) {
  return runQuery(
    "SELECT d.id, d.title, d.version, d.updated_at, m.role FROM documents d JOIN document_members m ON m.document_id = d.id WHERE m.user_id = $1 ORDER BY d.updated_at DESC",
    [userId],
  );
}

export async function findMembership(documentId, userId) {
  return (
    await runQuery(
      "SELECT role FROM document_members WHERE document_id = $1 AND user_id = $2",
      [documentId, userId],
    )
  )[0];
}

export async function canAccess(documentId, userId, minimumRole = "viewer") {
  const membership = await findMembership(documentId, userId);
  const roleLevels = { viewer: 1, editor: 2, owner: 3 };
  return membership && roleLevels[membership.role] >= roleLevels[minimumRole];
}

export async function listRevisions(documentId) {
  return runQuery(
    "SELECT * FROM revisions WHERE document_id = $1 ORDER BY version DESC LIMIT 8",
    [documentId],
  );
}

export async function listComments(documentId) {
  return runQuery(
    "SELECT c.id, c.document_id, c.parent_id, c.body, c.anchor_text, c.anchor_prefix, c.anchor_suffix, c.anchor_start, c.anchor_end, c.resolved_at, c.created_at, u.id AS user_id, u.name AS author FROM comments c JOIN users u ON u.id = c.user_id WHERE c.document_id = $1 ORDER BY c.created_at ASC",
    [documentId],
  );
}

export async function createComment({ documentId, userId, body, parentId, anchor }) {
  if (parentId) {
    const parent = (
      await runQuery(
        "SELECT id FROM comments WHERE id = $1 AND document_id = $2",
        [parentId, documentId],
      )
    )[0];
    if (!parent) return null;
  }
  const id = randomUUID();
  const rows = await runQuery(
    "INSERT INTO comments (id, document_id, user_id, parent_id, body, anchor_text, anchor_prefix, anchor_suffix, anchor_start, anchor_end) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id, document_id, parent_id, body, anchor_text, anchor_prefix, anchor_suffix, anchor_start, anchor_end, resolved_at, created_at",
    [
      id,
      documentId,
      userId,
      parentId || null,
      body,
      anchor?.text || null,
      anchor?.prefix || null,
      anchor?.suffix || null,
      anchor?.start ?? null,
      anchor?.end ?? null,
    ],
  );
  return { ...rows[0], user_id: userId };
}

export async function listChatMessages(documentId, limit = 100) {
  return runQuery(
    "SELECT * FROM (SELECT m.id, m.document_id, m.body, m.created_at, u.id AS user_id, u.name AS author FROM chat_messages m JOIN users u ON u.id = m.user_id WHERE m.document_id = $1 ORDER BY m.created_at DESC LIMIT $2) recent ORDER BY recent.created_at ASC",
    [documentId, limit],
  );
}

export async function createChatMessage({ documentId, userId, body }) {
  const id = randomUUID();
  const rows = await runQuery(
    "INSERT INTO chat_messages (id, document_id, user_id, body) VALUES ($1, $2, $3, $4) RETURNING id, document_id, user_id, body, created_at",
    [id, documentId, userId, body],
  );
  return { ...rows[0], author: (await findPublicAuthor(userId)) };
}

async function findPublicAuthor(userId) {
  return (await runQuery("SELECT name FROM users WHERE id = $1", [userId]))[0]?.name;
}

export async function setCommentResolved(documentId, commentId, resolved) {
  const rows = await runQuery(
    "UPDATE comments SET resolved_at = CASE WHEN $3 THEN COALESCE(resolved_at, NOW()) ELSE NULL END WHERE id = $1 AND document_id = $2 RETURNING id, resolved_at",
    [commentId, documentId, resolved],
  );
  return rows[0] || null;
}

export async function updateDocumentTitle({ id, title, author }) {
  const current = await findDocument(id);
  if (!current) return null;
  return saveDocument({
    id,
    title,
    content: current.content,
    author,
    summary: "Renamed document",
  });
}

export async function createDocument({
  userId,
  author,
  title = "Untitled document",
}) {
  const id = randomUUID();
  const now = new Date();
  await runTransaction(async (client) => {
    await client.query(
      "INSERT INTO documents (id, title, content, version, updated_at) VALUES ($1, $2, $3, 0, $4)",
      [id, title, starterContent, now],
    );
    await client.query(
      "INSERT INTO document_members (document_id, user_id, role) VALUES ($1, $2, 'owner')",
      [id, userId],
    );
    await client.query(
      "INSERT INTO revisions (document_id, version, author, summary, created_at) VALUES ($1, 0, $2, 'Created document', $3)",
      [id, author, now],
    );
  });
  return findDocument(id);
}

export async function saveDocument({ id, title, content, author, summary }) {
  return runTransaction(async (client) => {
    const current = (
      await client.query(
        "SELECT version FROM documents WHERE id = $1 FOR UPDATE",
        [id],
      )
    ).rows[0];
    const nextVersion = current.version + 1;
    const now = new Date();
    await client.query(
      "UPDATE documents SET title = $1, content = $2, version = $3, updated_at = $4 WHERE id = $5",
      [title, content, nextVersion, now, id],
    );
    await client.query(
      "INSERT INTO revisions (document_id, version, author, summary, created_at) VALUES ($1, $2, $3, $4, $5)",
      [id, nextVersion, author, summary || "Edited document", now],
    );
    return (await client.query("SELECT * FROM documents WHERE id = $1", [id]))
      .rows[0];
  });
}

export async function createInvite({ documentId, email, role, inviterId }) {
  const id = randomUUID();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
  await runQuery(
    "INSERT INTO document_invites (id, document_id, email, role, inviter_id, expires_at) VALUES ($1, $2, $3, $4, $5, $6)",
    [id, documentId, email.toLowerCase(), role, inviterId, expiresAt],
  );
  return { id, documentId, email: email.toLowerCase(), role, expiresAt };
}

export async function acceptInvite(inviteId, userId, email) {
  return runTransaction(async (client) => {
    const invite = (
      await client.query(
        "SELECT * FROM document_invites WHERE id = $1 AND email = $2 AND accepted_at IS NULL AND expires_at > NOW()",
        [inviteId, email.toLowerCase()],
      )
    ).rows[0];
    if (!invite) return null;
    await client.query(
      "INSERT INTO document_members (document_id, user_id, role) VALUES ($1, $2, $3) ON CONFLICT (document_id, user_id) DO UPDATE SET role = EXCLUDED.role",
      [invite.document_id, userId, invite.role],
    );
    await client.query(
      "UPDATE document_invites SET accepted_at = NOW() WHERE id = $1",
      [inviteId],
    );
    return invite;
  });
}
