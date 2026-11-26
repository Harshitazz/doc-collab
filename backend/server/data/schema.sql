-- Core account, document, collaboration, comment, and chat schema.
-- This file is applied on backend startup and intentionally uses idempotent DDL.
CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS revisions (
  id BIGSERIAL PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  author TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  UNIQUE (document_id, version)
);

CREATE TABLE IF NOT EXISTS document_members (
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'editor', 'viewer')),
  PRIMARY KEY (document_id, user_id)
);

CREATE TABLE IF NOT EXISTS document_invites (
  id UUID PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('editor', 'viewer')),
  inviter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  anchor_text TEXT,
  anchor_prefix TEXT,
  anchor_suffix TEXT,
  anchor_start INTEGER,
  anchor_end INTEGER,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Upgrade comments created by earlier app versions without losing existing threads.
ALTER TABLE comments ADD COLUMN IF NOT EXISTS anchor_text TEXT;
ALTER TABLE comments ADD COLUMN IF NOT EXISTS anchor_prefix TEXT;
ALTER TABLE comments ADD COLUMN IF NOT EXISTS anchor_suffix TEXT;
ALTER TABLE comments ADD COLUMN IF NOT EXISTS anchor_start INTEGER;
ALTER TABLE comments ADD COLUMN IF NOT EXISTS anchor_end INTEGER;

CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS document_members_user_idx ON document_members(user_id);
CREATE INDEX IF NOT EXISTS revisions_document_idx ON revisions(document_id, version DESC);
CREATE INDEX IF NOT EXISTS comments_document_idx ON comments(document_id, created_at ASC);
CREATE INDEX IF NOT EXISTS comments_parent_idx ON comments(parent_id, created_at ASC);
CREATE INDEX IF NOT EXISTS chat_messages_document_idx ON chat_messages(document_id, created_at DESC);
