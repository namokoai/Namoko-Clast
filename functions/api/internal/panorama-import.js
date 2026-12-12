import { json } from "../../_utils.js";

const KEY = "downtown-360.png";
const MAX_BYTES = 25 * 1024 * 1024;

export async function onRequestPost({ request, env }) {
  if (!env.PANORAMA_KV || !env.PANORAMA_SOURCE_URL) {
    return json({ error: "Panorama storage is not configured." }, 503);
  }

  try {
    const existing = await env.PANORAMA_KV.get(KEY, "arrayBuffer");
    if (existing) return json({ ok: true, key: KEY, alreadyImported: true });

    const source = new URL(env.PANORAMA_SOURCE_URL);
    if (source.protocol !== "https:" || !source.hostname.endsWith("cloudfront.net")) {
      return json({ error: "Panorama source is not allowed." }, 400);
    }

    const response = await fetch(source.toString(), {
      headers: { Accept: "image/png,image/*;q=0.9,*/*;q=0.5" },
      redirect: "error"
    });
    if (!response.ok) {
      return json({ error: `Panorama source returned HTTP ${response.status}.` }, 502);
    }

    const contentType = response.headers.get("content-type") || "image/png";
    if (!contentType.startsWith("image/")) {
      return json({ error: "The panorama source is not an image." }, 415);
    }

    const bytes = await response.arrayBuffer();
    if (!bytes.byteLength || bytes.byteLength > MAX_BYTES) {
      return json({ error: "Panorama image size is invalid." }, 413);
    }

    await env.PANORAMA_KV.put(KEY, bytes, {
      metadata: {
        contentType,
        width: 1774,
        height: 887,
        source: "generated-360-panorama"
      }
    });

    return json({
      ok: true,
      key: KEY,
      contentType,
      bytes: bytes.byteLength
    });
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    const diagnostic = raw
      .replace(env.PANORAMA_SOURCE_URL || "", "[source-url]")
      .slice(0, 240);
    console.error("Panorama import failed:", diagnostic);
    return json({ error: "Panorama import failed.", diagnostic }, 502);
  }
}
