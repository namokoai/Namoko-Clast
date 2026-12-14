import { json, readJson } from "../../_utils.js";
import { ADMIN_EMAIL, sameOrigin, sha256 } from "../../_auth.js";

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "Invalid request origin." }, 403);
  if (!env.DB) return json({ error: "Admin database binding DB is not configured on this Worker." }, 503);
  if (typeof env.RESEND_API_KEY !== "string" || !env.RESEND_API_KEY.trim()) {
    return json({ error: "RESEND_API_KEY is missing from this Worker's runtime secrets." }, 503);
  }
  if (typeof env.OTP_PEPPER !== "string" || !env.OTP_PEPPER.trim()) {
    return json({ error: "OTP_PEPPER is missing from this Worker's runtime secrets." }, 503);
  }

  const body = await readJson(request);
  const email = String(body?.email || "").trim().toLowerCase();
  if (email !== ADMIN_EMAIL) return json({ error: "This email is not authorized." }, 403);

  await env.DB.prepare("DELETE FROM admin_otp_requests WHERE requested_at < datetime('now', '-1 day')").run();

  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS total, MAX(requested_at) AS last_sent FROM admin_otp_requests WHERE email = ? AND requested_at >= datetime('now', '-1 hour')"
  ).bind(ADMIN_EMAIL).first();
  if ((recent?.total || 0) >= 5) return json({ error: "Too many codes requested. Try again in an hour." }, 429);
  if (recent?.last_sent && Date.now() - Date.parse(recent.last_sent.replace(" ", "T") + "Z") < 60000) {
    return json({ error: "Please wait one minute before requesting another code." }, 429);
  }

  const random = new Uint32Array(1);
  crypto.getRandomValues(random);
  const code = String(random[0] % 1000000).padStart(6, "0");
  const codeHash = await sha256(`${ADMIN_EMAIL}:${code}:${env.OTP_PEPPER}`);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: env.RESEND_FROM || "Namoko Portfolio <onboarding@resend.dev>",
      to: [ADMIN_EMAIL],
      subject: "Your private sign-in code",
      text: `Your Namoko Portfolio sign-in code is ${code}. It expires in 5 minutes. If you did not request this code, you can ignore this email.`,
      html: `<div style="font-family:Arial,sans-serif;background:#0b0d16;color:#f5f3ff;padding:32px;border-radius:16px"><p style="color:#a78bfa;letter-spacing:3px;font-size:11px">NAMOKO · PRIVATE ACCESS</p><h1 style="font-size:26px">Your sign-in code</h1><p style="color:#c4c1d4">Use this one-time code to open your private workspace.</p><div style="font-size:36px;font-weight:700;letter-spacing:10px;padding:20px 0">${code}</div><p style="color:#9b98aa">Expires in 5 minutes. If you did not request this code, ignore this email.</p></div>`
    })
  });
  if (!response.ok) {
    const providerError = await response.json().catch(() => ({}));
    const detail = String(providerError?.message || providerError?.name || "Provider rejected the request.")
      .replace(/[\\r\\n]+/g, " ")
      .slice(0, 180);
    console.error("Resend email request failed:", response.status, detail);
    return json({
      error: `Resend rejected the email request (HTTP ${response.status}).`,
      detail
    }, 502);
  }

  await env.DB.prepare("DELETE FROM admin_otps WHERE email = ?").bind(ADMIN_EMAIL).run();
  await env.DB.prepare(
    "INSERT INTO admin_otps (email, code_hash, expires_at, attempts, created_at) VALUES (?, ?, datetime('now', '+5 minutes'), 0, datetime('now'))"
  ).bind(ADMIN_EMAIL, codeHash).run();
  await env.DB.prepare(
    "INSERT INTO admin_otp_requests (email, requested_at) VALUES (?, datetime('now'))"
  ).bind(ADMIN_EMAIL).run();

  return json({ ok: true, message: "A sign-in code has been sent to the administrator email." }, 200);
}

export function onRequestGet() {
  return json({ error: "Method not allowed." }, 405, { Allow: "POST" });
}
