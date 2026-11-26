import { Wifi } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext.jsx";

export function DocumentCanvas({
  zoom,
  editorRef,
  onInput,
  onSelectionChange,
  onKeyDown,
}) {
  const { documentRole } = useWorkspace();
  return (
    <section className="paper-wrap">
      <div className="document-meta">
        <span className="live-pill"><Wifi size={13} />{documentRole === "viewer" ? "VIEW ONLY" : "LIVE ROOM"}</span>
        <span>Last edited just now</span>
      </div>
      <div className="paper" style={{ zoom: `${zoom}%` }}>
        <div
          ref={editorRef}
          className="editor"
          contentEditable={documentRole !== "viewer"}
          suppressContentEditableWarning
          onInput={onInput}
          onMouseUp={onSelectionChange}
          onKeyUp={onSelectionChange}
          onKeyDown={onKeyDown}
        />
      </div>
      <div className="paper-footer"><span>Word Collab workspace</span><span>Page 1 of 1</span></div>
    </section>
  );
}
