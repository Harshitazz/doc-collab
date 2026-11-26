import { mkdirSync, writeFileSync } from "node:fs";
import { backupDirectory } from "../config/runtime-config.js";
import { pool } from "./database.js";

const tables = [
  "users",
  "documents",
  "revisions",
  "document_members",
  "document_invites",
];

export async function backupDatabase() {
  mkdirSync(backupDirectory, { recursive: true });
  const snapshot = {};
  for (const table of tables) {
    snapshot[table] = (await pool.query(`SELECT * FROM ${table}`)).rows;
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  writeFileSync(
    `${backupDirectory}/folio-${stamp}.json`,
    JSON.stringify(snapshot, null, 2),
  );
}

export function startBackupSchedule(intervalMs = 1000 * 60 * 60) {
  backupDatabase().catch(console.error);
  return setInterval(() => backupDatabase().catch(console.error), intervalMs);
}
