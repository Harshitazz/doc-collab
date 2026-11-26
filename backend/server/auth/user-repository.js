import { randomUUID } from "node:crypto";
import { runQuery } from "../data/database.js";
import { hashPassword } from "./password-service.js";

export async function findUserByEmail(email) {
  return (
    await runQuery("SELECT * FROM users WHERE email = $1", [
      email.toLowerCase(),
    ])
  )[0];
}

export async function findPublicUser(id) {
  return (
    await runQuery("SELECT id, email, name FROM users WHERE id = $1", [id])
  )[0];
}

export async function createUser({ email, name, password }) {
  const id = randomUUID();
  await runQuery(
    "INSERT INTO users (id, email, name, password_hash, created_at) VALUES ($1, $2, $3, $4, NOW())",
    [id, email.toLowerCase(), name.trim(), hashPassword(password)],
  );
  return findPublicUser(id);
}
