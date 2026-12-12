# Namoko Clast

An interactive 3D town portfolio built with Three.js and Vite, prepared for Cloudflare Workers Static Assets.

## Stack

- Three.js for the real-time, explorable town scene.
- Vite for the static multi-page build.
- Cloudflare Worker entrypoint at `worker/index.js`.
- Workers Static Assets serves the built site from `dist/`.
- D1 binding `DB` reuses the existing Q&A database.
- A Worker Cron Trigger cleans up expired, unpublished questions.

## Local development

```bash
npm install
npm run dev
npm test
npm run build
```

Use the editor at `http://localhost:5173/p9x4m/`. It saves drafts in the local browser and exports a ZIP; it does not write to GitHub or publish by itself.

## Build and deploy

Create a production build with the public Turnstile site key:

```bash
VITE_TURNSTILE_SITE_KEY=<public-site-key> npm run build
npx wrangler deploy
```

The Worker name and asset directory are configured in `wrangler.jsonc`. The intended public hostname is `https://namoko-clast.namoko-aiknowladge.workers.dev/`.

## Application routes

- `/` — public portfolio and 3D town.
- `/answers/` — published Q&A archive.
- `/n7k4/` — OTP sign-in and private Q&A workspace. It is not linked publicly and is marked noindex; API access is also session-checked server-side.
- `/p9x4m/` — unlisted local portfolio editor. It is marked noindex and exports a ZIP; it does not directly publish changes.
- `/api/answers` and `/api/questions` — public Q&A read and submission endpoints.
- `/api/admin/*` — private inbox endpoints, protected by the Worker middleware.
- `/api/auth/*` — OTP sign-in and session endpoints.

The sitemap intentionally contains only the public portfolio root. Private HTML pages carry noindex metadata, and API responses carry an `X-Robots-Tag` noindex header. This discourages search indexing; it is not a substitute for authentication or access policies.

## Required Worker configuration

The Worker uses the existing D1 database `immersive-city-db` through binding `DB`. The database ID is in `wrangler.jsonc`.

Set these values in the Worker environment, not in Git:

- Secret: `TURNSTILE_SECRET`
- Secret: `RATE_LIMIT_SALT`
- Secret: `RESEND_API_KEY`
- Secret: `OTP_PEPPER`
- Variable: `TURNSTILE_HOSTNAME` (the exact deployed hostname)
- Variable: `RESEND_FROM` (optional sender identity)

The public Turnstile site key is a build-time variable named `VITE_TURNSTILE_SITE_KEY`. It is safe to expose in the browser bundle. Never put private keys or tokens in a `VITE_*` variable.

The existing Pages project secrets do not automatically become Worker secrets. Add the matching secret values to the new Worker before expecting Q&A submission and email OTP to work.

## Visual scope

The town is generated procedurally in Three.js with textured brick/stone facades, pitched roofs, framed windows, roads, sidewalks, street trees, moving vehicles, and pedestrians. It is a real-time 3D scene, but it is not yet a photogrammetric or hand-authored photorealistic asset pack. Final visual fidelity and frame-rate behavior still need review on the target phone.

