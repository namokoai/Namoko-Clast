# Immersive City Portfolio

A mobile-aware interactive 3D portfolio built with Three.js and Vite, with Cloudflare Pages Functions and D1 for private Q&A.

## Live deployments

- **Cloudflare production:** https://namokoai-portfolio.pages.dev
- **GitHub Pages static preview:** https://namokoai.github.io

Cloudflare Pages is connected to this repository:
- Repository: `namokoai/namokoai.github.io`
- Production branch: `main`
- Build command: `npm install && VITE_SITE_MODE=cloudflare VITE_TURNSTILE_SITE_KEY=<public-sitekey> npm run build`
- Output directory: `dist`
- Functions: `functions/`
- D1 binding: `DB` → `immersive-city-db`

Every push to `main` triggers a Cloudflare Pages production deployment. GitHub Pages is a static visual preview only; it does not run Cloudflare Pages Functions or D1.

## Local Portfolio Studio

Run the editor on your own computer or development device:

```bash
npm install
npm run dev
```

Open **http://localhost:5173/studio/**.

The Studio lets you edit profile text and project cards, upload optimized images, preview the portfolio, save a local draft, and export `portfolio-update.zip`. Extract the ZIP into the repository root, review the changed files, then commit and push them to `main`.

Drafts and selected images stay in the browser's local storage until exported. They are not uploaded to Cloudflare. The current editor supports up to three featured project cards.

## Q&A workflow

- Visitors submit private questions through the Turnstile-protected form.
- Cloudflare Pages Functions verify Turnstile server-side and store messages in D1.
- The private inbox uses an unlisted route and email OTP; it supports reading, replying, publishing, and deleting messages.
- Only the 25 newest published question-and-answer pairs appear on the public portfolio.
- Unpublished messages are intended to expire after seven days.

The Turnstile widget is configured for `namokoai-portfolio.pages.dev`. The private workspace uses a single authorized email address and short-lived OTP sessions sent through Resend.

## Local development and checks

```bash
npm install
npm run dev
npm test
npm run build
```

## Security notes

- `TURNSTILE_SECRET` and `RATE_LIMIT_SALT` are encrypted Cloudflare Pages runtime secrets.
- Never put private secrets in GitHub, source files, or any `VITE_*` variable.
- The admin API is session-protected server-side. The dashboard URL is not a substitute for authentication; never rely on obscurity alone.

See [DEPLOYMENT.md](DEPLOYMENT.md) for operational details.

## Application features

- Explorable procedural 3D city with street/aerial camera presets, drag, zoom, keyboard and touch movement.
- Responsive portfolio sections and editable project placeholders.
- Anonymous Q&A form with Turnstile.
- Private OTP dashboard secured server-side on Cloudflare.
- Public feed limited to the 25 newest published answers.

## Current visual scope

The city engine is a procedural Three.js scene, not a handcrafted photorealistic GLB city asset pack. It provides an explorable foundation with buildings, windows, street lamps, moving vehicles and pedestrians. Custom architectural models, environment textures, reflections, and performance validation on target phones remain necessary before calling the visuals photorealistic.

For direct source editing, see `src/data/portfolio.js`.
