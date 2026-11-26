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
const subscribedChannels = new Set();

for (const [name, client] of [["publisher", publisher], ["subscriber", subscriber]]) {
  if (!client) continue;
  let reportedUnavailable = false;
  client.on("error", (error) => {
    if (reportedUnavailable) return;
    reportedUnavailable = true;
    console.warn(`Redis ${name} unavailable: ${error.message}`);
  });
  client.on("ready", () => {
    reportedUnavailable = false;
    if (name === "subscriber") {
      for (const channel of listeners.keys()) subscribeChannel(channel);
    }
  });
}

if (subscriber) {
  subscriber.on("message", (channel, payload) => {
    const listener = listeners.get(channel);
    if (!listener) return;
    try {
      Promise.resolve(listener(JSON.parse(payload))).catch((error) => {
        console.error("Redis document update handler failed:", error.message);
      });
    } catch (error) {
      console.error("Invalid Redis document update:", error.message);
    }
  });
}

export async function subscribeDocument(documentId, listener) {
  const channel = channelFor(documentId);
  listeners.set(channel, listener);
  await subscribeChannel(channel);
}

export async function publishDocumentUpdate(documentId, update) {
  if (!publisher || publisher.status !== "ready") return false;
  try {
    await publisher.publish(
      channelFor(documentId),
      JSON.stringify({ instanceId, update }),
    );
    return true;
  } catch (error) {
    console.warn("Redis update publish failed; local editing continues:", error.message);
    return false;
  }
}

export function redisStatus() {
  return {
    configured: Boolean(publisher && subscriber),
    connected: Boolean(
      publisher?.status === "ready" && subscriber?.status === "ready",
    ),
  };
}

export function isLocalUpdate(message) {
  return message.instanceId === instanceId;
}

function channelFor(documentId) {
  return `folio:document:${documentId}`;
}

async function subscribeChannel(channel) {
  if (
    !subscriber ||
    subscriber.status !== "ready" ||
    subscribedChannels.has(channel)
  ) {
    return false;
  }
  try {
    await subscriber.subscribe(channel);
    subscribedChannels.add(channel);
    return true;
  } catch (error) {
    console.warn("Redis document subscription deferred:", error.message);
    return false;
  }
}

export async function closeRedis() {
  await Promise.all([publisher?.quit(), subscriber?.quit()].filter(Boolean));
}
