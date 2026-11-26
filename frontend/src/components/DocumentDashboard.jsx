import { useMemo, useState } from "react";
import { Clock3, FileText, Plus, Search, Share2, Sparkles, Users, X } from "lucide-react";
import { createInvite } from "../services/invite-service.js";

function formatEdited(value) {
  if (!value) return "Not edited yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently edited";
  const elapsed = Date.now() - date.getTime();
  if (elapsed < 60_000) return "Edited just now";
  if (elapsed < 3_600_000) return `Edited ${Math.floor(elapsed / 60_000)}m ago`;
  if (elapsed < 86_400_000) return `Edited ${Math.floor(elapsed / 3_600_000)}h ago`;
  return `Edited ${date.toLocaleDateString()}`;
}

export function DocumentDashboard({ user, documents, onOpenDocument, onCreateDocument, onSignOut }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All documents");
  const [inviteDocument, setInviteDocument] = useState(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("editor");
  const [inviteUrl, setInviteUrl] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [creatingInvite, setCreatingInvite] = useState(false);

  const filteredDocuments = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return documents.filter((item) => {
      const matchesQuery = !normalizedQuery || item.title.toLowerCase().includes(normalizedQuery);
      const matchesFilter = filter === "All documents" ||
        (filter === "My documents" && item.role === "owner") ||
        (filter === "Shared with me" && item.role !== "owner");
      return matchesQuery && matchesFilter;
    });
  }, [documents, filter, query]);

  async function submitInvite(event) {
    event.preventDefault();
    if (!inviteDocument || !inviteEmail.trim()) return;
    setCreatingInvite(true);
    setInviteError("");
    try {
      const invite = await createInvite(inviteDocument.id, inviteEmail.trim(), inviteRole);
      const url = new URL(window.location.href);
      url.searchParams.set("invite", invite.id);
      setInviteUrl(url.toString());
      await navigator.clipboard?.writeText(url.toString());
    } catch (error) {
      setInviteError(error.message);
    } finally {
      setCreatingInvite(false);
    }
  }

  return (
    <div className="dashboard-shell">
      <header className="dashboard-topbar">
        <a className="dashboard-brand" href="#home" onClick={(event) => event.preventDefault()}>
          <span className="dashboard-brand-mark"><Sparkles size={16} /></span>
          <span>Word Collab</span>
        </a>
        <div className="dashboard-topbar-right">
          <span className="dashboard-avatar">{user?.name?.slice(0, 1) || "U"}</span>
          <span className="dashboard-user-name">{user?.name}</span>
          <button className="dashboard-signout" onClick={onSignOut}>Sign out</button>
        </div>
      </header>

      <main className="dashboard-content">
        <section className="dashboard-hero">
          <div>
            <span className="dashboard-eyebrow">YOUR WORKSPACE</span>
            <h1>Good to see you, {user?.name?.split(" ")[0] || "there"}.</h1>
            <p>Pick up where you left off, or start a fresh document.</p>
          </div>
          <button className="dashboard-create" onClick={onCreateDocument}>
            <Plus size={18} /> New blank document
          </button>
        </section>

        <section className="dashboard-library">
          <div className="library-heading">
            <div>
              <h2>Your documents</h2>
              <span>{documents.length} {documents.length === 1 ? "document" : "documents"}</span>
            </div>
            <label className="document-search">
              <Search size={16} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search documents" />
            </label>
          </div>

          <div className="document-filters" role="tablist" aria-label="Document filters">
            {["All documents", "My documents", "Shared with me"].map((item) => (
              <button key={item} role="tab" aria-selected={filter === item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>
                {item}
              </button>
            ))}
          </div>

          {filteredDocuments.length ? (
            <div className="dashboard-document-list">
              {filteredDocuments.map((item) => (
                <article className="dashboard-document-card" key={item.id}>
                  <button className="document-card-open" onClick={() => onOpenDocument(item.id)}>
                    <span className="document-card-icon"><FileText size={19} /></span>
                    <span className="document-card-main">
                      <strong>{item.title || "Untitled document"}</strong>
                      <span className="document-card-meta"><Clock3 size={13} />{formatEdited(item.updated_at)}<span className="meta-divider">·</span>Version {item.version ?? 0}</span>
                    </span>
                    <span className={`document-role-badge ${item.role === "owner" ? "owner" : "shared"}`}>
                      {item.role === "owner" ? "My document" : `Shared · ${item.role}`}
                    </span>
                  </button>
                  <div className="document-card-actions">
                    {item.role === "owner" && (
                      <button onClick={() => { setInviteDocument(item); setInviteEmail(""); setInviteUrl(""); setInviteError(""); }} title="Invite a collaborator">
                        <Share2 size={15} /><span>Invite</span>
                      </button>
                    )}
                    {item.role !== "owner" && <span className="shared-indicator"><Users size={15} />Shared with you</span>}
                    <button className="open-document-action" onClick={() => onOpenDocument(item.id)}>Open <span>→</span></button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="dashboard-empty">
              <div className="empty-document-icon"><FileText size={24} /></div>
              <h3>{query || filter !== "All documents" ? "No matching documents" : "Your workspace is ready"}</h3>
              <p>{query || filter !== "All documents" ? "Try a different search or filter." : "Create a blank document to start writing and invite collaborators when you’re ready."}</p>
              {!query && filter === "All documents" && <button className="dashboard-create secondary" onClick={onCreateDocument}><Plus size={16} />Create your first document</button>}
            </div>
          )}
        </section>
      </main>

      {inviteDocument && (
        <div className="invite-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setInviteDocument(null); }}>
          <section className="invite-modal" role="dialog" aria-modal="true" aria-labelledby="invite-heading">
            <div className="invite-modal-heading">
              <div><span className="dashboard-eyebrow">SHARE DOCUMENT</span><h2 id="invite-heading">Invite to {inviteDocument.title}</h2></div>
              <button onClick={() => setInviteDocument(null)} aria-label="Close invite dialog"><X size={19} /></button>
            </div>
            {inviteUrl ? (
              <div className="invite-success">
                <div className="invite-success-icon"><Share2 size={19} /></div>
                <strong>Invite link copied</strong>
                <p>It’s valid for this email address for 7 days. The recipient should sign in with the invited email.</p>
                <input readOnly value={inviteUrl} onFocus={(event) => event.target.select()} />
                <button className="dashboard-create" onClick={() => navigator.clipboard?.writeText(inviteUrl)}>Copy link</button>
              </div>
            ) : (
              <form className="invite-form" onSubmit={submitInvite}>
                <label>Email address<input type="email" required value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="teammate@company.com" /></label>
                <label>Permission<select value={inviteRole} onChange={(event) => setInviteRole(event.target.value)}><option value="editor">Can edit</option><option value="viewer">Can view</option></select></label>
                {inviteError && <p className="invite-error">{inviteError}</p>}
                <button className="dashboard-create" type="submit" disabled={creatingInvite}>{creatingInvite ? "Creating link…" : "Create invite link"}</button>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
