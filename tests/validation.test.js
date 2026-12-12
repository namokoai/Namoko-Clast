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

test("Portfolio exposes only working camera controls, not movement overlays", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes('data-view="street"'));
  assert.ok(html.includes('data-view="aerial"'));
  assert.ok(html.includes('data-view="reset"'));
  assert.ok(!html.includes('class="walk-pad"'));
  assert.ok(!html.includes('data-move='));
});

test("City scene is a high-detail still environment with cinematic lighting", () => {
  const city = readFileSync(new URL("../src/city/city.js", import.meta.url), "utf8");
  assert.ok(city.includes("Ground-floor shopfronts"));
  assert.ok(city.includes("CanvasTexture"));
  assert.ok(city.includes("pedestrian crossing"));
  assert.ok(city.includes("createFacadeMaterial"));
  assert.ok(city.includes("Pitched tiled roofs"));
  assert.ok(city.includes("createParkedVehicle"));
  assert.ok(city.includes("new Sky()"));
  assert.ok(city.includes("PCFSoftShadowMap"));
  assert.ok(city.includes("shadowMap.enabled = true"));
  assert.ok(city.includes("new THREE.Vector3(0, 5.2, 26)"));
  assert.ok(city.includes("toneMappingExposure = 1.12"));
  assert.ok(city.includes("setScrollProgress"));
  assert.ok(!city.includes("for (const vehicle of vehicles)"));
  assert.ok(!city.includes("for (const pedestrian of pedestrians)"));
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


test("Hero includes working street and aerial camera controls", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes('data-view="street"'));
  assert.ok(html.includes('data-view="aerial"'));
  assert.ok(html.includes('data-view="reset"'));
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
