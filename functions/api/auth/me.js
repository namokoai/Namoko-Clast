import { json } from "../../_utils.js";
import { ADMIN_EMAIL, getAdminSession } from "../../_auth.js";

export async function onRequestGet({ request, env }) {
  const session = await getAdminSession(request, env);
  return session
    ? json({ authenticated: true, email: ADMIN_EMAIL })
    : json({ authenticated: false }, 401);
}
