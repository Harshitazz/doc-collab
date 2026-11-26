export const databaseUrl =
  process.env.DATABASE_URL || "postgres://folio:folio@localhost:5432/folio";
export const backupDirectory = process.env.BACKUP_DIRECTORY || "backups";
export const port = Number(process.env.PORT || 3001);
export const jwtSecret =
  process.env.JWT_SECRET || "replace-this-secret-in-production";
export const sessionCookieName = "folio_session";
export const sessionMaxAgeSeconds = 60 * 60 * 24 * 14;
export const sessionCookieSameSite = process.env.SESSION_COOKIE_SAME_SITE || "Lax";
export const sessionCookieSecure =
  process.env.SESSION_COOKIE_SECURE === "true" ||
  sessionCookieSameSite.toLowerCase() === "none";
export const sessionCookieDomain = process.env.SESSION_COOKIE_DOMAIN || "";
export const redisUrl = process.env.REDIS_URL || "";
export const corsOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)
  .map((origin) => new URL(origin).origin);
