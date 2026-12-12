export const ADMIN_EMAIL = "namoko.aiknowladge@gmail.com";
export const SESSION_COOKIE = "__Host-namoko_session";

export async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function readSessionToken(request) {
  const cookie = request.headers.get("Cookie") || "";
  const entry = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(SESSION_COOKIE + "="));
  return entry ? decodeURIComponent(entry.slice(SESSION_COOKIE.length + 1)) : "";
}

export async function getAdminSession(request, env) {
  if (!env.DB) return null;
  const token = readSessionToken(request);
  if (!token || token.length > 256) return null;
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(
    "SELECT email, expires_at FROM admin_sessions WHERE token_hash = ? AND expires_at > datetime('now')"
  ).bind(tokenHash).first();
  if (!row || String(row.email).toLowerCase() !== ADMIN_EMAIL) return null;
  return row;
}

export function sessionCookie(token, maxAge = 43200) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
}

export function sameOrigin(request) {
  const expected = new URL(request.url).origin;
  const origin = request.headers.get("Origin");
  if (origin) return origin === expected;
  const referer = request.headers.get("Referer");
  if (referer) {
    try { return new URL(referer).origin === expected; } catch { return false; }
  }
  return request.headers.get("Sec-Fetch-Site") !== "cross-site";
}

export function randomHex(bytes = 32) {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return [...data].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
