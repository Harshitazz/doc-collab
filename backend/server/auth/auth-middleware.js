import { findPublicUser } from "./user-repository.js";
import { readCookie, verifyToken } from "./token-service.js";
import { sessionCookieName } from "../config/runtime-config.js";

export async function userFromRequest(request) {
  const token = readCookie(request, sessionCookieName);
  const claims = verifyToken(token);
  return claims ? findPublicUser(claims.sub) : null;
}

export async function requireAuthentication(request, response, next) {
  const user = await userFromRequest(request);
  if (!user)
    return response.status(401).json({ error: "Authentication required" });
  request.user = user;
  next();
}
