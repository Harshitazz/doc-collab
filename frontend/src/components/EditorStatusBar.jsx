import { MessageCircle, MessageSquare } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext.jsx";

export function EditorStatusBar({ wordCount, activePanel, zoom, onTogglePanel, onZoomChange }) {
  const { collaborators } = useWorkspace();
  const collaboratorsCount = collaborators.length || 1;
  return (
    <footer className="statusbar">
      <div className="statusbar-left">
        <span>Page 1 of 1</span>
        <span>{wordCount} words</span>
        <span>English (U.S.)</span>
        <span><span className="online-dot" /> {collaboratorsCount} in room</span>
      </div>
      <div className="statusbar-actions">
        <button className={`status-action ${activePanel === "comments" ? "active" : ""}`} onClick={() => onTogglePanel("comments")}><MessageSquare size={14} />Comments</button>
        <button className={`status-action ${activePanel === "chat" ? "active" : ""}`} onClick={() => onTogglePanel("chat")}><MessageCircle size={14} />Chat</button>
      </div>
      <div className="zoom-control">
        <button onClick={() => onZoomChange(Math.max(75, zoom - 10))} aria-label="Zoom out">−</button>
        <span>{zoom}%</span>
        <button onClick={() => onZoomChange(Math.min(125, zoom + 10))} aria-label="Zoom in">+</button>
      </div>
    </footer>
  );
}
