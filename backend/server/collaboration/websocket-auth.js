import { findPublicUser } from "../auth/user-repository.js";
import { readCookie, verifyToken } from "../auth/token-service.js";

export { readCookie as cookieValue };

export async function userFromToken(token) {
  const claims = verifyToken(token);
  return claims ? findPublicUser(claims.sub) : null;
}
