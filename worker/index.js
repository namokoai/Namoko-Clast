import { json } from "../functions/_utils.js";
import { onRequest as adminMiddleware } from "../functions/_middleware.js";

import { onRequestGet as getAnswers } from "../functions/api/answers.js";
import { onRequestPost as postQuestion } from "../functions/api/questions.js";
import { onRequestGet as getAdminInbox } from "../functions/api/admin/inbox.js";
import { onRequestPost as postAdminReply } from "../functions/api/admin/reply.js";
import { onRequestPost as postAdminDelete } from "../functions/api/admin/delete.js";
import { onRequestPost as postAuthRequest } from "../functions/api/auth/request.js";
import { onRequestPost as postAuthVerify } from "../functions/api/auth/verify.js";
import { onRequestGet as getAuthMe } from "../functions/api/auth/me.js";
import { onRequestPost as postAuthLogout } from "../functions/api/auth/logout.js";

const routes = {
  "/api/answers": { GET: getAnswers },
  "/api/questions": { POST: postQuestion },
  "/api/admin/inbox": { GET: getAdminInbox },
  "/api/admin/reply": { POST: postAdminReply },
  "/api/admin/delete": { POST: postAdminDelete },
  "/api/auth/request": { POST: postAuthRequest },
  "/api/auth/verify": { POST: postAuthVerify },
  "/api/auth/me": { GET: getAuthMe },
  "/api/auth/logout": { POST: postAuthLogout },
};

async function dispatchApi(request, env, ctx) {
  const url = new URL(request.url);
  const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
  const route = routes[pathname];
  const handler = route?.[request.method];

  const dispatch = async () => {
    if (!route || !handler) return json({ error: "Not found." }, 404);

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
    if (url.pathname === "/panorama/downtown-360.png" && request.method === "GET") {
      if (!env.PANORAMA_KV?.getWithMetadata) return new Response("Panorama storage is unavailable.", { status: 503 });
      const image = await env.PANORAMA_KV.getWithMetadata("downtown-360.png", { type: "arrayBuffer" });
      if (!image.value) return new Response("Panorama not found.", { status: 404 });
      return new Response(image.value, {
        headers: {
          "Content-Type": image.metadata?.contentType || "image/png",
          "Cache-Control": "public, max-age=31536000, immutable",
          "X-Content-Type-Options": "nosniff",
          "Access-Control-Allow-Origin": "*"
        }
      });
    }
    if (url.pathname === "/panorama/downtown-360.webp" && request.method === "GET") {
      if (!env.PANORAMA_KV?.getWithMetadata) return new Response("Panorama storage is unavailable.", { status: 503 });
      const image = await env.PANORAMA_KV.getWithMetadata("downtown-360.webp", { type: "arrayBuffer" });
      if (!image.value) return new Response("UHD panorama not found.", { status: 404 });
      return new Response(image.value, {
        headers: {
          "Content-Type": image.metadata?.contentType || "image/webp",
          "Cache-Control": "public, max-age=31536000, immutable",
          "X-Content-Type-Options": "nosniff",
          "Access-Control-Allow-Origin": "*"
        }
      });
    }
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return dispatchApi(request, env, ctx);
    }
    const assets = env.ASSETS;
    if (!assets || typeof assets.fetch !== "function") {
      console.error("Static assets binding ASSETS is unavailable in this runtime.");
      return new Response("Static assets are unavailable in this preview environment.", {
        status: 503,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff"
        }
      });
    }
    return assets.fetch(request);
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
