# ChannelLens

[![CI](https://github.com/sheershh/ChannelLens/actions/workflows/ci.yml/badge.svg)](https://github.com/sheershh/ChannelLens/actions/workflows/ci.yml)

**Live: [channellens.vercel.app](https://channellens.vercel.app)** (real YouTube data via the YouTube Data API)

Full-stack YouTube channel analytics. Look up any channel, compare up to four side by side,
keep a watchlist, and track subscriber and view growth over time from daily snapshots.

![Channel dashboard](docs/screenshots/dashboard.png)

**Stack:** Next.js 16 (App Router, TypeScript, Tailwind, Recharts) · FastAPI · SQLAlchemy 2 ·
PostgreSQL · Docker · GitHub Actions · pytest · Vitest · Playwright

## Features

- **Search** by channel name, `@handle`, channel ID or a pasted YouTube link.
- **Dashboard:** subscribers, views, upload pace, engagement rate, short-form share, an estimated
  revenue range, charts of the last 20 uploads, and a sortable video table.
- **Compare** 2 to 4 channels. The leader on each metric is highlighted, and subscriber growth is
  plotted as percent change so a 50K channel and a 5M channel share one chart.
- **Accounts and watchlists.** A daily job snapshots every watched channel, which builds the
  growth history that the YouTube API itself doesn't provide.
- **Demo mode** (automatic when no API key is set, or `DEMO_MODE=true`) serves three fictional channels with 90 days of history, so the
  whole app runs with no API key and no network.

![Compare view](docs/screenshots/compare.png)

## Engineering notes

### Spending 3 quota units instead of 202

The YouTube Data API gives each project 10,000 units a day. A `search` call costs 100, while
`channels`, `playlistItems` and `videos` cost 1 each. The first version of this project (a Streamlit
script) called `search` twice per lookup.

| Operation | Prototype | ChannelLens |
|---|---|---|
| Full channel report | ~202 units | **3 units** (channel → uploads playlist → video stats) |
| `@handle`, channel ID or URL lookup | 100 | **1** (`channels?forHandle=`) |
| Repeat visit within the cache window | ~202 | **0** |
| Daily refresh of N watched channels | n/a | **⌈N / 50⌉** (batched `channels` calls) |

Other choices in the same direction:
- Every upstream response is cached in the database (1 hour by default, 24 hours for name searches).
- Usage is metered per **Pacific-time day**, matching Google's reset. A call that would exceed the
  budget is refused with HTTP 429 before it is sent.
- The search box only queries on submit, never on each keystroke.

### Other decisions

- **Same-origin API.** Next.js rewrites `/api/*` to FastAPI, so the session cookie is first-party,
  `httpOnly` and `SameSite=Lax`, with no CORS setup in production.
- **Auth:** bcrypt hashes, JWT in a cookie or `Bearer` header, and a `?next=` redirect guard
  against open redirects.
- **SQLite behaves like Postgres in tests.** Foreign keys are enforced on SQLite, and CI runs the
  backend suite against both databases.
- **Honest numbers.** Revenue is shown as a range ($1 to $4 per 1,000 views, configurable). Hidden
  subscriber and like counts show as "Hidden" and are excluded from the engagement ratio instead of
  being counted as zero.

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|pages + /api/*| N[Next.js 16]
  N -->|rewrite /api/*| F[FastAPI]
  F --> DB[(PostgreSQL)]
  F -->|cache miss, within quota| Y[YouTube Data API v3]
  G[Vercel Cron, daily] -->|GET /api/jobs/snapshot| F
```

## Tests

| Suite | Tool | Count |
|---|---|---|
| Backend: API, quota and cache accounting, auth, jobs | pytest, on SQLite and PostgreSQL | 61 |
| Frontend: formatting, API client, components | Vitest + Testing Library | 49 |
| End to end: search → dashboard → sign up → watchlist → compare | Playwright (desktop + mobile) | 9 |

The backend tests run against a fake YouTube API plugged in through `httpx.MockTransport`. Each
test asserts the exact upstream calls an endpoint makes, which is how the quota numbers above are
checked.

## Run it locally

Demo mode needs no API key:

```bash
# API
cd backend
python3.12 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
DEMO_MODE=true .venv/bin/uvicorn app.main:app --reload       # http://localhost:8000/docs

# Web (second terminal)
cd frontend
npm install && npm run dev                                    # http://localhost:3000
```

To use real YouTube data, copy `backend/.env.example` to `backend/.env` and add a YouTube Data API
v3 key: in Google Cloud Console, enable the API, then go to Credentials → Create API key.

With Postgres: `docker compose up --build` starts Postgres and the API. Then run the frontend as above.

```bash
cd backend && .venv/bin/pytest          # backend tests
cd frontend && npm test                 # unit tests
cd frontend && npm run test:e2e         # starts both servers in demo mode, runs Playwright
```

## Deploy (free tiers only, no card)

One Vercel project runs both halves as [Vercel Services](vercel.json): `/api/*` goes to the FastAPI
service and everything else goes to Next.js, all on one origin.

| Piece | Where | Notes |
|---|---|---|
| Web + API | Vercel Hobby | `vercel.json` declares the `web` and `api` services and the routing |
| Database | Neon Postgres (Vercel integration) | `DATABASE_URL` is injected by the integration |
| Daily snapshots | Vercel Cron, `GET /api/jobs/snapshot` at 00:30 UTC | |
| YouTube data | `YOUTUBE_API_KEY` env var | without one, the app runs in demo mode automatically |

Nothing needs to be pasted in by hand:
- The JWT signing secret is generated on first use and stored in the database (`app_settings`),
  unless `JWT_SECRET` is set.
- Without `CRON_SECRET` the snapshot endpoint is public, but it runs at most once per UTC day, so
  repeat calls cost no quota. With `CRON_SECRET` set, Vercel Cron's `Authorization: Bearer` header
  is required.
- Tables are created on first request, which suits serverless cold starts. On Vercel the engine
  uses `NullPool` and leaves pooling to Neon.

## Project layout

```
backend/   FastAPI app (app/), pytest suite (tests/), Dockerfile
frontend/  Next.js app (src/app, src/components, src/lib), Vitest + Playwright tests
docs/      screenshots
```
