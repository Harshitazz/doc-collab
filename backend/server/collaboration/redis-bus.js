import Redis from "ioredis";
import { randomUUID } from "node:crypto";

const instanceId = randomUUID();
const publisher = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL)
  : null;
const subscriber = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL)
  : null;
const listeners = new Map();

if (subscriber) {
  subscriber.on("message", (channel, payload) => {
    const listener = listeners.get(channel);
    if (listener) listener(JSON.parse(payload));
  });
}

export async function subscribeDocument(documentId, listener) {
  const channel = channelFor(documentId);
  if (!subscriber || listeners.has(channel)) return;
  listeners.set(channel, listener);
  await subscriber.subscribe(channel);
}

export async function publishDocumentUpdate(documentId, update) {
  if (publisher)
    await publisher.publish(
      channelFor(documentId),
      JSON.stringify({ instanceId, update }),
    );
}

export function isLocalUpdate(message) {
  return message.instanceId === instanceId;
}

function channelFor(documentId) {
  return `folio:document:${documentId}`;
}

export async function closeRedis() {
  await Promise.all([publisher?.quit(), subscriber?.quit()].filter(Boolean));
}
