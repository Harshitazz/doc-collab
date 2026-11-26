import { Router } from "express";
import { requireAuthentication } from "../auth/auth-middleware.js";
import { passwordMatches } from "../auth/password-service.js";
import {
  clearAuthCookie,
  issueToken,
  setAuthCookie,
} from "../auth/token-service.js";
import { createDocument } from "../documents/document-repository.js";
import {
  createUser,
  findPublicUser,
  findUserByEmail,
} from "../auth/user-repository.js";

export const authRouter = Router();

authRouter.post("/signup", async (request, response) => {
  const { email, password, name } = request.body;
  if (!email || !password || !name || password.length < 8) {
    return response
      .status(400)
      .json({ error: "Name, email, and an 8-character password are required" });
  }
  if (await findUserByEmail(email)) {
    return response
      .status(409)
      .json({ error: "An account with that email already exists" });
  }
  const user = await createUser({ email, name, password });
  const document = await createDocument({
    userId: user.id,
    author: user.name,
    title: "My first document",
  });
  setAuthCookie(response, issueToken(user.id));
  response.status(201).json({ user, documentId: document.id });
});

authRouter.post("/login", async (request, response) => {
  const userRecord = await findUserByEmail(request.body.email || "");
  if (
    !userRecord ||
    !passwordMatches(request.body.password || "", userRecord.password_hash)
  ) {
    return response.status(401).json({ error: "Invalid email or password" });
  }
  setAuthCookie(response, issueToken(userRecord.id));
  response.json({ user: await findPublicUser(userRecord.id) });
});

authRouter.post("/logout", (_request, response) => {
  clearAuthCookie(response);
  response.status(204).end();
});

authRouter.get("/me", requireAuthentication, (request, response) => {
  response.json({ user: request.user });
});
