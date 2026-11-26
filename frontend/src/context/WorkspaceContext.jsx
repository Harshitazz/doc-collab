import { createContext, useContext, useMemo, useState } from "react";

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children }) {
  const [auth, setAuth] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [document, setDocument] = useState(null);
  const [documentRole, setDocumentRole] = useState("viewer");
  const [collaborators, setCollaborators] = useState([]);
  const [activeDoc, setActiveDoc] = useState("welcome");
  const [status, setStatus] = useState("Saved to this room");

  const value = useMemo(() => ({
    auth,
    setAuth,
    documents,
    setDocuments,
    document,
    setDocument,
    documentRole,
    setDocumentRole,
    collaborators,
    setCollaborators,
    activeDoc,
    setActiveDoc,
    status,
    setStatus,
  }), [auth, documents, document, documentRole, collaborators, activeDoc, status]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return context;
}
