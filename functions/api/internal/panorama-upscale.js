import { json } from "../../_utils.js";

const KEY = "downtown-360.webp";
const MAX_BYTES = 25 * 1024 * 1024;

export async function onRequestPost({ request, env }) {
  const expectedOrigin = new URL(request.url).origin;
  if (request.headers.get("Origin") !== expectedOrigin) {
    return json({ error: "Same-origin upload required." }, 403);
  }
  if (!env.PANORAMA_KV) {
    return json({ error: "Panorama storage is unavailable." }, 503);
  }

  try {
    const existing = await env.PANORAMA_KV.get(KEY, "arrayBuffer");
    if (existing) return json({ ok: true, alreadyUploaded: true, key: KEY });

    const contentType = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
    if (contentType !== "image/webp") {
      return json({ error: "Expected an image/webp upload." }, 415);
    }

    const bytes = await request.arrayBuffer();
    if (!bytes.byteLength || bytes.byteLength > MAX_BYTES) {
      return json({ error: "The image size is outside the allowed range." }, 413);
    }

    await env.PANORAMA_KV.put(KEY, bytes, {
      metadata: {
        contentType: "image/webp",
        width: 3840,
        height: 1920,
        source: "browser-upscaled-360-panorama"
      }
    });

    return json({ ok: true, key: KEY, contentType: "image/webp", bytes: bytes.byteLength });
  } catch (error) {
    console.error("Panorama upscale upload failed:", error);
    return json({ error: "Could not store the UHD panorama." }, 502);
  }
}
