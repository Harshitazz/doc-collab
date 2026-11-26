import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as Y from "yjs";
import { authenticate, getCurrentUser, logout } from "./services/auth-service.js";
import {
  createDocument as createDocumentRequest,
  getDocument,
  listDocuments,
  renameDocument,
} from "./services/document-service.js";
import { AuthScreen } from "./components/AuthScreen.jsx";
import { DocumentDashboard } from "./components/DocumentDashboard.jsx";
import { connectToDocument } from "./services/realtime-service.js";
import { CollaborationPanel } from "./components/CollaborationPanel.jsx";
import { DocumentCanvas } from "./components/DocumentCanvas.jsx";
import { EditorRibbon } from "./components/EditorRibbon.jsx";
import { EditorStatusBar } from "./components/EditorStatusBar.jsx";
import { RibbonTabs, WordHeader } from "./components/WordHeader.jsx";
import { acceptInvite, createInvite } from "./services/invite-service.js";
import {
  addComment,
  listComments,
  resolveComment,
} from "./services/comment-service.js";
import { listChatMessages, sendChatMessage } from "./services/chat-service.js";
import { useWorkspace, WorkspaceProvider } from "./context/WorkspaceContext.jsx";
import "./styles.css";

function App() {
  const {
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
  } = useWorkspace();
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    email: "",
    password: "",
    name: "",
  });
  const [authError, setAuthError] = useState("");
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [revisions, setRevisions] = useState([]);
  const [activePanel, setActivePanel] = useState(null);
  const [activeTab, setActiveTab] = useState("Home");
  const [showDocMenu, setShowDocMenu] = useState(false);
  const [comments, setComments] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [commentDraft, setCommentDraft] = useState("");
  const [chatDraft, setChatDraft] = useState("");
  const [selectedQuote, setSelectedQuote] = useState("");
  const [wordCount, setWordCount] = useState(0);
  const [replyTo, setReplyTo] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [zoom, setZoom] = useState(100);
  const socketRef = useRef(null);
  const editorRef = useRef(null);
  const saveTimer = useRef(null);
  const titleTimer = useRef(null);
  const sharedTextRef = useRef(null);
  const selectionAnchorRef = useRef(null);
  const chatListRef = useRef(null);

  useEffect(() => {
    getCurrentUser().then(setAuth).catch((error) => setStatus(error.message));
  }, []);
  useEffect(() => {
    if (!auth) {
      setDocumentsLoading(false);
      return;
    }
    setDocumentsLoading(true);
    listDocuments().then((items) => {
        setDocuments(items);
      }).catch((error) => setStatus(error.message))
      .finally(() => setDocumentsLoading(false));
  }, [auth]);
  useEffect(() => {
    const inviteId = new URLSearchParams(location.search).get("invite");
    if (!auth || !inviteId) return;
    window.history.replaceState({}, "", location.pathname);
    acceptInvite(inviteId)
      .then(async ({ documentId }) => {
        setDocuments(await listDocuments());
        setActiveDoc(documentId);
      })
      .catch((error) => setStatus(error.message));
  }, [auth]);
  useEffect(() => {
    if (!auth || !activeDoc) return;
    listComments(activeDoc)
      .then(setComments)
      .catch((error) => setStatus(error.message));
  }, [activeDoc, auth]);
  useEffect(() => {
    if (!auth || !activeDoc) return;
    listChatMessages(activeDoc)
      .then(setChatMessages)
      .catch((error) => setStatus(error.message));
  }, [activeDoc, auth]);
  useEffect(() => {
    if (!auth || !activeDoc) return;
    setDocument(null);
    getDocument(activeDoc).then(
      ({ document: next, revisions: history, role }) => {
        setDocument(next);
        setRevisions(history || []);
        setDocumentRole(role || "viewer");
      },
    );
    const sharedText = new Y.Doc();
    const sharedContent = sharedText.getText("content");
    sharedTextRef.current = sharedText;
    const socket = connectToDocument(activeDoc);
    socketRef.current = socket;
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === "init") {
        setDocument(message.document);
        setDocumentRole(message.role || "viewer");
        Y.applyUpdate(
          sharedText,
          Uint8Array.from(atob(message.state), (character) =>
            character.charCodeAt(0),
          ),
        );
        if (editorRef.current)
          editorRef.current.textContent = sharedContent.toString();
        const initialText = sharedContent.toString().trim();
        setWordCount(initialText ? initialText.split(/\s+/).length : 0);
        setCollaborators(message.collaborators || []);
      }
      if (message.type === "crdt-update") {
        Y.applyUpdate(
          sharedText,
          Uint8Array.from(atob(message.update), (character) =>
            character.charCodeAt(0),
          ),
        );
        setDocument((current) => ({
          ...current,
          content: sharedContent.toString(),
        }));
        if (editorRef.current)
          editorRef.current.textContent = sharedContent.toString();
        const currentText = sharedContent.toString().trim();
        setWordCount(currentText ? currentText.split(/\s+/).length : 0);
        setStatus(`${message.author} edited the document`);
      }
      if (message.type === "presence")
        setCollaborators(message.collaborators || []);
      if (message.type === "comment") {
        setComments((current) =>
          current.some((comment) => comment.id === message.comment.id)
            ? current
            : [...current, message.comment],
        );
      }
      if (message.type === "comment-resolved") {
        setComments((current) =>
          current.map((comment) =>
            comment.id === message.commentId
              ? { ...comment, resolved_at: message.resolvedAt }
              : comment,
          ),
        );
      }
      if (message.type === "chat-message") {
        setChatMessages((current) =>
          current.some((item) => item.id === message.message.id)
            ? current
            : [...current, message.message],
        );
      }
      if (message.type === "update") {
        setDocument(message.document);
        setStatus(`${message.author} saved a new version`);
      }
      if (message.type === "ack") {
        setStatus("Saved to this room");
      }
      if (message.type === "conflict") {
        setDocument(message.document);
        setStatus("Updated with the latest room version");
      }
      if (message.type === "forbidden") {
        setDocumentRole(message.role || "viewer");
        setStatus(message.error || "Viewer access is read-only");
      }
    };
    socket.onopen = () => setStatus("Connected to room");
    socket.onclose = () => setStatus("Offline changes are not synced");
    const updateListener = (update, origin) => {
      if (origin !== "local" || socket.readyState !== WebSocket.OPEN) return;
      socket.send(
        JSON.stringify({
          type: "crdt-update",
          update: btoa(String.fromCharCode(...update)),
        }),
      );
    };
    sharedText.on("update", updateListener);
    return () => socket.close();
  }, [activeDoc, auth]);

  useEffect(() => {
    if (activePanel === "chat" && chatListRef.current) {
      chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
    }
  }, [activePanel, chatMessages]);

  useEffect(() => {
    if (
      document &&
      editorRef.current &&
      editorRef.current.innerHTML !== document.content
    )
      editorRef.current.textContent = document.content.replace(/<[^>]*>/g, "");
  }, [document]);

  function queueSave() {
    if (!document || documentRole === "viewer") return;
    setStatus("Saving…");
    const nextText = editorRef.current.textContent || "";
    setWordCount(nextText.trim() ? nextText.trim().split(/\s+/).length : 0);
    const currentText =
      sharedTextRef.current?.getText("content").toString() || "";
    if (sharedTextRef.current && nextText !== currentText) {
      sharedTextRef.current.transact(() => {
        const text = sharedTextRef.current.getText("content");
        let start = 0;
        while (
          start < currentText.length &&
          start < nextText.length &&
          currentText[start] === nextText[start]
        )
          start += 1;
        let currentEnd = currentText.length;
        let nextEnd = nextText.length;
        while (
          currentEnd > start &&
          nextEnd > start &&
          currentText[currentEnd - 1] === nextText[nextEnd - 1]
        ) {
          currentEnd -= 1;
          nextEnd -= 1;
        }
        text.delete(start, currentEnd - start);
        text.insert(start, nextText.slice(start, nextEnd));
      }, "local");
    }
  }
  function exec(command, value) {
    if (documentRole === "viewer") return;
    editorRef.current?.focus();
    window.document.execCommand(command, false, value);
    queueSave();
  }
  function changeBlockStyle(style) {
    const blocks = {
      Normal: "<p>",
      "Heading 1": "<h1>",
      "Heading 2": "<h2>",
      Quote: "<blockquote>",
    };
    exec("formatBlock", blocks[style]);
  }
  function selectDocument(id) {
    setDocument(null);
    setActiveDoc(id);
    setActivePanel(null);
    setComments([]);
    setChatMessages([]);
    setSelectedQuote("");
    selectionAnchorRef.current = null;
  }
  async function createDocument(title = "Untitled document") {
    const created = await createDocumentRequest(title);
    setDocuments((current) => [
      { id: created.id, title: title || "Untitled document", version: 0, role: "owner", updated_at: new Date().toISOString() },
      ...current,
    ]);
    setDocument(null);
    setActiveDoc(created.id);
  }
  function updateTitle(event) {
    const title = event.target.value;
    setDocument((current) => ({ ...current, title }));
    setDocuments((current) =>
      current.map((item) => (item.id === activeDoc ? { ...item, title } : item)),
    );
    setStatus("Saving title…");
    window.clearTimeout(titleTimer.current);
    titleTimer.current = window.setTimeout(async () => {
      try {
        await renameDocument(activeDoc, title);
        setStatus("Title saved");
      } catch (error) {
        setStatus(error.message);
      }
    }, 500);
  }
  async function submitComment(event, parentId = null) {
    event.preventDefault();
    const body = parentId ? replyDraft : commentDraft;
    if (!body.trim()) return;
    try {
      const anchor = parentId ? null : selectionAnchorRef.current;
      const created = await addComment(activeDoc, body, parentId, anchor);
      setComments((current) => [...current, created]);
      if (parentId) {
        setReplyDraft("");
        setReplyTo(null);
      } else {
        setCommentDraft("");
        setSelectedQuote("");
        selectionAnchorRef.current = null;
      }
      setStatus("Comment posted");
    } catch (error) {
      setStatus(error.message);
    }
  }
  async function toggleResolved(comment) {
    try {
      const result = await resolveComment(activeDoc, comment.id, !comment.resolved_at);
      setComments((current) =>
        current.map((item) =>
          item.id === comment.id ? { ...item, resolved_at: result.resolved_at } : item,
        ),
      );
    } catch (error) {
      setStatus(error.message);
    }
  }
  function trackSelection() {
    const selection = window.getSelection();
    const editor = editorRef.current;
    if (!selection || !editor || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    const quote = selection.toString().trim();
    if (!quote || !editor.contains(range.commonAncestorContainer)) return;
    const prefixRange = range.cloneRange();
    prefixRange.selectNodeContents(editor);
    prefixRange.setEnd(range.startContainer, range.startOffset);
    const start = prefixRange.toString().length;
    const content = editor.innerText || "";
    const end = start + quote.length;
    selectionAnchorRef.current = {
      text: quote.slice(0, 2000),
      prefix: content.slice(Math.max(0, start - 80), start),
      suffix: content.slice(end, end + 80),
      start,
      end,
    };
    setSelectedQuote(quote);
  }
  async function submitChat(event) {
    event.preventDefault();
    const body = chatDraft.trim();
    if (!body) return;
    try {
      const message = await sendChatMessage(activeDoc, body);
      setChatMessages((current) =>
        current.some((item) => item.id === message.id)
          ? current
          : [...current, message],
      );
      setChatDraft("");
    } catch (error) {
      setStatus(error.message);
    }
  }
  async function share() {
    if (documentRole !== "owner") {
      navigator.clipboard?.writeText(location.href);
      setStatus("Room link copied");
      return;
    }
    const email = window.prompt("Invite collaborator by email");
    if (!email) return;
    const role = window.prompt("Role: editor or viewer", "editor");
    try {
      const invite = await createInvite(
        activeDoc,
        email,
        role === "viewer" ? "viewer" : "editor",
      );
      navigator.clipboard?.writeText(
        `${location.origin}${location.pathname}?invite=${invite.id}`,
      );
      setStatus("Invite link copied");
    } catch (error) {
      setStatus(error.message);
    }
  }
  async function submitAuth(event) {
    event.preventDefault();
    setAuthError("");
    try {
      setAuth(await authenticate(authMode, authForm));
    } catch (error) {
      setAuthError(error.message);
    }
  }

  if (!auth)
    return (
      <AuthScreen
        mode={authMode}
        form={authForm}
        error={authError}
        onSubmit={submitAuth}
        onChange={(field, value) =>
          setAuthForm({ ...authForm, [field]: value })
        }
        onToggleMode={() => {
          setAuthMode(authMode === "login" ? "signup" : "login");
          setAuthError("");
        }}
      />
    );
  if (!activeDoc) {
    if (documentsLoading)
      return (
        <div className="loading">
          Loading your workspace<span>•</span><span>•</span><span>•</span>
        </div>
      );
    return (
      <DocumentDashboard
        user={auth}
        documents={documents}
        onOpenDocument={selectDocument}
        onCreateDocument={() => createDocument()}
        onSignOut={async () => {
          await logout();
          setAuth(null);
          setDocuments([]);
          setDocument(null);
          setActiveDoc("");
        }}
      />
    );
  }
  if (!document)
    return (
      <div className="loading">
        Opening your workspace<span>•</span>
        <span>•</span>
        <span>•</span>
      </div>
    );
  return (
    <div className="app-shell word-app">
      <main className="main-area">
        <WordHeader
          activePanel={activePanel}
          showDocMenu={showDocMenu}
          onTitleChange={updateTitle}
          onBackToDashboard={() => setActiveDoc("")}
          onToggleDocMenu={() => setShowDocMenu((open) => !open)}
          onSelectDocument={(id) => { selectDocument(id); setShowDocMenu(false); }}
          onCreateDocument={() => { createDocument(); setShowDocMenu(false); }}
          onShare={share}
          onTogglePanel={(panel) => setActivePanel((current) => current === panel ? null : panel)}
        />
        <RibbonTabs activeTab={activeTab} onSelectTab={setActiveTab} />
        <EditorRibbon
          readOnly={documentRole === "viewer"}
          onExecute={exec}
          onBlockStyle={changeBlockStyle}
          onNewComment={() => setActivePanel("comments")}
        />
        <div className="workspace">
          <DocumentCanvas
            zoom={zoom}
            editorRef={editorRef}
            onInput={queueSave}
            onSelectionChange={trackSelection}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "s") {
                event.preventDefault();
                queueSave();
              }
            }}
          />
          {activePanel && (
            <CollaborationPanel
              activePanel={activePanel}
              onClose={() => setActivePanel(null)}
              onSelectPanel={setActivePanel}
              comments={comments}
              commentDraft={commentDraft}
              selectedQuote={selectedQuote}
              replyTo={replyTo}
              replyDraft={replyDraft}
              onCommentChange={setCommentDraft}
              onCommentSubmit={submitComment}
              onReplyToggle={(id) => setReplyTo(replyTo === id ? null : id)}
              onReplyChange={setReplyDraft}
              onReplySubmit={submitComment}
              onResolve={toggleResolved}
              chatMessages={chatMessages}
              chatDraft={chatDraft}
              chatListRef={chatListRef}
              onChatChange={setChatDraft}
              onChatSubmit={submitChat}
              revisions={revisions}
            />
          )}
        </div>
        <EditorStatusBar
          wordCount={wordCount}
          activePanel={activePanel}
          zoom={zoom}
          onTogglePanel={(panel) => setActivePanel((current) => current === panel ? null : panel)}
          onZoomChange={setZoom}
        />
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <WorkspaceProvider>
    <App />
  </WorkspaceProvider>,
);
