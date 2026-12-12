# Namoko Clast — Cloudflare Worker deployment

This repository is prepared for a Cloudflare Worker with Static Assets. It is separate from the previous Pages project.

## 1. Connect the repository

In Cloudflare, open **Workers & Pages → namoko-clast → Settings / Builds** and connect:

- Repository: `namokoai/Namoko-Clast`
- Branch: `main`
- Build command: `npm install && VITE_TURNSTILE_SITE_KEY=<public-site-key> npm run build`
- Deploy command: `npx wrangler deploy`

The Worker configuration is in `wrangler.jsonc`; its static assets directory is `dist`. Use the current Turnstile public site key created for the new Worker hostname.

## 2. D1 binding and scheduled cleanup

The Wrangler configuration already declares the existing database binding:

- Binding: `DB`
- Database: `immersive-city-db`

It also configures the hourly cleanup Cron Trigger. The Worker removes only unpublished inbox messages older than seven days. Published answers remain.

Do not run the old `wrangler.cleanup.toml` deployment. Cleanup now runs from the main Worker entrypoint.

## 3. Worker secrets and variables

Add these in the Worker settings:

| Name | Type | Purpose |
|---|---|---|
| `TURNSTILE_SECRET` | Secret | Server-side Turnstile verification |
| `RATE_LIMIT_SALT` | Secret | Sender rate-limit hash salt |
| `RESEND_API_KEY` | Secret | Email OTP delivery |
| `OTP_PEPPER` | Secret | OTP hash pepper |
| `TURNSTILE_HOSTNAME` | Variable | Exact new Worker hostname |
| `RESEND_FROM` | Variable | Optional verified sender identity |

The public site key is a build variable called `VITE_TURNSTILE_SITE_KEY`. Do not put private secrets into GitHub or any `VITE_*` variable.

Pages secrets do not automatically transfer to a Worker. Set them on the Worker separately. The Cloudflare dashboard does not reveal a secret value after it has been saved, so use the secure original value when configuring the new Worker.

## 4. Routes and indexability

- Public portfolio: `/`
- Public answer archive: `/answers/`
- OTP workspace: `/n7k4/`
- Local editor: `/p9x4m/`
- Public Q&A API: `/api/answers`, `/api/questions`
- Private Q&A API: `/api/admin/*`
- OTP API: `/api/auth/*`

The sitemap includes only the public homepage. The private pages use noindex metadata and API responses use `X-Robots-Tag: noindex, nofollow, noarchive`. These crawler instructions do not secure a route. The admin API still requires a valid server-side OTP session.

## 5. Post-deploy checks

After the Worker has been deployed and `workers.dev` is enabled, verify:

- `/robots.txt`
- `/sitemap.xml`
- `/`
- `/answers/`
- `/api/answers`
- The OTP sign-in page at `/n7k4/`

Check Q&A submission and OTP delivery only after the new hostname is added to the Turnstile widget and Worker secrets are configured.
