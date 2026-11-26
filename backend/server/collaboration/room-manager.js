const rooms = new Map();

export function getRoom(documentId) {
  if (!rooms.has(documentId)) rooms.set(documentId, new Set());
  return rooms.get(documentId);
}

export function broadcastToRoom(documentId, payload, excludedSocket) {
  for (const client of getRoom(documentId)) {
    if (client !== excludedSocket && client.readyState === 1) {
      client.send(JSON.stringify(payload));
    }
  }
}

export function roomPresence(documentId) {
  return [...getRoom(documentId)].map((client) => client.meta);
}

export function removeFromRoom(documentId, socket) {
  getRoom(documentId).delete(socket);
}
