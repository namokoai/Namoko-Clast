import { json } from "./_utils.js";
import { getAdminSession } from "./_auth.js";

export async function onRequest({ request, env, next }) {
  const pathname = new URL(request.url).pathname;
  const privateApi = pathname === "/api/admin" || pathname.startsWith("/api/admin/");
  if (!privateApi) return next();

  const session = await getAdminSession(request, env);
  if (!session) return json({ error: "Session expired. Please sign in again." }, 401);

  const response = await next();
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "private, no-store, max-age=0");
  headers.set("Pragma", "no-cache");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
