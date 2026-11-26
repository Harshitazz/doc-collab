import { Check, MessageCircle, MessageSquare, Send, Users, X } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext.jsx";

function PanelTabs({ activePanel, onSelect }) {
  return (
    <div className="panel-tabs">
      <button className={activePanel === "comments" ? "active" : ""} onClick={() => onSelect("comments")}>Comments</button>
      <button className={activePanel === "chat" ? "active" : ""} onClick={() => onSelect("chat")}>Chat</button>
      <button className={activePanel === "activity" ? "active" : ""} onClick={() => onSelect("activity")}>Activity</button>
    </div>
  );
}

function CommentThread({ comment, replies, replyTo, replyDraft, onReplyToggle, onReplyChange, onReplySubmit, onResolve }) {
  return (
    <article className={`comment-card ${comment.resolved_at ? "resolved" : ""}`}>
      <div className="comment-heading">
        <span className="comment-avatar">{comment.author?.slice(0, 1) || "?"}</span>
        <strong>{comment.author || "Collaborator"}</strong>
        <small>{new Date(comment.created_at).toLocaleDateString()}</small>
      </div>
      {comment.anchor_text && <blockquote className="comment-quote">“{comment.anchor_text}”</blockquote>}
      <p>{comment.body}</p>
      <div className="comment-actions">
        <button onClick={() => onReplyToggle(comment.id)}>Reply</button>
        <button onClick={() => onResolve(comment)}>{comment.resolved_at ? "Reopen" : "Resolve"}</button>
      </div>
      {replies.map((reply) => (
        <div className="comment-reply" key={reply.id}>
          <strong>{reply.author || "Collaborator"}</strong>
          <p>{reply.body}</p>
        </div>
      ))}
      {replyTo === comment.id && (
        <form className="comment-form reply-form" onSubmit={(event) => onReplySubmit(event, comment.id)}>
          <textarea value={replyDraft} onChange={(event) => onReplyChange(event.target.value)} placeholder="Write a reply…" maxLength={4000} />
          <button type="submit" disabled={!replyDraft.trim()}>Reply</button>
        </form>
      )}
    </article>
  );
}

function CommentsPanel({ comments, commentDraft, selectedQuote, replyTo, replyDraft, onCommentChange, onCommentSubmit, onReplyToggle, onReplyChange, onReplySubmit, onResolve }) {
  const threads = comments.filter((comment) => !comment.parent_id);
  return (
    <>
      <div className="comments-list">
        {threads.map((comment) => (
          <CommentThread
            key={comment.id}
            comment={comment}
            replies={comments.filter((reply) => reply.parent_id === comment.id)}
            replyTo={replyTo}
            replyDraft={replyDraft}
            onReplyToggle={onReplyToggle}
            onReplyChange={onReplyChange}
            onReplySubmit={onReplySubmit}
            onResolve={onResolve}
          />
        ))}
        {!comments.length && <p className="empty-comments">No comments yet. Start a conversation about this document.</p>}
      </div>
      <form className="comment-form" onSubmit={onCommentSubmit}>
        {selectedQuote && <blockquote className="selected-quote">Commenting on: “{selectedQuote}”</blockquote>}
        <textarea value={commentDraft} onChange={(event) => onCommentChange(event.target.value)} placeholder="Add a comment…" maxLength={4000} />
        <button type="submit" disabled={!commentDraft.trim()}>Post comment</button>
      </form>
    </>
  );
}

function ChatPanel({ chatMessages, chatDraft, chatListRef, onChatChange, onChatSubmit }) {
  const { collaborators } = useWorkspace();
  return (
    <>
      <div className="chat-room-note"><Users size={15} />{collaborators.length || 1} people in this document</div>
      <div className="chat-list" ref={chatListRef}>
        {chatMessages.map((message) => (
          <article className="chat-message" key={message.id}>
            <span className="comment-avatar">{message.author?.slice(0, 1) || "?"}</span>
            <div className="chat-message-content">
              <div className="chat-message-meta">
                <strong>{message.author || "Collaborator"}</strong>
                <time>{new Date(message.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
              </div>
              <p>{message.body}</p>
            </div>
          </article>
        ))}
        {!chatMessages.length && <p className="empty-comments">No messages yet. Start the conversation.</p>}
      </div>
      <form className="chat-form" onSubmit={onChatSubmit}>
        <textarea value={chatDraft} onChange={(event) => onChatChange(event.target.value)} placeholder="Message everyone…" maxLength={4000} rows={2} />
        <button type="submit" disabled={!chatDraft.trim()} aria-label="Send message"><Send size={16} /></button>
      </form>
    </>
  );
}

function ActivityPanel({ revisions }) {
  const { collaborators } = useWorkspace();
  return (
    <>
      <div className="room-status">
        <div className="status-icon"><Users size={17} /></div>
        <div>
          <strong>{collaborators.length || 1} active {collaborators.length === 1 ? "writer" : "writers"}</strong>
          <span>Everyone is working in sync</span>
        </div>
      </div>
      <div className="activity-list">
        {revisions.map((revision) => (
          <div className="activity-item" key={revision.id}>
            <div className="activity-dot" />
            <div>
              <strong>{revision.author}</strong>
              <span>{revision.summary}</span>
              <small>Version {revision.version} · just now</small>
            </div>
          </div>
        ))}
      </div>
      <div className="concurrency-note"><Check size={15} /><span>Every edit is version-checked before it reaches the room.</span></div>
    </>
  );
}

export function CollaborationPanel(props) {
  const { document } = useWorkspace();
  const { activePanel, onClose, onSelectPanel } = props;
  const title = activePanel === "chat" ? "Chat" : activePanel === "comments" ? "Comments" : "Activity";
  const eyebrow = activePanel === "chat" ? "DOCUMENT ROOM" : activePanel === "comments" ? "REVIEW THREADS" : "ROOM HISTORY";

  return (
    <aside className="activity-panel" aria-label={`${title} panel`} data-document-id={document?.id}>
      <div className="panel-heading">
        <div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>
        <button className="icon-button" onClick={onClose} aria-label="Close collaboration panel"><X size={18} /></button>
      </div>
      <PanelTabs activePanel={activePanel} onSelect={onSelectPanel} />
      {activePanel === "comments" && <CommentsPanel {...props} />}
      {activePanel === "chat" && <ChatPanel {...props} />}
      {activePanel === "activity" && <ActivityPanel {...props} />}
    </aside>
  );
}
