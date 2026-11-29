import {
  Bell,
  ChevronDown,
  Cloud,
  FileText,
  Grid2X2,
  MessageCircle,
  MessageSquare,
  Plus,
  Search,
  Share2,
  Clock3,
  Sparkles,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext.jsx";

export function WordHeader({
  activePanel,
  showDocMenu,
  onTitleChange,
  onBackToDashboard,
  onToggleDocMenu,
  onSelectDocument,
  onCreateDocument,
  onShare,
  onTogglePanel,
}) {
  const { document, documentRole, documents, collaborators, status } = useWorkspace();
  return (
    <header className="topbar word-topbar">
      <button className="word-brand" onClick={onBackToDashboard} title="Back to documents" type="button">
        <span className="app-launcher"><Grid2X2 size={17} /></span>
        <strong>Word</strong>
      </button>
      <div className="document-title-area">
        <input
          className="document-name-input"
          value={document.title}
          onChange={onTitleChange}
          disabled={documentRole === "viewer"}
          aria-label="Document name"
        />
        <Cloud size={16} className="cloud-status" />
        <button className="doc-menu-trigger" onClick={onToggleDocMenu} aria-label="Switch document" type="button">
          <ChevronDown size={14} />
        </button>
        {showDocMenu && (
          <div className="document-menu">
            <strong>Your documents</strong>
            {documents.map((item) => (
              <button key={item.id} onClick={() => onSelectDocument(item.id)} type="button">
                <FileText size={14} />{item.title}
              </button>
            ))}
            <button className="document-menu-new" onClick={onCreateDocument} type="button">
              <Plus size={14} />New document
            </button>
          </div>
        )}
      </div>
      <label className="word-search">
        <Search size={16} />
        <input aria-label="Search" placeholder="Search" />
        <kbd>⌘ K</kbd>
      </label>
      <div className="top-actions word-actions">
        <span className="save-indicator"><span className="online-dot" />{status}</span>
        <div className="presence-stack">
          {collaborators.slice(0, 4).map((person, index) => (
            <div
              key={`${person.name}-${index}`}
              className="avatar mini"
              style={{ background: person.color || ["#3978bd", "#5b9bd5", "#387e9c", "#5d6fb2"][index % 4] }}
              title={person.name}
            >
              {person.name.slice(0, 1)}
            </div>
          ))}
          {collaborators.length > 4 && <span className="avatar-overflow">+{collaborators.length - 4}</span>}
        </div>
        <button className="header-icon" title="New document" onClick={onCreateDocument} type="button"><Plus size={17} /></button>
        <button className="header-icon" title="Notifications" type="button"><Bell size={17} /></button>
        <button className="header-action" onClick={onShare} type="button"><Share2 size={14} />Share</button>
        <button className={`header-action ${activePanel === "comments" ? "selected" : ""}`} onClick={() => onTogglePanel("comments")} type="button"><MessageSquare size={14} />Comments</button>
        <button className={`header-action ${activePanel === "chat" ? "selected" : ""}`} onClick={() => onTogglePanel("chat")} type="button"><MessageCircle size={14} />Chat</button>
        <button className={`header-action ${activePanel === "activity" ? "selected" : ""}`} onClick={() => onTogglePanel("activity")} type="button"><Clock3 size={14} />Activity</button>
      </div>
    </header>
  );
}

export function RibbonTabs({ activeTab, onSelectTab }) {
  return (
    <nav className="ribbon-tabs" aria-label="Editor ribbon">
      {["File", "Home", "Insert", "Layout", "Review", "View"].map((tab) => (
        <button
          key={tab}
          className={`ribbon-tab ${activeTab === tab ? "active" : ""}`}
          onClick={() => onSelectTab(tab)}
          type="button"
        >
          {tab}
        </button>
      ))}
      <label className="tell-me"><Sparkles size={14} /><input placeholder="Tell me what you want to do" /></label>
      <span className="ribbon-spacer" />
      <span className="edit-mode-label">Editing <ChevronDown size={13} /></span>
    </nav>
  );
}
