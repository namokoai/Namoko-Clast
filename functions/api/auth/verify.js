import { json, readJson } from "../../_utils.js";
import { ADMIN_EMAIL, randomHex, sameOrigin, sessionCookie, sha256 } from "../../_auth.js";

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "Invalid request origin." }, 403);
  if (!env.DB || !env.OTP_PEPPER) return json({ error: "Email sign-in is not configured." }, 503);

  const body = await readJson(request);
  const email = String(body?.email || "").trim().toLowerCase();
  const code = String(body?.code || "").trim();
  if (email !== ADMIN_EMAIL || !/^\d{6}$/.test(code)) return json({ error: "Invalid sign-in code." }, 400);

  const row = await env.DB.prepare(
    "SELECT code_hash, attempts FROM admin_otps WHERE email = ? AND expires_at > datetime('now')"
  ).bind(ADMIN_EMAIL).first();
  if (!row || row.attempts >= 5) return json({ error: "Code expired or too many attempts. Request a new one." }, 400);

  await env.DB.prepare("UPDATE admin_otps SET attempts = attempts + 1 WHERE email = ?").bind(ADMIN_EMAIL).run();
  const candidate = await sha256(`${ADMIN_EMAIL}:${code}:${env.OTP_PEPPER}`);
  if (candidate !== row.code_hash) return json({ error: "Incorrect code. Check the email and try again." }, 400);

  const token = randomHex(32);
  const tokenHash = await sha256(token);
  await env.DB.prepare("DELETE FROM admin_sessions WHERE expires_at <= datetime('now') OR email = ?").bind(ADMIN_EMAIL).run();
  await env.DB.prepare(
    "INSERT INTO admin_sessions (token_hash, email, expires_at, created_at) VALUES (?, ?, datetime('now', '+12 hours'), datetime('now'))"
  ).bind(tokenHash, ADMIN_EMAIL).run();
  await env.DB.prepare("DELETE FROM admin_otps WHERE email = ?").bind(ADMIN_EMAIL).run();

  return new Response(JSON.stringify({ ok: true, email: ADMIN_EMAIL }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Set-Cookie": sessionCookie(token)
    }
  });
}

export function onRequestGet() {
  return json({ error: "Method not allowed." }, 405, { Allow: "POST" });
}
