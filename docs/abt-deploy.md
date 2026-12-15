# Deploying this fork as abtme.nyc

This fork runs as **abtme.nyc**: the frontend (Next.js) serves the root domain,
the API is a Cloudflare Worker, and users can connect their own domains through
Cloudflare for SaaS Custom Hostnames on the `abtme.nyc` zone. The general
self-hosting steps are in [self-hosting.md](./self-hosting.md); this page covers
what is specific to abtme.nyc.

## Environment variables

Names and purpose only. Never commit values. `apps/api/.dev.vars.example` and
`.env.example` list every name; `turbo.json` (`build:frontend`) lists the
frontend build env.

### Root domain (both apps)

| Variable                  | Purpose                                                                                                                                                                                |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_ROOT_DOMAIN` | Root domain of the deployment. Set to `abtme.nyc` for the **frontend build and the API**. Hosts that are not this domain are treated as customer custom domains. Defaults to `lin.ky`. |
| `NEXT_PUBLIC_BASE_URL`    | Public frontend origin, e.g. `https://abtme.nyc`.                                                                                                                                      |
| `APP_FRONTEND_URL`        | Frontend origin the API trusts for credentialed requests (API).                                                                                                                        |
| `API_BASE_URL`            | Public API origin (API).                                                                                                                                                               |
| `NEXT_PUBLIC_API_URL`     | API origin used by the frontend.                                                                                                                                                       |
| `NEXT_PUBLIC_APP_URL`     | Frontend app URL.                                                                                                                                                                      |
| `TRUSTED_ORIGINS`         | Optional comma-separated extra credentialed origins. When set it replaces the built-in `lin.ky` defaults.                                                                              |

### Cloudflare custom hostnames (API, Worker secrets)

| Variable                     | Purpose                                                                                                                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `CLOUDFLARE_API_TOKEN`       | API token with **SSL and Certificates: Edit** on the abtme.nyc zone.                                                                                                           |
| `CLOUDFLARE_ZONE_ID`         | Zone id of abtme.nyc.                                                                                                                                                          |
| `CLOUDFLARE_FALLBACK_ORIGIN` | Fallback origin hostname, e.g. `customers.abtme.nyc`. It must also be set as the zone's **fallback origin** in Cloudflare for SaaS. It is the CNAME target shown to customers. |

If any of the three is unset, `/pages/:pageId/domain` returns `501 NOT_CONFIGURED`.

### Billing

| Variable           | Purpose                                                                                                                                                                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PAYWALL_ENFORCED` | **Leave unset** on abtme.nyc so every organisation gets the paid limits (including custom domains). Note `apps/api/wrangler.jsonc` `vars` sets it to `"true"` for the hosted lin.ky config: remove that entry from your deployed config. |

### API (Worker)

`DATABASE_URL`, `APP_ENV`, `ENCRYPTION_KEY`, `INTERNAL_API_KEY`, `AUTH_SECRET`
(or `BETTER_AUTH_SECRET`) for session signing, `AUTH_GOOGLE_CLIENT_ID/SECRET`,
`AUTH_TWITTER_CLIENT_ID/SECRET`, `AUTH_TIKTOK_CLIENT_KEY/SECRET`,
`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`,
`S3_ENDPOINT` (S3 or R2 uploads; reactions are in Postgres), `RESEND_API_KEY`,
`RESEND_AUDIENCE_ID` (email), `STRIPE_API_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
(only if billing is used), `SENTRY_DSN`, `POSTHOG_API_KEY`, `SLACK_TOKEN`,
`TINYBIRD_API_KEY`, plus the integration credentials (Instagram, Spotify,
Threads, TikTok) you enable. Each is described in `apps/api/.dev.vars.example`.

### Frontend (build and runtime)

`DATABASE_URL`, `DIRECT_URL`, `ENCRYPTION_KEY`, `INTERNAL_API_KEY`,
`NEXT_PUBLIC_APP_ENV`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`,
`NEXT_PUBLIC_TINYBIRD_TRACKER_TOKEN`, `NEXT_PUBLIC_POSTHOG_KEY`,
`NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`, `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`,
`NEXT_PUBLIC_MARKETING_URL`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`,
`GITHUB_AUTH_TOKEN`, `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`.
`NEXT_PUBLIC_*` values are inlined at build time, so set
`NEXT_PUBLIC_ROOT_DOMAIN=abtme.nyc` before building:

```bash
NEXT_PUBLIC_ROOT_DOMAIN=abtme.nyc turbo run build:frontend --filter=@trylinky/frontend
```

## Cloudflare setup (once)

1. Enable Cloudflare for SaaS on the abtme.nyc zone.
2. Create a proxied DNS record `customers.abtme.nyc` pointing at the frontend.
3. Set `customers.abtme.nyc` as the zone's fallback origin.
4. Create the API token (SSL and Certificates: Edit, scoped to the zone) and
   load the three `CLOUDFLARE_*` values as Worker secrets.
5. Run the DB migration (`0002_custom_hostnames`).

## Customer flow

1. The customer opens page settings, adds their domain (e.g. `links.example.com`).
   The API creates a Custom Hostname on the zone.
2. The settings card shows the CNAME target. The customer creates
   `CNAME links.example.com -> customers.abtme.nyc` at their DNS provider
   (apex domains need CNAME flattening / ALIAS support). If Cloudflare asks for
   an ownership TXT record it is shown there too.
3. They wait for **ownership verification** and **TLS (certificate)
   verification**. The card refreshes status from Cloudflare; once both are
   active the page is served on their domain.
4. Removing the domain deletes the Custom Hostname.

## Scope of the rebrand

Logic that depends on the root domain (middleware host routing, cache tags,
custom-hostname validation, page canonical URL) reads
`NEXT_PUBLIC_ROOT_DOMAIN`. The frontend's visible root-domain text (handle
prefix, page footer link, metadata, robots sitemap) and the API's cross-subdomain
cookie domain now also derive from it, defaulting to `abtme.nyc`
(`AUTH_COOKIE_DOMAIN` overrides the cookie domain). Email senders show
`abtme.nyc` unless `EMAIL_FROM` sets a full sender. Still on lin.ky: the
`cdn.lin.ky` icon assets and `apps/api/wrangler.jsonc` routes and vars, which
you edit per deployment.
