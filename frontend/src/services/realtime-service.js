const apiOrigin = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export function websocketUrl(documentId) {
  const wsOrigin = import.meta.env.VITE_WS_URL ||
    (apiOrigin
      ? apiOrigin.replace(/^http/, "ws")
      : `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}`);
  return `${wsOrigin.replace(/\/+$/, "")}/ws?documentId=${encodeURIComponent(documentId)}`;
}

export function connectToDocument(documentId) {
  return new WebSocket(websocketUrl(documentId));
}
