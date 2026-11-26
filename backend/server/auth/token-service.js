import jwt from "jsonwebtoken";
import {
  jwtSecret,
  sessionCookieDomain,
  sessionCookieName,
  sessionMaxAgeSeconds,
  sessionCookieSameSite,
  sessionCookieSecure,
} from "../config/runtime-config.js";

export function issueToken(userId) {
  return jwt.sign({ sub: userId }, jwtSecret, { expiresIn: "14d" });
}

export function verifyToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, jwtSecret);
  } catch {
    return null;
  }
}

export function readCookie(request, name) {
  return request.headers.cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

export function setAuthCookie(response, token) {
  const domain = sessionCookieDomain ? `; Domain=${sessionCookieDomain}` : "";
  const secure = sessionCookieSecure ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${sessionCookieName}=${token}; HttpOnly; Path=/; SameSite=${sessionCookieSameSite}; Max-Age=${sessionMaxAgeSeconds}${domain}${secure}`,
  );
}

export function clearAuthCookie(response) {
  const domain = sessionCookieDomain ? `; Domain=${sessionCookieDomain}` : "";
  const secure = sessionCookieSecure ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${sessionCookieName}=; HttpOnly; Path=/; SameSite=${sessionCookieSameSite}; Max-Age=0${domain}${secure}`,
  );
}
