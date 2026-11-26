# Word Collab

A collaborative document workspace built with React/Vite, Express, PostgreSQL, WebSockets, and Yjs. The frontend and backend have independent package manifests, lockfiles, Dockerfiles, and deployment configuration, so they can be built and deployed to different servers. After login, the dashboard lists owned and shared documents; users can open/edit a previous document, create a blank one, or invite collaborators to owned documents.

## Run locally

Requirements: Node.js 22+, PostgreSQL 16+, and optionally Redis 7+ for cross-process collaboration updates.

1. Start PostgreSQL. Start Redis if you want cross-process collaboration updates.
2. In `backend/`, copy `.env.example` to `.env`, set `DATABASE_URL` and a long random `JWT_SECRET`, optionally set `REDIS_URL`, then run `npm ci` and `npm run dev`. Keep real connection strings only in this ignored `.env` file or hosting secrets—not in `.env.example`.
3. In `frontend/`, run `npm ci` and `npm run dev`. By default, Vite proxies `/api` and `/ws` to `http://localhost:3001`.
4. Open `http://localhost:5173` and create an account.

The server applies the idempotent PostgreSQL schema transactionally at startup and records the applied schema version in `schema_migrations`. PostgreSQL is the durable source for users, documents, memberships, invitations, revisions, comments, and chat messages. Redis is only an ephemeral cross-instance pub/sub bus; it is not a cache of authoritative document state or a backup. A single backend instance can collaborate without Redis; `/ready` reports whether Redis is configured and connected.

## Database schema and visible collaboration features

The idempotent PostgreSQL setup is in [backend/server/data/schema.sql](backend/server/data/schema.sql) and is applied automatically at backend startup using `DATABASE_URL`.

| Table | Purpose |
| --- | --- |
| `schema_migrations` | Applied schema version ledger |
| `users` | Accounts and password hashes |
| `documents` | Document title, text content, current version, and update time |
| `document_members` | Per-document owner/editor/viewer authorization |
| `document_invites` | Expiring email invitations and accepted status |
| `revisions` | Document revision activity and author summaries |
| `comments` | Threaded comments, resolution state, and selected-text anchors |
| `chat_messages` | Persistent per-document chat messages and authors |

Comments and chat are restricted to document members, stored in PostgreSQL, and broadcast to connected collaborators over the document WebSocket room. The frontend keeps the editor, comments, chat, and presence in one Word-style workspace.

## Deploy separately

- For multi-instance collaboration, create a managed Redis database (for example Upstash Redis or Redis Cloud) and copy its TLS connection URL into the **backend service's** `REDIS_URL` secret/environment variable. TLS URLs commonly start with `rediss://`; use the complete provider URL including username, password, host, and port. Never place this secret in frontend `VITE_*` variables. PostgreSQL remains the durable source of truth.
- Enable the PostgreSQL provider's automated backups/PITR and test restores. The app no longer writes hourly JSON table dumps to disk. Existing files in `backups/` are retained as a legacy recovery archive and are not imported automatically; the connected PostgreSQL database is the live source of truth. Redis contents are intentionally not migrated because they are transient broadcasts, not document data.


## Frontend organization

- `frontend/src/services/api-client.js` is the shared credentialed HTTP client and response/error handler.
- `frontend/src/services/*-service.js` groups auth, document, comment, chat, invite, and WebSocket operations by feature. Components should call these services rather than using `fetch` directly.
- `frontend/src/context/WorkspaceContext.jsx` holds global session and document-room state shared by the editor header, canvas, and collaboration panels. Keep transient UI state local to the component that owns it.
- `frontend/src/components/` contains reusable Word ribbon, canvas, header, status, and collaboration panel UI.

## Run with Docker Compose

Set `JWT_SECRET` in the root environment or `.env`, then run `docker compose up --build`. Compose builds independent frontend and backend services; the frontend is at `http://localhost:8080` and the API at `http://localhost:3001`. PostgreSQL and Redis use named volumes for local development. For a managed Redis, set `REDIS_URL` in the backend environment. Set `DATABASE_SSL=true` when connecting to a PostgreSQL service that requires TLS.

## API overview

- `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/documents`, `POST /api/documents`, `GET /api/documents/:id`, `PATCH /api/documents/:id`
- `GET /api/documents/:id/comments`, `POST /api/documents/:id/comments`, `PATCH /api/documents/:id/comments/:commentId`
- `GET /api/documents/:id/chat`, `POST /api/documents/:id/chat`
- `POST /api/documents/:id/invites`, `POST /api/documents/invites/:inviteId/accept`
- `GET /health`, `GET /ready`, and authenticated collaboration at `/ws`

## Notes

This is a deployable MVP foundation, not a claim of full enterprise readiness. Before serving production workloads, add automated integration/e2e tests, rate limiting, structured observability, database migration tooling, and operational restore testing. Collaborative editing currently synchronizes document text through Yjs; rich-text formatting, offline persistence, cursor selections, and export/import workflows still need a structured editor/collaboration-provider implementation.