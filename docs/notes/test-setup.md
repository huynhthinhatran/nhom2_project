# Test setup + CI (Lab 04 Part A & D): plan and progress

Branch: `chore/test-setup` (from `main` @ 668614d). Source: Lab 04 Part A & D, `CLAUDE.md`.

## Decisions
| Question | Decision |
|---|---|
| `.gitignore` ignores `.env.*`, so `server/.env.test` would not reach CI | Commit it: `!server/.env.test`. It only holds `DATABASE_URL="file:./test.db"`, no secrets |
| No `server/.env` in CI, and `tsx --env-file=.env` crashes without it | Server dev script uses `--env-file-if-exists=.env`; in CI `DATABASE_URL=file:./ci.db` comes from the job env |
| Vitest and Playwright fail when there are no tests | One small smoke test per layer |
| How to reset the test DB | Vitest `globalSetup` deletes `prisma/test.db` and runs `prisma migrate deploy` (no `migrate reset`: no prompts, not blocked by Prisma's AI-agent guard). Starter recipes come from the migration |
| CI sets `DATABASE_URL=file:./ci.db` for the whole job | `server/vitest.config.ts` sets `test.env` from `.env.test`, which overrides the shell, so API tests always use `test.db`. `server/test/test-env.ts` throws if `.env.test` points anywhere else |
| Vitest globals | Off. Explicit imports from `vitest`; `client/src/test/setup.ts` runs Testing Library `cleanup()` after each test |

New devDependencies (no others): `vitest`, `supertest`, `@types/supertest` (server); `vitest`,
`@testing-library/react`, `@testing-library/jest-dom`, `jsdom` (client); `@playwright/test` (root).
`@testing-library/dom` is a peer dependency that npm installed automatically (lockfile only).

## Steps (one commit each)
- [x] 1. Install devDependencies. `406895b`
- [x] 2. Server: Vitest + Supertest, `.env.test`, test DB reset, `GET /api/recipes` smoke test. `7c73436`
- [x] 3. Client: Vitest + Testing Library + jsdom, `formatDate` + `App` smoke tests. `30c26de`
- [x] 4. Root `test` / `test:e2e` scripts, `playwright.config.ts`, `e2e/smoke.spec.ts`. `4bc4a19`
- [x] 5. `.gitignore` test output + `.github/workflows/ci.yml`. `2583f14`
- [x] 6. `CLAUDE.md` (stack, commands, structure, test rule) + this file.

## How it was checked
| Check | Result |
|---|---|
| `npm test -w server`: test.db created, `dev.db` modified time unchanged | Pass (1 test) |
| `DATABASE_URL=file:./ci.db npm test -w server` still uses test.db | Pass |
| `.env.test` set to `dev.db` → tests stop with an error | Guard in `test-env.ts` |
| `npm test -w client`, `npm run lint`, `tsc --noEmit` (client) | Pass (3 tests), clean |
| `npm run test:e2e` (Playwright starts `npm run dev`) | Pass (1 test), ports 3000/5173 free afterwards |
| CI steps run locally with `CI=1 DATABASE_URL=file:./ci.db` | Pass |
| `git check-ignore`: test.db, test-results/, playwright-report/, `.env` ignored; `.env.test` tracked | Pass |

## Progress
Next: push, open the PR, check that the Actions run is green (first real run of `npm ci`,
`--with-deps` and the YAML on Linux).

## Follow-ups (not in scope)
- E2E runs against `dev.db` locally; give the E2E server its own DB later.
- Real API tests for US-01/02/05 acceptance criteria (400 / 403 / 404 cases).
- `npm audit`: 4 high in Prisma's dependencies (`deepmerge-ts`, `effect`); the fix is Prisma 7 (breaking).
