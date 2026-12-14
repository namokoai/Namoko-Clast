import test from "node:test";
import assert from "node:assert/strict";
import { validateAnswer, validateQuestion } from "../functions/_utils.js";

test("accepts a valid question and trims whitespace", () => {
  assert.equal(validateQuestion("  This is a valid question?  "), "This is a valid question?");
});

test("rejects questions outside the allowed length", () => {
  assert.equal(validateQuestion("short"), null);
  assert.equal(validateQuestion("x".repeat(2001)), null);
  assert.equal(validateQuestion(null), null);
});

test("accepts valid answers and rejects invalid answers", () => {
  assert.equal(validateAnswer("A helpful answer."), "A helpful answer.");
  assert.equal(validateAnswer(" "), null);
  assert.equal(validateAnswer("x".repeat(5001)), null);
});


import { readFileSync } from "node:fs";

test("portfolio loads Cloudflare Turnstile using the build-time site key", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes("https://challenges.cloudflare.com/turnstile/v0/api.js"));
  assert.ok(html.includes('data-sitekey="%VITE_TURNSTILE_SITE_KEY%"'));
  assert.ok(html.includes('data-callback="portfolioTurnstileSuccess"'));
});

test("Studio has manual save, styling, and persistent image storage", () => {
  const html = readFileSync(new URL("../p9x4m/index.html", import.meta.url), "utf8");
  const js = readFileSync(new URL("../src/studio.js", import.meta.url), "utf8");
  const storage = readFileSync(new URL("../src/studio-storage.js", import.meta.url), "utf8");
  assert.ok(html.includes('id="save-draft"'));
  assert.ok(html.includes('href="/src/studio.css"'));
  assert.ok(js.includes("saveStudioImage"));
  assert.ok(js.includes("portfolio-studio-live-preview"));
  assert.ok(storage.includes("indexedDB.open"));
});


test("Worker preview handles missing asset and panorama bindings without TypeError", () => {
  const worker = readFileSync(new URL("../worker/index.js", import.meta.url), "utf8");
  assert.ok(worker.includes('const assets = env.ASSETS'));
  assert.ok(worker.includes('typeof assets.fetch !== "function"'));
  assert.ok(worker.includes("Static assets are unavailable in this preview environment."));
  assert.ok(worker.includes("!env.PANORAMA_KV?.getWithMetadata"));
});

test("OTP reports the exact missing runtime secret and safely surfaces Resend rejection", () => {
  const auth = readFileSync(new URL("../functions/api/auth/request.js", import.meta.url), "utf8");
  assert.ok(auth.includes("RESEND_API_KEY is missing from this Worker's runtime secrets."));
  assert.ok(auth.includes("OTP_PEPPER is missing from this Worker's runtime secrets."));
  assert.ok(auth.includes("Resend rejected the email request (HTTP"));
  assert.ok(auth.includes('console.error("Resend email request failed:"'));
});

test("Private Q&A workspace uses OTP auth and a server-side session gate", () => {
  const html = readFileSync(new URL("../n7k4/index.html", import.meta.url), "utf8");
  const admin = readFileSync(new URL("../src/admin.js", import.meta.url), "utf8");
  const middleware = readFileSync(new URL("../functions/_middleware.js", import.meta.url), "utf8");
  assert.ok(html.includes('name="robots" content="noindex,nofollow,noarchive"'));
  assert.ok(admin.includes("/api/auth/request"));
  assert.ok(admin.includes("/api/auth/verify"));
  assert.ok(middleware.includes("getAdminSession"));
  assert.ok(middleware.includes('pathname.startsWith("/api/admin/")'));
});


test("Turnstile token survives a callback that fires before the app module", () => {
  const js = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.ok(js.includes('turnstileToken = turnstileToken || window.__portfolioTurnstileToken || ""'));
  assert.ok(js.includes('window.__portfolioTurnstileToken || ""'));
});

test("Portfolio exposes 360-degree photo camera controls, not movement overlays", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes('data-view="street"'));
  assert.ok(html.includes('data-view="left"'));
  assert.ok(html.includes('data-view="right"'));
  assert.ok(html.includes('data-view="reset"'));
  assert.ok(!html.includes('data-view="aerial"'));
  assert.ok(!html.includes('class="walk-pad"'));
  assert.ok(!html.includes('data-move='));
});

test("City scene is a real-photo 360 panorama rendered on a 3D sphere", () => {
  const city = readFileSync(new URL("../src/city/city.js", import.meta.url), "utf8");
  assert.ok(city.includes('PANORAMA_URL = "/panorama/downtown-360.webp"'));
  assert.ok(city.includes("new THREE.SphereGeometry(80, 128, 80)"));
  assert.ok(city.includes("new THREE.TextureLoader()"));
  assert.ok(city.includes("texture.colorSpace = THREE.SRGBColorSpace"));
  assert.ok(city.includes("side: THREE.BackSide"));
  assert.ok(city.includes("new OrbitControls(camera, canvas)"));
  assert.ok(city.includes("setScrollProgress"));
  assert.ok(city.includes("setView"));
  assert.ok(!city.includes("createParkedVehicle"));
  assert.ok(!city.includes("createBuildingDistrict"));
  assert.ok(!city.includes("new Sky()"));
  assert.ok(!city.includes("for (const vehicle of vehicles)"));
  assert.ok(!city.includes("for (const pedestrian of pedestrians)"));
});

test("Worker serves the original and UHD panorama from KV without temporary import routes", () => {
  const worker = readFileSync(new URL("../worker/index.js", import.meta.url), "utf8");
  const wrangler = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  assert.ok(worker.includes('"/panorama/downtown-360.png"'));
  assert.ok(worker.includes('"/panorama/downtown-360.webp"'));
  assert.ok(worker.includes('env.PANORAMA_KV.getWithMetadata'));
  assert.ok(wrangler.includes('"/panorama/*"'));
  assert.ok(wrangler.includes('"binding": "PANORAMA_KV"'));
  assert.ok(!worker.includes("panorama-import"));
  assert.ok(!worker.includes("panorama-upscale"));
  assert.ok(!wrangler.includes("PANORAMA_SOURCE_URL"));
  assert.ok(!wrangler.includes("cloudfront.net"));
});

test("The production homepage uses the UHD panorama and matching SEO metadata", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const city = readFileSync(new URL("../src/city/city.js", import.meta.url), "utf8");
  assert.ok(html.includes('src="/panorama/downtown-360.webp"'));
  assert.ok(city.includes('PANORAMA_URL = "/panorama/downtown-360.webp"'));
  assert.ok(html.includes('data-view="street"'));
  assert.ok(html.includes('data-view="left"'));
  assert.ok(html.includes('data-view="right"'));
  assert.ok(html.includes('data-view="reset"'));
  assert.ok(html.includes('<title>Namoko Clast — A 360° Photographic City Portfolio</title>'));
  assert.ok(html.includes('property="og:description" content="A cinematic portfolio featuring an interactive, photorealistic 360° city panorama, selected work, and ideas."'));
  assert.ok(!html.includes("panorama-upscale"));
  assert.ok(!html.includes("high-detail 3D architecture"));
});

test("Homepage uses a pinned scroll-driven city story with three cinematic chapters", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  const js = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.ok(html.includes('id="city-experience"'));
  assert.ok(html.includes('class="city-stage"'));
  assert.ok(html.includes('<canvas id="city-canvas"'));
  assert.ok(js.includes('byId("city-canvas")'));
  assert.ok(html.includes('data-city-chapter="0"'));
  assert.ok(html.includes('data-city-chapter="1"'));
  assert.ok(html.includes('data-city-chapter="2"'));
  assert.ok(html.includes('id="city-progress-fill"'));
  assert.ok(css.includes("position: sticky"));
  assert.ok(css.includes("margin-bottom: -100svh"));
  assert.ok(js.includes("city?.setScrollProgress?.(progress)"));
});

test("Studio export provides a manual download fallback on mobile browsers", () => {
  const js = readFileSync(new URL("../src/studio.js", import.meta.url), "utf8");
  assert.ok(js.includes("Tap here to download portfolio-update.zip"));
  assert.ok(js.includes("zipSync(archive"));
});


test("Crawler files expose only the public portfolio entry", () => {
  const robots = readFileSync(new URL("../public/robots.txt", import.meta.url), "utf8");
  const sitemap = readFileSync(new URL("../public/sitemap.xml", import.meta.url), "utf8");
  assert.ok(robots.includes("User-agent: *"));
  assert.ok(!robots.includes("Disallow:"));
  assert.ok(robots.includes("https://namoko-clast.namoko-aiknowladge.workers.dev/sitemap.xml"));
  assert.ok(sitemap.includes("https://namoko-clast.namoko-aiknowladge.workers.dev/"));
  assert.ok(!sitemap.includes("namokoai-portfolio.pages.dev"));
});


test("Hero exposes street-level 360 photo camera controls", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes('src="/panorama/downtown-360.webp"'));
  assert.ok(html.includes('<canvas id="city-canvas"'));
  assert.ok(html.includes('data-view="street"'));
  assert.ok(html.includes('data-view="left"'));
  assert.ok(html.includes('data-view="right"'));
  assert.ok(html.includes('data-view="reset"'));
  assert.ok(html.includes("rotate 360°"));
  assert.ok(html.includes('class="city-controls"'));
  assert.ok(!html.includes('class="walk-pad-row walk-pad-height"'));
});


test("Vite production build includes the public answers archive", () => {
  const vite = readFileSync(new URL("../vite.config.js", import.meta.url), "utf8");
  const answers = readFileSync(new URL("../answers/index.html", import.meta.url), "utf8");
  assert.ok(vite.includes('answers: "answers/index.html"'));
  assert.ok(answers.includes("<title>Q&amp;A"));
  assert.ok(answers.includes('src="/src/answers.js"'));
});
