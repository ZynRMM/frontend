# Zyn

[![CI/CD](https://github.com/ZynRMM/frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/ZynRMM/frontend/actions/workflows/ci.yml)

This repo is the web console of **Zyn**, used by a company's IT team to monitor and remotely operate its Windows, Linux and macOS machines.

Each machine runs **Zyn Agent**, which dials out to the company's self-hosted **Zyn Server** over gRPC + TLS, so machines need no public IP, inbound ports or VPN. Zyn talks only to Zyn Server.

```text
Browser ── Zyn ──HTTPS / WebSocket──► Zyn Server (company server) ◄──gRPC + TLS── Zyn Agent (each machine)
```

## Status

Every screen is built, and every screen calls the real Zyn Server API. So far Zyn Server serves sign-in and
sign-out, the devices (list, detail, metrics, processes) and enrollment tokens. While it answers 404 for an endpoint
it doesn't have yet, the screen shows empty tables and cards; any other failure shows its error state (see
[API contract](#api-contract)). The [demo](#demo-mode) answers every endpoint.

| Module | Built | Zyn Server endpoint |
|---|---|---|
| Sign in and out (`/login`) | yes | `POST /log-in`, `POST /log-out` — live |
| Dashboard | yes | missing |
| Devices (list, detail with processes and performance, enrollment) | yes | `GET /devices`, `GET /devices/{id}`, `GET /devices/{id}/metrics`, `GET /devices/{id}/processes` — live; the rest missing |
| Groups | yes | missing |
| Terminal, File Explorer, Docker | yes | missing |
| Alerts, Rules, Channels | yes | missing |
| Users & Access | yes | missing |
| Enrollment tokens | yes | `GET · POST · DELETE /enrollment-tokens` — live, System only; the enrollment itself (an agent presenting a token) is not built |

## Demo mode

**Try the demo** on the sign-in page opens the whole console against a sample fleet of 12
machines, with no backend and no password.

It works by swapping the shared axios adapter ([`src/services/demo.ts`](src/services/demo.ts)) for
one that answers every endpoint in Zyn Server's `{ data }` envelope. No screen, service or query knows
about it, so what you click is the same code that will talk to Zyn Server — there is no demo-only
branch to drift out of step.

- Changes you make — groups, tokens, approvals, rules, alerts — are held in memory and gone on reload.
- The flag lives in `sessionStorage`, so the demo ends with the browser tab.
- Signing out reloads the page, which puts the real HTTP adapter back.

## Tech stack

- React 19 + TypeScript, built with Vite
- Ant Design 6, with dark and light themes (follows the OS setting; switch in the header)
- React Router
- axios + TanStack Query
- vite-plugin-pwa (installable)
- Vitest for tests, oxlint for linting

## Getting started

You need Node.js 24 and npm.

```bash
npm install
npm run dev          # http://localhost:5173
```

Start Zyn Server first (its `http` profile, on port 8080); the portal has no offline mode.

`npm run dev` proxies `/api` to Zyn Server on `http://localhost:8080`, its default `http` launch profile, and strips the `/api` prefix because Zyn Server serves its routes from the root.

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Type-check and build to `dist/` (also generates the service worker) |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint with oxlint |
| `npm test` | Run the unit tests with Vitest |

## Configuration

Vite bakes this into the bundle **at build time**. Copy `.env.example` to `.env.local` to override them locally.

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_URL` | `/api` | Base URL of the Zyn Server REST API: `/api` behind a shared reverse proxy, or Zyn Server's own origin such as `https://panel.company.com` (no `/api`; Zyn Server serves its routes from the root). See [Deployment](#deployment). |

## Project structure

```text
src/
  main.tsx, App.tsx    entry point and routes
  layouts/             app shell (sider + header)
  pages/<feature>/     one folder per screen, with its private components
  components/          shared components
  services/            axios client, API calls, TanStack Query keys
  types/               shared interfaces
  i18n/                t() and the Vietnamese and Japanese dictionaries; English is the key
  utils/               pure helpers, each with its tests
  config/              theme tokens and the navigation
  styles/              global CSS
```

Further reading:
- [`Design.md`](Design.md): the design system (tokens, components, screens).
- [`PRODUCT.md`](PRODUCT.md): users, purpose and product principles.

## API contract

Every request goes through `src/services`. Zyn Server wraps responses as `{ "data": ... }` on success and `{ "error": ... }` on failure.

Devices are addressed by their agent ID (`{id}`), never by hostname: hostnames can repeat.

These are the endpoints the app calls today:

| Method | Endpoint |
|---|---|
| POST | `/api/log-in` → Zyn Server `/log-in` (`{ email, password }` → `{ id, email, name?, role }`, an 8-hour JWT set as the HttpOnly, SameSite=Strict `session` cookie; without `name` the header shows the part of the email before the @; `role` is `System` or `User`, and anything else counts as User, who never sees the System account section) |
| POST | `/api/log-out` → Zyn Server `/log-out` (clears the cookie) |
| POST | `/api/forgot-password` (`{ email }`, requests a reset email; placeholder name) |
| GET | `/api/devices` |
| GET · PATCH | `/api/devices/{id}` (PATCH `{ alias }` sets the name shown beside the hostname; empty clears it) |
| PUT | `/api/devices/{id}/groups` (`{ groupIds }`, replaces the device's groups) |
| GET | `/api/devices/{id}/metrics?range=1h\|24h\|7d` (`[{ at, cpu, ram, disk, netIn, netOut }]`, percent and Mbps; averages per minute, 15 minutes or hour, oldest first; steps with no report are left out) |
| GET | `/api/devices/{id}/processes` (`[{ pid, ppid, name, user, status, cpu, memoryMb }]`, polled every 5 s; every process at the agent's latest report, about every 10 s) |
| POST | `/api/devices/{id}/shell` (`{ shell, command }`; a command a rule matches is refused with 403 `{ error }`, the reason the terminal shows) |
| GET | `/api/devices/{id}/files?path=` |
| GET | `/api/devices/{id}/containers` (Docker containers; placeholder name) |
| POST | `/api/file-transfers` (copy or sync files between two devices; placeholder name) |
| GET · DELETE | `/api/file-transfers/{id}` (progress, polled every second while a file is copying; DELETE cancels) |
| GET · POST | `/api/groups` (`{ name }` to create) |
| PATCH · DELETE | `/api/groups/{id}` (rename with `{ name }`; delete keeps the devices) |
| GET · POST | `/api/users` (`{ name, email, password, role }` to create; the System account sets the password and the panel sends no email; access is granted afterwards with PATCH) |
| PATCH · DELETE | `/api/users/{id}` (`{ disabled, access }`) |
| PATCH | `/api/account` (`{ name, currentPassword, password }`; the signed-in person edits their own name and password, a new password needs the current one) |
| GET | `/api/enrollments?status=pending` |
| POST | `/api/enrollments/{host}/approve`, `/api/enrollments/{host}/reject` |
| GET · POST | `/api/enrollment-tokens` (`{ lifetime, maxDevices }` to create, `maxDevices` 1 to 1,000,000, left out for no limit, `1h`, `24h` or `7d`; replies `[{ id, token, expiresAt, maxDevices }]`; a token only authenticates enrollment and belongs to no group; every reply carries the full token so it can be copied again; System only) |
| DELETE | `/api/enrollment-tokens/{id}` (revoke) |
| GET | `/api/sessions/summary` |
| GET | `/api/disk-forecast` (`[{ host, disk, perDay, daysLeft }]`, the five disks full soonest at their last 7 days' rate; placeholder name) |
| GET · POST | `/api/alerts` (`{ name, ruleIds, groupIds, deviceIds, channelIds, message }`, both scope lists empty = every device; placeholder name) |
| PATCH · DELETE | `/api/alerts/{id}` |
| GET · POST | `/api/alert-rules` (`{ name, metric: cpu\|ram\|disk\|offline, threshold, minutes }`; delete drops the rule from every alert; placeholder name) |
| PATCH · DELETE | `/api/alert-rules/{id}` |
| GET · POST | `/api/alert-channels` (`{ kind: telegram|email|teams, name, chatId, botToken }` for Telegram, `{ kind, name, smtpHost, smtpPort, username, password, to }` for email, `{ kind, name, webhookUrl }` for Microsoft Teams (a Workflows or Office 365 connector webhook); secrets are write-only and reads return `webhookTail` instead; placeholder name) |
| PATCH · DELETE | `/api/alert-channels/{id}` (an omitted secret keeps the saved one; delete drops the channel from every alert) |
| POST | `/api/alert-channels/{id}/test` (sends a test message) |

## Docker

The image is a static build served by unprivileged nginx on port **8080**.

```bash
docker build -t zyn .
docker run --rm -p 8080:8080 zyn
```

Pass `--build-arg VITE_API_URL=...` to point at another API base.

What nginx does:
- Serves the single-page app, falling back to `index.html` for client-side routes.
- Caches hashed assets for a year.
- Always revalidates `sw.js`, `registerSW.js` and the manifest, so clients pick up new releases.

### Deployment

Pick one way to reach Zyn Server:

- **Same origin (default).** Keep `VITE_API_URL=/api` and put Zyn behind the same reverse proxy as Zyn Server. Route `/api` (stripping the `/api` prefix), `/ws` and `/web` to Zyn Server and everything else to this container. No CORS needed.
- **Zyn Server on its own domain.** Build with `VITE_API_URL=https://panel.company.com`. The portal sends requests with credentials so Zyn Server's HttpOnly JWT cookies cross origins, which needs on Zyn Server's side:
  - a CORS policy that allows the portal's exact origin **with credentials** (`AllowCredentials`; a `*` origin is refused by browsers);
  - the portal and Zyn Server on the **same site** (same registrable domain, e.g. `portal.company.com` and `panel.company.com`), because the cookies are `SameSite=Strict`. Different domains need `SameSite=None` on Zyn Server.
- **HTTPS is required.** Without it the app can't be installed as a PWA.

## CI/CD

Every push to `main` runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml). It has three jobs:

| Job | What it does |
|---|---|
| `check` | Install dependencies, then lint and test. The other two jobs run only if this one passes. |
| `docker` | Build the image and push it to GitHub Container Registry as `ghcr.io/zynrmm/frontend` tagged `latest`, `0.1.<run number>` and `sha-<short commit>`, then create the GitHub release `v0.1.<run number>`. |
| `vercel` | Build and deploy to Vercel production. |

To start a run by hand, use **Actions → CI/CD → Run workflow**.

### Docker image

To change the API base the image is built with, set this in **Settings → Secrets and variables → Actions → Variables**:

| Variable | Workflow default |
|---|---|
| `VITE_API_URL` | `/api` |

To pull the image:

```bash
docker pull ghcr.io/zynrmm/frontend:latest
```

The first push creates the package as **private**. To make it public, change its visibility in the package settings on GitHub.

### Vercel

The deploy uses the Vercel CLI (`vercel pull` → `vercel build` → `vercel deploy --prebuilt --prod`). [`vercel.json`](vercel.json) forwards `/api/*` to Zyn Server (stripping `/api`), sends every other app route to `index.html` and keeps the service worker uncached.

It also sets `git.deploymentEnabled: false`, so Vercel's own Git integration never deploys a second time; only this workflow deploys.

One-time setup:

1. **Create the project.** Create a Vercel project for this repo (import it in the dashboard, or run `npx vercel link` locally).
2. **Find the IDs.** Note the **Project ID** (Project → Settings → General) and the **Team ID** (Team → Settings → General). For a personal account, use your user ID. After `vercel link`, both IDs are also in `.vercel/project.json` as `projectId` and `orgId`.
3. **Create a token.** Create one under **Account Settings → Tokens**.
4. **Add the secrets.** In GitHub **Settings → Secrets and variables → Actions → Secrets**, add:

   | Secret | Value |
   |---|---|
   | `VERCEL_TOKEN` | the token |
   | `VERCEL_ORG_ID` | the Team ID or user ID |
   | `VERCEL_PROJECT_ID` | the Project ID |

Until those secrets exist, the `vercel` job fails with a message naming them; the Docker job is unaffected.

The build-time variable `VITE_API_URL` comes from the Vercel project's **Environment Variables**; without it the deploy calls `/api` on its own domain, which the rewrite in `vercel.json` forwards to Zyn Server. Being same-origin, that needs no CORS and keeps the `SameSite=Strict` cookie working.

To point the deploy at another Zyn Server, change the `/api/:path*` destination in `vercel.json`. Setting `VITE_API_URL` to Zyn Server's own URL instead (for example `https://panel.company.com`) makes the browser call it cross-origin, so it must meet the "Zyn Server on its own domain" requirements in [Deployment](#deployment). A `*.vercel.app` address is a different site from Zyn Server's domain, so give the portal a custom domain on the same site (or switch Zyn Server's cookies to `SameSite=None`).

## License

To be determined.
