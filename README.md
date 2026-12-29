# Myelin

**Application infrastructure for the Unmute1AI assistive-computing vision.**

[Portfolio](https://github.com/Unmute1-Ai/Unmute1ai#readme) · [Engineering](https://github.com/Unmute1-Ai/U1Ai#readme) · [Security evidence](https://github.com/Unmute1-Ai/glass-box#readme)

Myelin contains a TypeScript workspace with an Express API server, PostgreSQL/Drizzle data layer, generated API clients, and React UIs.

**Status: development scaffold.** The repository provides application infrastructure. A complete on-device neurodivergent companion or assistive operating system is not established by these files.

## Visual walkthrough

The PRIMER web app (`apps/web`) running locally against the API server and a PostgreSQL database loaded with the demo seed.

![Landing page](docs/walkthrough/01-home.png)
Landing page: entry point to sign in, create an account, open the Grace companion, or change accessibility settings.

![Sign in](docs/walkthrough/02-sign-in.png)
Sign in: email and password form backed by the API's session-cookie auth.

![Student dashboard](docs/walkthrough/03-student-dashboard.png)
Student dashboard for the seeded demo learner "Jordan": learning objectives, continue-learning card, subjects, and evidence-backed progress.

![Live tutor](docs/walkthrough/04-live-tutor.png)
Live tutor: a student turn answered by the default deterministic scripted provider (no AI provider key configured).

![Accessibility settings](docs/walkthrough/05-accessibility.png)
Accessibility settings saved to the student's account: text-to-speech, captions, text size, high contrast, reduced motion, AAC quick responses, and break reminders.

![Family dashboard](docs/walkthrough/06-parent-dashboard.png)
Family dashboard (parent role): linked learner, mastery overview, session summaries without transcripts, and at-home activities.

![Educator dashboard](docs/walkthrough/07-educator-dashboard.png)
Educator dashboard: class gap report, supports, assignments, and consent-based student links (empty state, since the demo educator has no granted links).

![Grace companion](docs/walkthrough/08-grace-companion.png)
Grace companion: a Jake-only turn; MJ is not connected in this local run, and the status panel discloses that Jake is using the scripted fallback.

![Student dashboard on mobile](docs/walkthrough/09-mobile-dashboard.png)
Student dashboard at a 390x844 mobile viewport.

Captured 2026-12-28 with headless Microsoft Edge (Playwright) at 1280x800 from a local run: `pnpm install`, a throwaway PostgreSQL loaded with `pnpm --filter @workspace/db db:migrate` and `db:seed`, the API (`node ./build.mjs && node ./dist/index.mjs` in `artifacts/api-server`, default scripted tutor provider), and `next dev` in `apps/web` with `API_PROXY_TARGET` and `NEXT_PUBLIC_API_BASE_URL` pointing at the local API.

## Repository map

| Path | Purpose |
| --- | --- |
| [apps/web/](apps/web/) | PRIMER web app (Next.js 15) — student, parent, and educator surfaces |
| [artifacts/api-server/](artifacts/api-server/) | PRIMER Express API service (auth/RBAC, tutor, profiles, assessments, audit) |
| [artifacts/mockup-sandbox/](artifacts/mockup-sandbox/) | React/Vite interface sandbox |
| [artifacts/u1-neurosignal-v0/](artifacts/u1-neurosignal-v0/) | Local-first EEG + physiology clinician-review research prototype |
| [lib/api-spec/](lib/api-spec/) | API contract and generation tooling |
| [lib/api-client-react/](lib/api-client-react/) | React API client package |
| [lib/api-zod/](lib/api-zod/) | API validation package |
| [lib/db/](lib/db/) | Database package (Drizzle schema, migrations, demo seed) |
| [scripts/](scripts/) | Workspace utilities |

## PRIMER platform

PRIMER ("Learn the child. Then teach the lesson.") is the adaptive tutoring product built on this workspace: `apps/web` is the role-based front end, `artifacts/api-server` is the API and adaptive teaching engine, and `lib/db` persists learning profiles, sessions, assessments, and audit records in PostgreSQL. See `replit.md` for workspace operation notes.

## Local development

### Prerequisites

- **Node.js 24** (the container image uses `node:24-slim`; `.nvmrc` pins 24 for version managers)
- **pnpm 10** — the exact version is pinned by `packageManager` in `package.json`; enable corepack once with `corepack enable`
- **PostgreSQL** (any recent version; the setup below was verified against PostgreSQL 17)

### Setup

```sh
corepack enable                 # provides the pinned pnpm
pnpm install --frozen-lockfile
```

Provision a database and export its connection string (never commit values):

```sh
export DATABASE_URL=postgres://user:password@localhost:5432/primer
```

No PostgreSQL handy? Start a throwaway one:

```sh
docker run -d --rm --name primer-pg -e POSTGRES_PASSWORD=test -e POSTGRES_DB=primer -p 5432:5432 postgres:17-alpine
export DATABASE_URL=postgres://postgres:test@localhost:5432/primer
```

Apply the schema, then optionally load demo data:

```sh
pnpm --filter @workspace/db db:migrate
pnpm --filter @workspace/db db:seed      # optional — demo data only, see below
```

### Run the API server

```sh
export PORT=8080
export SESSION_SECRET=$(openssl rand -hex 32)   # ≥32 chars; signs session cookies
pnpm --filter @workspace/api-server run dev
```

With no `TUTOR_PROVIDER` set, the deterministic scripted provider answers — no API keys needed. Health check: `curl localhost:8080/api/healthz`.

### Run the web app

```sh
pnpm --filter @workspace/web run dev     # http://localhost:3000
```

The React/Vite interface sandbox runs in a second terminal:

```sh
pnpm --filter @workspace/mockup-sandbox run dev
```

Set `NEXT_PUBLIC_API_BASE_URL` (see [apps/web/.env.example](apps/web/.env.example)) when the app should call the API.

## Environment variables

Secrets come from the environment — **never commit values**. `.env` files are git-ignored; `*.example` files are the committable templates.

### API server (`artifacts/api-server` — see its [.env.example](artifacts/api-server/.env.example))

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | ✅ | TCP port to bind; boot exits without it |
| `DATABASE_URL` | ✅ | PostgreSQL connection string (authenticated routes, audit log) |
| `SESSION_SECRET` | ✅ | HMAC key for signed session cookies, ≥32 chars (`openssl rand -hex 32`) |
| `TUTOR_PROVIDER` | — | `scripted` (default, no key) \| `anthropic` \| `openai` \| `gemini`; unknown values fail at startup |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | — | Required by the matching `TUTOR_PROVIDER`; a missing key fails loud at startup. Cloud providers are **dev-only** per the 2026-10-30 local-first decision |
| `TUTOR_ANTHROPIC_MODEL` / `TUTOR_OPENAI_MODEL` / `TUTOR_GEMINI_MODEL` | — | Model overrides (defaults: `claude-sonnet-4-5`, `gpt-4o`, `gemini-2.0-flash`) |
| `TUTOR_PROVIDER_TIMEOUT_MS` | — | Cloud provider HTTP timeout, ms (default `30000`); invalid values fall back to the default |
| `TUTOR_PROVIDER_MAX_RPM` | — | Cloud provider rate limit, requests/minute (default `30`); invalid values fall back to the default |
| `LOG_LEVEL` | — | pino level, default `info` |
| `NODE_ENV` | — | `production` enables secure cookies and JSON logs |

### Web app (`apps/web` — see its [.env.example](apps/web/.env.example))

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | — | Browser-facing origin of the API. **Build-time** inlined by Next.js — set it in the environment (or Vercel project settings) *before* the build and redeploy on change |
| `BASE_URL` | — | Target for the render smoke test only (`pnpm --filter @workspace/web run smoke`), default `http://localhost:3000` |

### Database tooling & tests (`lib/db`, api-server tests)

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | Same variable — read by `db:migrate`, `db:seed`, and `db:generate` |
| `AUTH_TEST_DATABASE_URL` | — | Test-only: when set, auth route integration tests run against that PostgreSQL (copied into `DATABASE_URL` for the test process); when unset those tests skip |
| `EVAL_UPDATE_SNAPSHOT` | — | Test tooling: set to `1` to regenerate the provider eval snapshot (`eval.test.ts`) |

## Demo seed (development only)

`pnpm --filter @workspace/db db:seed` loads a self-contained demo dataset: a student (Jordan), a linked parent with granted consent, an educator, a learning profile with evidence-backed entries, a tutoring session with turns, assessments, progress events, and accessibility preferences. Re-running it resets this demo data safely.

> ⚠️ **Demo-only credentials — never use in a real deployment.** The seed creates these accounts, and the password below is intentionally public and valid only for seeded `@demo.primer` users:

| Account | Email | Password |
| --- | --- | --- |
| Student | `student@demo.primer` | `primer-demo-password` |
| Parent | `parent@demo.primer` | `primer-demo-password` |
| Educator | `educator@demo.primer` | `primer-demo-password` |

Real credentials are hashed with the same Argon2id path as production auth, and real secrets stay out of source control.

Never run the seed against a production database — it installs the public-password demo accounts there. It is a manual, development-only step invoked by nothing in the deploy path (see [API → Railway](#api--railway)).

## Deployment

Two deployment surfaces, two paths. The web app targets Vercel. The API ships as a portable container image — [railway.json](railway.json) documents its Railway production configuration, and the generic container path below works on any platform.

### Web app → Vercel (preferred)

1. Import the repo into Vercel and set the project's **Root Directory** to `apps/web` (the app carries [apps/web/vercel.json](apps/web/vercel.json) pinning the `nextjs` framework).
2. Set the Node.js version to 24 via the `NODE_VERSION` environment variable in project settings.
3. Set `NEXT_PUBLIC_API_BASE_URL` to the API's public origin in project settings — it is inlined at build time, so changing it requires a redeploy.
4. Deploy. Vercel detects the pnpm workspace and installs from the repo root.

### API → any container platform

The API ships as a plain `node:24-slim`-based image — [artifacts/api-server/Dockerfile](artifacts/api-server/Dockerfile) — that runs anywhere containers run (Fly.io, Railway, Kubernetes, self-hosted); pick one and record the decision when it is made.

```sh
# from the repo root (the pnpm workspace root)
docker build -f artifacts/api-server/Dockerfile -t primer-api .

docker run --rm -p 8080:8080 \
  -e DATABASE_URL=postgres://user:password@db-host:5432/primer \
  -e SESSION_SECRET=$(openssl rand -hex 32) \
  primer-api
```

The image defaults to `NODE_ENV=production` and `PORT=8080`, runs as an unprivileged user, and exposes a `HEALTHCHECK` against `/api/healthz`. Run schema migrations against the target database before (or alongside) first boot: `pnpm --filter @workspace/db db:migrate` with the production `DATABASE_URL`. Secrets are supplied by the platform's environment — the build context excludes `.env` files by design.

### API → Railway

Railway is the documented production target for the API. The service settings are carried in [railway.json](railway.json): the **Dockerfile** builder pointed at [artifacts/api-server/Dockerfile](artifacts/api-server/Dockerfile) and a healthcheck on `/api/healthz`. The start command is the image's own `CMD` — no override.

> Railway has deprecated config-as-code files (`railway.json` / `railway.toml`): existing services read them until 2026-12-01, and new services cannot opt in. On a new service, set the same values in the dashboard — builder **Dockerfile**, Dockerfile path `artifacts/api-server/Dockerfile`, healthcheck path `/api/healthz`, service **root directory** left at the repo root — or adopt Railway's successor format (`.railway/railway.ts` via `railway config init`). The committed file keeps the contract in review even where it is not read.

1. **Create the project** — railway.com → New Project → Deploy from GitHub repo → select this repository.
2. **Create the API service** — set the builder to **Dockerfile** with Dockerfile path `artifacts/api-server/Dockerfile`. Keep the service's root directory at the **repo root**: the Dockerfile is a workspace-root build that stitches in `lib/db` and `lib/api-zod` sources.
3. **Add PostgreSQL** — add the **PostgreSQL** database template from the project canvas (`railway add --database postgres`), then link it: on the API service's Variables tab, add `DATABASE_URL=${{ Postgres.DATABASE_URL }}` (the service name is whatever the database service is called; the dashboard autocompletes it).
4. **Set the required variables** on the API service (see the production checklist below):

   - `SESSION_SECRET` — freshly generated, ≥32 characters: `openssl rand -hex 32`. One per environment; never reuse across environments, never commit.
   - `NODE_ENV=production` — secure cookies, JSON logs, and the boot-time encryption verifier.
   - `PORT` — leave unset. Railway injects the port the app should listen on (the image bakes `PORT=8080` as a fallback, and the process exits at boot without `PORT`). If a healthcheck ever reports `service unavailable`, set `PORT=8080` explicitly per Railway's guidance.

5. **Run migrations** against the production database before (or alongside) first boot. The runtime image ships only the API's production dependency graph — no drizzle-kit, no migration files, no `lib/db` sources — so migrations cannot run as a pre-deploy command inside the container. From a full checkout with `pnpm install --frozen-lockfile` done:

   ```sh
   railway run pnpm --filter @workspace/db db:migrate     # injects the linked service's DATABASE_URL
   # or, exporting the value by hand (never commit it):
   DATABASE_URL='postgres://...' pnpm --filter @workspace/db db:migrate
   ```

   (`railway run` does not see sealed variables — if you seal `DATABASE_URL`, export it manually instead.)

6. **Generate a public domain** — service Settings → Networking → Public Networking → Generate Domain (HTTPS is automatic). Railway gates traffic switches on the `/api/healthz` healthcheck.

**⚠️ Never seed production.** `pnpm --filter @workspace/db db:seed` deletes existing `@demo.primer` users (and seed-tagged audit rows), then recreates them with the public demo password. The seed has **no in-code environment guard** — it is a manual, development-only step invoked by nothing in the deploy path. Never run `db:seed` with a production `DATABASE_URL`; before any `db:*` command, check the host in the connection string.

**Database TLS caveat.** In production the API requires TLS with certificate verification on the database connection (`lib/db/src/ssl.ts`); a plaintext opt-out (`DATABASE_SSL=false`, `sslmode=disable`) is a deliberate boot-time error. Railway's PostgreSQL template serves **self-signed certificates** (per Railway staff), which certificate-verifying clients reject. Until that changes, point the production `DATABASE_URL` at a Postgres endpoint whose certificate chain Node trusts out of the box (an external managed provider), or make a code decision to relax the TLS posture — a product decision, not a deploy step.

### Production environment checklist

Required vs. optional for a production API deployment. Full reference: [artifacts/api-server/.env.example](artifacts/api-server/.env.example).

| Variable | Required? | Production notes |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | PostgreSQL connection string for authenticated routes and the audit log; link the Postgres service's variable (Railway steps above) |
| `SESSION_SECRET` | ✅ | ≥32 chars (`openssl rand -hex 32`); fresh per environment — it signs session cookies |
| `PORT` | platform-supplied | Railway injects it (image default `8080`); the process exits at boot without it |
| `NODE_ENV` | ✅ set to `production` | Secure cookies + JSON logs; arms the boot-time encryption verifier |
| `TUTOR_PROVIDER` | — | Omit for the `scripted` default: deterministic, no API key. The production default |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | only when `TUTOR_PROVIDER` selects that provider | Cloud providers are **dev-only** per the 2026-10-30 local-first decision — not a production path |
| `TUTOR_*_MODEL`, `TUTOR_PROVIDER_TIMEOUT_MS`, `TUTOR_PROVIDER_MAX_RPM` | — | Optional provider tuning; invalid values fall back to defaults |
| `LOG_LEVEL` | — | pino level, default `info` |

With the scripted default, no provider key is needed — every optional variable can stay unset.

**Secure cookies (`NODE_ENV=production`).** Session cookies are emitted `httpOnly` + `secure` (`artifacts/api-server/src/auth/session.ts`) — browsers reject them over plain HTTP, so logins silently fail if the API is served without HTTPS. Railway's public domains provision HTTPS automatically; keep `NODE_ENV=production` off plain-HTTP local testing.

**Web deploy (`NEXT_PUBLIC_API_BASE_URL`).** The web app inlines the API origin into the client bundle at **build time** — set it in the build environment (e.g. Vercel project settings) *before* the build, and redeploy when it changes. See [apps/web/.env.example](apps/web/.env.example).

## Verification

```sh
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm -r --if-present run test
pnpm run build
```

Commands above correspond to checked-in scripts.

## Product direction

Myelin can provide infrastructure for assistive experiences such as Neche. That relationship is a development direction, not a claim that Neche's local inference, memory isolation, or disclosure controls are implemented here.

U1 NeuroSignal V0 extends this research direction with synthetic EEG and physiological sensing, a within-person baseline engine, and a clinician-facing review interface. It is a research prototype, not a diagnostic or treatment system.

## Contributing

Keep API contracts, generated clients, and validation schemas aligned. Explain data flows in changes that add a provider, database field, or external service. Use synthetic data for development and keep credentials outside source control.

---

**Unmute1AI · Technology that adapts to people.**
