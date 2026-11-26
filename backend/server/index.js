import cors from "cors";
import express from "express";
import { createServer } from "node:http";
import { corsOrigins, port } from "./config/runtime-config.js";
import { authRouter } from "./routes/auth-routes.js";
import { documentRouter } from "./routes/document-routes.js";
import { createCollaborationServer } from "./collaboration/websocket-server.js";
import { redisStatus } from "./collaboration/redis-bus.js";
import { closeDatabase, initializeDatabase, pool } from "./data/database.js";

const app = express();
const httpServer = createServer(app);

if (process.env.NODE_ENV === "production" && (process.env.JWT_SECRET || "").length < 32) {
  throw new Error("JWT_SECRET must be set to at least 32 characters in production");
}
if (process.env.NODE_ENV === "production" && !process.env.CORS_ORIGINS) {
  throw new Error("CORS_ORIGINS must list the deployed frontend origin in production");
}

await initializeDatabase();

app.use(
  cors({
    credentials: true,
    origin(origin, callback) {
      callback(null, !origin || corsOrigins.includes(new URL(origin).origin));
    },
  }),
);
app.use(express.json());
app.get("/health", (_request, response) => response.json({ status: "ok" }));
app.get("/ready", async (_request, response) => {
  try {
    await pool.query("SELECT 1");
    const redis = redisStatus();
    response.json({
      status: "ready",
      database: "postgres",
      redis: redis.connected,
      redisConfigured: redis.configured,
    });
  } catch {
    response.status(503).json({ status: "unavailable" });
  }
});
app.use("/api/auth", authRouter);
app.use("/api/documents", documentRouter);

createCollaborationServer(httpServer, corsOrigins);

httpServer.listen(port, () => {
  console.log(`Folio server listening on http://localhost:${port}`);
});

process.on("SIGTERM", async () => {
  httpServer.close();
  await closeDatabase();
  process.exit(0);
});
