# Runbook – Recipe Book with "What Can I Cook?" (Nhóm 2)

> Status: **local only.** The app has not been deployed yet. Deployment, PostgreSQL and the
> hosted URLs belong to Session 9; every line below marked _TODO (Session 9)_ must be filled in
> once the deploy exists. Everything not marked TODO is verified against the code in `main`.

## Service overview

| | Value |
|---|---|
| Frontend (local) | http://localhost:5173 (Vite dev server) |
| Backend (local) | http://localhost:3000, listens on `127.0.0.1` by default |
| API base path | `/api` – `/api/recipes`, `/api/pantry-items`, `/api/suggestions` |
| Health check | `GET /health` → 200 `{"status":"ok"}`. Mounted before `hostCheck`, so a platform health checker calling by internal address still gets 200 (added in PR #23) |
| Database (local) | SQLite, `server/prisma/dev.db`, through Prisma |
| Database (prod) | _TODO (Session 9): PostgreSQL (Neon / Supabase)_ |
| Hosting | _TODO (Session 9): frontend and backend host, region, plan_ |
| On-call this week | _TODO: name + contact_ |

## Run locally

From the repo root, in Git Bash on Windows (Node 24 recommended, minimum 22.13):

```bash
npm install
cp server/.env.example server/.env     # never commit server/.env
cd server && npx prisma migrate dev && cd ..
npm run dev
```

`npm run dev` starts the client on 5173 and the server on 3000 together. `Ctrl+C` stops both.

## Checks before a release

```bash
npm run lint              # eslint, both workspaces
npm test                  # Vitest + Supertest (server) and Vitest + jsdom (client)
npx playwright install chromium   # once per machine
npm run test:e2e          # Playwright, starts npm run dev itself
```

CI runs the same checks on every pull request and on push to `main`
(`.github/workflows/ci.yml`), plus a `security` job that runs Semgrep with `--config auto`.
A red CI run blocks the merge; fix the cause, do not disable the job.

## Environment variables

Defined in `server/.env`, example values in `server/.env.example`. Never read, print or commit `server/.env`.

| Name | Default | What it does |
|---|---|---|
| `DATABASE_URL` | `file:./dev.db` | Path is relative to `server/prisma/schema.prisma`. Tests use `file:./test.db` from `server/.env.test` |
| `HOST` | `127.0.0.1` | Address the API listens on. **Only** set it to `0.0.0.0` on a deployed server, never on a laptop: without login, anyone on the same Wi-Fi could read and delete all data (Security Report, Fix 1) |
| `ALLOWED_HOSTS` | unset | Extra Host header values the API answers, comma-separated. `localhost`, `127.0.0.1` and `[::1]` are always allowed; anything else gets 403 (DNS rebinding protection, Fix 2). _TODO (Session 9): add the public domain here_ |

## Common failures and what to do

| Symptom | Cause | Fix |
|---|---|---|
| Server says `.env` not found | Setup step 2 was skipped | `cp server/.env.example server/.env` |
| `DATABASE_URL not found` | Prisma run from the wrong folder | Run Prisma commands from `server/` |
| `EADDRINUSE` on 3000, or `Port 5173 is already in use` | An earlier `npm run dev` is still running | Stop it. The app does not pick another port on its own |
| Prisma: "environment is non-interactive" | `migrate dev` needs a TTY | From `server/`: `npx prisma migrate deploy` then `npx prisma generate` |
| API returns 403 to every request | Host header is not in the allow list | Check `ALLOWED_HOSTS`; see `server/src/middleware/host-check.ts` |
| Tests fail right at startup with a Prisma error | Prisma engine binaries could not be downloaded (blocked network / proxy) | Run on a network that can reach `binaries.prisma.sh`, or reuse an existing `node_modules` |
| `migration_lock.toml` shows as changed | CRLF/LF line-ending noise on Windows | Do not commit it |

## Backup and restore

- **Local:** the whole database is one file, `server/prisma/dev.db`. Copy it to back it up;
  copy it back to restore. Stop `npm run dev` first.
- **Production:** _TODO (Session 9): managed PostgreSQL backups — who takes them, how often, how a
  restore is tested._

## Rollback

- **Code:** every change lands on `main` through a pull request, so rolling back is reverting that
  merge commit and letting CI run again. Never force-push to `main`.
- **Database:** Prisma migrations are forward-only here. A migration that must be undone needs a new
  migration that reverses it. _TODO (Session 9): write the rollback step for the hosted database._

## Known limitations that affect operations

- **No login.** Everyone who can reach the API can read, change and delete all data (PRD section 8).
  This is why `HOST` defaults to `127.0.0.1` and why the Host check exists. Do not widen either one
  until login is in.
- **One shared data set.** There are no user accounts, so there is no per-user isolation to restore.
- **Starter recipes are read-only.** `PUT`/`DELETE` on them returns 403 by design, not a fault.
- `npm audit` reports 4 high-severity advisories in the Prisma CLI dependency chain. They are build-time
  only and not reachable by a request; the plan is a Prisma 7 upgrade in its own PR (Security Report, finding 5).

## Incident drill

_TODO: fill in after the Session 9 drill. The postmortem goes in `docs/postmortem.md`, using
`Templates/Postmortem_template.md`._
