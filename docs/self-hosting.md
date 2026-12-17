# Self-hosting Guide

> [!WARNING]
> This guide is currently a work in progress.

This guide will help you self-host abtme.nyc on your own infrastructure. Follow these steps to get your instance up and running.

We recommend first following the [local development guide](./local-development.md) to get your instance running locally.

## Prerequisites

Before you begin, make sure you have the following installed:

- Node.js (version specified in `.nvmrc`)
- Docker and Docker Compose
- PostgreSQL 15.1 or later
- Git

## Step 1: Clone the repository

```bash
git clone https://github.com/trylinky/linky.git
cd linky
```

## Step 2: Environment Setup

You will need to add the environment variables to where you are hosting the
frontend application and the API. Please refer to the `turbo.json` file for
the list of environment variables that you need to set for each application.

### Third-party Services

You'll need to set up the following services and add their credentials:

#### Required Services

- AWS (for asset storage):
  - `AWS_ACCESS_KEY_ID`
  - `AWS_SECRET_ACCESS_KEY`
  - `AWS_REGION`
- Google OAuth:
  - `AUTH_GOOGLE_CLIENT_ID`
  - `AUTH_GOOGLE_CLIENT_SECRET`
- Twitter (X) OAuth:
  - `AUTH_TWITTER_CLIENT_ID`
  - `AUTH_TWITTER_CLIENT_SECRET`
- TikTok OAuth:
  - `AUTH_TIKTOK_CLIENT_ID`
  - `AUTH_TIKTOK_CLIENT_SECRET`
- Stripe (for payments):
  - `STRIPE_API_SECRET_KEY`
  - `STRIPE_WEBHOOK_SECRET`
  - `PAYWALL_ENFORCED` — set to `true` to enforce the hosted plan limits. Leave
    unset on a self-hosted instance and every organisation gets the paid limits.
- Sentry (for error tracking):
  - `NEXT_PUBLIC_SENTRY_DSN`
  - `SENTRY_AUTH_TOKEN`
- Tinybird (for analytics):
  - `NEXT_PUBLIC_TINYBIRD_TRACKER_TOKEN`
  - `TINYBIRD_API_KEY`
- Posthog (for analytics):
  - `POSTHOG_API_KEY`
- S3-compatible storage endpoint (optional, e.g. Cloudflare R2 with `AWS_REGION=auto`; reactions now live in Postgres):
  - `S3_ENDPOINT`
- Slack (for notifications):
  - `SLACK_TOKEN`

#### Integrations

- Instagram Integration:
  - `INSTAGRAM_CALLBACK_URL`
  - `INSTAGRAM_CLIENT_ID`
  - `INSTAGRAM_CLIENT_SECRET`
- Spotify:
  - `SPOTIFY_CLIENT_ID`
  - `SPOTIFY_CLIENT_SECRET`
  - `SPOTIFY_REDIRECT_URL`
- Threads:
  - `THREADS_CALLBACK_URL`
  - `THREADS_CLIENT_ID`
  - `THREADS_CLIENT_SECRET`
- TikTok:
  - `TIKTOK_CALLBACK_URL`
  - `TIKTOK_CLIENT_KEY`
  - `TIKTOK_CLIENT_SECRET`

## Step 3: Database Setup

1. You will need to setup a PostgreSQL database. Once you have done so, you will need to add the following environment variables to your frontend and API applications:

```bash
DIRECT_URL=
DATABASE_URL=
```

The migrations will be run automatically when you deploy the API.

## Step 4: Running the applications.

abtme.nyc uses [Turbo](https://turbo.build/) to run the frontend and backend applications. As such, you will need to use the following commands to run the applications:

Frontend:

```bash
turbo run build:frontend --filter=@trylinky/frontend
```

API (a Cloudflare Worker, deployed with Wrangler):

```bash
DIRECT_URL=<your direct postgres url> pnpm --filter @trylinky/db migrate
cd apps/api && pnpm wrangler deploy
```

Before the first deploy, edit `apps/api/wrangler.jsonc`: set `name`, the
`vars` (`APP_FRONTEND_URL`, `API_BASE_URL`, `NEXT_PUBLIC_BASE_URL`), the
`hyperdrive` binding id for a [Hyperdrive](https://developers.cloudflare.com/hyperdrive/)
config pointing at your Postgres, and the `routes` entry for your API
hostname. Load the remaining values as secrets with
`pnpm wrangler secret bulk <file.json>`; `apps/api/.dev.vars.example` lists
every name. The Worker needs the Workers Paid plan (image resizing and the
TikTok orchestrator exceed the free CPU limit).

## Custom domains (Cloudflare for SaaS)

Users can connect their own domain to a page. This uses
[Cloudflare for SaaS Custom Hostnames](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/)
on a zone you control (for the hosted instance, `abtme.nyc`). No hosting
provider API is involved.

Setup:

1. Enable Cloudflare for SaaS on the zone and add a **fallback origin**: a
   proxied hostname in the zone (e.g. `customers.abtme.nyc`) whose DNS record
   points at the frontend, then set it as the fallback origin.
2. Create an API token with _SSL and Certificates: Edit_ on that zone.
3. Set these as Worker secrets (names are in `apps/api/.dev.vars.example`):

| Variable                     | Value                                                    |
| ---------------------------- | -------------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`       | the token from step 2                                    |
| `CLOUDFLARE_ZONE_ID`         | zone id of the SaaS zone (abtme.nyc)                     |
| `CLOUDFLARE_FALLBACK_ORIGIN` | the fallback origin hostname, e.g. `customers.abtme.nyc` |

4. Run the DB migration (`0002_custom_hostnames` adds the status columns).

How it works: connecting a domain calls
`POST /zones/{zone_id}/custom_hostnames` (HTTP validation, DV certificate) and
stores the returned id. The settings page shows the CNAME target (the fallback
origin) and the ownership / certificate verification state, refreshed from
`GET /zones/{zone_id}/custom_hostnames/{id}`. Removing the domain calls
`DELETE`. Customers create `CNAME <their-host> -> <fallback origin>`; the
ownership TXT record is only shown if Cloudflare asks for one. Apex domains
need a registrar that supports CNAME flattening/ALIAS.

When any of the three variables is unset the API returns
`501 NOT_CONFIGURED` from `/pages/:pageId/domain` and the settings card says
custom domains are not enabled.

Deploying this fork as abtme.nyc (env var list, Cloudflare setup and the
customer flow) is covered in [abt-deploy.md](./abt-deploy.md).

## Security Considerations

1. Always use HTTPS in production
2. Keep your `ENCRYPTION_KEY` secure and never share it
3. Regularly update dependencies for security patches
4. Use strong passwords for all services

## License

Make sure you comply with the project's license terms when self-hosting.
