import { json } from "../functions/_utils.js";
import { onRequest as adminMiddleware } from "../functions/_middleware.js";

import { onRequestGet as getAnswers } from "../functions/api/answers.js";
import { onRequestGet as getQuestions, onRequestPost as postQuestion } from "../functions/api/questions.js";
import { onRequestGet as getAdminInbox } from "../functions/api/admin/inbox.js";
import { onRequestGet as getAdminReply, onRequestPost as postAdminReply } from "../functions/api/admin/reply.js";
import { onRequestGet as getAdminDelete, onRequestPost as postAdminDelete } from "../functions/api/admin/delete.js";
import { onRequestGet as getAuthRequest, onRequestPost as postAuthRequest } from "../functions/api/auth/request.js";
import { onRequestGet as getAuthVerify, onRequestPost as postAuthVerify } from "../functions/api/auth/verify.js";
import { onRequestGet as getAuthMe } from "../functions/api/auth/me.js";
import { onRequestGet as getAuthLogout, onRequestPost as postAuthLogout } from "../functions/api/auth/logout.js";

const routes = {
  "/api/answers": { GET: getAnswers },
  "/api/questions": { GET: getQuestions, POST: postQuestion },
  "/api/admin/inbox": { GET: getAdminInbox },
  "/api/admin/reply": { GET: getAdminReply, POST: postAdminReply },
  "/api/admin/delete": { GET: getAdminDelete, POST: postAdminDelete },
  "/api/auth/request": { GET: getAuthRequest, POST: postAuthRequest },
  "/api/auth/verify": { GET: getAuthVerify, POST: postAuthVerify },
  "/api/auth/me": { GET: getAuthMe },
  "/api/auth/logout": { GET: getAuthLogout, POST: postAuthLogout }
};

async function dispatchApi(request, env, ctx) {
  const url = new URL(request.url);
  const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
  const route = routes[pathname];
  const handler = route?.[request.method];

  const dispatch = async () => {
    if (!route) return json({ error: "Not found." }, 404);
    if (!handler) return json(
      { error: "Method not allowed." },
      405,
      { Allow: Object.keys(route).join(", ") }
    );

    return handler({
      request,
      env,
      params: {},
      data: {},
      waitUntil: (promise) => ctx.waitUntil(promise)
    });
  };

  // Protect the entire admin API namespace, including unknown paths, before dispatch.
  if (pathname === "/api/admin" || pathname.startsWith("/api/admin/")) {
    return adminMiddleware({ request, env, next: dispatch });
  }
  return dispatch();
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return dispatchApi(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller, env, ctx) {
    if (!env.DB) throw new Error("D1 binding DB is required for inbox cleanup.");
    ctx.waitUntil(
      env.DB.prepare(
        "DELETE FROM messages WHERE status != 'published' AND created_at <= datetime('now', '-7 days')"
      ).run()
    );
  }
};
