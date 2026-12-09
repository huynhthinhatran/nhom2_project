# Security Report – Nhóm 2, Recipe Book (Session 7)

Branch: `sec/scan-and-fix` (from `main` at `c2722d8`, after US-04). Template: `Templates/Security_Report_template.md`.

## 1. Scans run
| Tool | Command | Date | # findings |
|------|---------|------|-----------|
| Semgrep 1.188.0 | `semgrep scan --config <semgrep-rules: javascript, typescript, generic, yaml, json, html>` (543 rules, see note) | 2026-12-09 | 59 → 56 after the fixes (0 real issues left) |
| Semgrep in CI | `semgrep scan --config auto --error` (new `security` job, 261 rules, 93 files) | 2026-12-09 | 0 after the fixes – [Actions run 48206505602](https://github.com/huynhthinhatran/nhom2_project/actions/runs/48206505602) |
| npm audit | `npm audit --workspaces` | 2026-12-09 | 4 high (one chain in the Prisma CLI) |
| Manual / agent review | security-review prompt from the lab + the 5 manual checks, each one verified with a request | 2026-12-09 | 7 checked, 3 real issues |

**Note on Semgrep `--config auto`:** our machine could not reach `semgrep.dev` (the registry download was refused by
the network proxy), so `--config auto` failed. We ran the same open rules from
`github.com/semgrep/semgrep-rules` for our languages (JS/TS, JSON, YAML, HTML, generic secrets) offline. The CI job
uses the real `--config auto`.

## 2. Findings overview
- **Categories found:** missing network restriction for an API without login (exposure / broken access control),
  DNS rebinding, missing input size limits (resource exhaustion), mutable GitHub Action tags (supply chain),
  vulnerable dev dependency (Prisma CLI).
- **Not found (checked):** SQL injection, XSS, secrets in code or history, stack traces to the client, CSRF.

### Triage table
| # | Source | Finding | File:line | Real issue? | Severity | Decision |
|---|--------|---------|-----------|-------------|----------|----------|
| 1 | Manual review | API listens on every network interface and has no login: anyone on the same Wi-Fi (dorm, campus) can read, change and delete all data | `server/src/index.ts:5` | Yes | High | **Fix now** (Fix 1) |
| 2 | Manual review | No Host header check: a website can use DNS rebinding to call the local API from the victim's browser as same-origin. Verified: `Host: attacker.example` → 200 | `server/src/app.ts:9` | Yes | High | **Fix now** (Fix 2) |
| 3 | Manual review | No maximum length on any text field or on the ingredient list. Verified: a recipe with 90 000 characters of steps → 201 | `server/src/routes/recipe-schema.ts:5,22,33`, `pantry-item-schema.ts:8` | Yes | Medium | **Fix now** (Fix 3) |
| 4 | Semgrep `github-actions-mutable-action-tag` (×3) | `uses: actions/...@v4` can be repointed by the action owner | `.github/workflows/ci.yml:17,19,47` | Yes | Medium | **Fix now** (Fix 4) |
| 5 | npm audit | `deepmerge-ts <8` (GHSA-ggr8-5vv4-36mx, stack exhaustion) and `effect <=3.22.0` (GHSA-7589-6fvf-x4pw, ReDoS), via `prisma` → `@prisma/config` | `package-lock.json` | Yes, but not reachable by an attacker | Low (for us) | **Later**: both are only used by the Prisma CLI to read our own `schema.prisma`/config at build time. No user input reaches them and they are not used by the running server (`@prisma/client`). `npm audit fix --force` installs Prisma 7 (breaking). An `overrides` test (`effect 3.22.6`, `deepmerge-ts 8.0.2`) broke `npm install`, so it was reverted. Plan: upgrade to Prisma 7 in its own PR. CI runs `npm audit` with `continue-on-error` until then |
| 6 | Semgrep `package-dependencies-check` (×15) | `^` version ranges in `package.json` | `package.json`, `client/package.json`, `server/package.json` | False positive | – | **Ignore**: `package-lock.json` is committed and CI uses `npm ci`, which installs the exact locked versions and fails if the lock does not match. Ranges only matter on `npm install`, which a person runs and reviews |
| 7 | Semgrep `jsx-not-internationalized` (×41) | JSX text without i18next | `client/src/**` | False positive | – | **Ignore**: a portability rule, not a security rule (not in `--config auto`). Plain JSX text is escaped by React, so it cannot cause XSS |
| 8 | Manual check | `X-Powered-By: Express` header shows the framework | `server/src/app.ts` | Yes | Low | **Fixed** (2026-12-09, branch `feat/health-endpoint`): `app.disable('x-powered-by')` added with the `/health` route, which was the next server change. Verified: the response to `GET /health` carries no `X-Powered-By` header |

### The five manual checks from the lab
| Check | Result |
|-------|--------|
| 1. Can a signed-in user change another user's data by changing an id? | No login and no users yet (PRD section 7: "Login and user accounts – Session 7 at the earliest"). Everyone shares one list (PRD section 8, known limitation). This is why findings 1 and 2 matter: the only protection today is that the API is reachable from this computer only. Ownership checks are now a CLAUDE.md rule for when login is added |
| 2. Are passwords hashed? | No passwords exist (no login). Rule added to CLAUDE.md: bcrypt/argon2 |
| 3. Secrets in code or git history? | `git log --all -p \| grep -iE 'secret\|api[_-]?key\|password\|token\|DATABASE_URL'`: only `DATABASE_URL="file:./test.db"` / `file:./ci.db` (local SQLite paths, not secrets) and text in docs. `.env` is in `.gitignore` and was never committed |
| 4. `dangerouslySetInnerHTML`? | `grep -rn dangerouslySetInnerHTML client/src` → none. All user text is rendered as React text (escaped) |
| 5. Stack traces returned to the client? | No. `server/src/middleware/error-handler.ts` returns `{ "error": "Internal server error" }` (500) or `{ "error": "Invalid request body or URL" }` (400) and logs the error on the server only. Verified: invalid JSON → 400 with the generic message |

Other checks from the agent review prompt:
- **Injection:** all database access uses Prisma query methods with parameters; no `$queryRaw`/`$executeRaw`, no
  `child_process`. Not exploitable.
- **CSRF:** a cross-site HTML form can only send `text/plain` or form data; `express.json()` ignores those, so zod
  returns 400 (verified: `text/plain` POST → 400 "Request body must be a JSON object"). JSON bodies, PUT and DELETE
  need a CORS preflight, and the API sends no `Access-Control-Allow-Origin` header (verified), so the browser blocks
  them. Not exploitable. DNS rebinding was the remaining way around this (finding 2).
- **CORS:** no CORS middleware; the client uses the Vite proxy (same origin). Correct as is.

## 3. Fixes (4)

### Fix 1 – API listens on 127.0.0.1 by default
- **File / lines:** `server/src/index.ts`, new `server/src/network-config.ts`, `client/vite.config.ts:9-10`,
  `server/.env.example`. Commit `2b72ce2`.
- **Rule / category:** exposure of an unauthenticated service (broken access control).
- **Risk (what an attacker could do):** `app.listen(3000)` listens on all interfaces. On a shared network (FPT dorm or
  campus Wi-Fi) anyone could run `curl -X DELETE http://<our-ip>:3000/api/recipes/7` or read and replace our whole
  ingredient list. There is no login to stop them.
- **Change (before → after):**
```diff
 const PORT = 3000
+const HOST = getListenHost()   // env HOST, default "127.0.0.1"

-app.listen(PORT, (error) => {
+app.listen(PORT, HOST, (error) => {
```
```diff
-    proxy: { '/api': 'http://localhost:3000' },
+    // 127.0.0.1, not localhost: the API listens on IPv4 only, and localhost can resolve to ::1.
+    proxy: { '/api': 'http://127.0.0.1:3000' },
```
- **Why this fixes the root cause:** the root cause is that an API without login was reachable from other computers.
  Now the operating system only accepts connections from this computer. A deployed server (Session 9) must set
  `HOST=0.0.0.0` on purpose, which makes the decision visible.
- **How the agent was used / what we had to correct:** the agent first changed only `index.ts`. We asked what else
  talks to the API: the Vite proxy used `localhost`, which can resolve to `::1` (IPv6) while the server now listens on
  IPv4 only. The proxy target was changed to `127.0.0.1` and the E2E tests (through Vite) were re-run.
- **Test:** `server/test/network-config.test.ts` (default is `127.0.0.1`, blank `HOST` falls back, `HOST` overrides).
- **Re-scan result:** all tests pass (server 46, client 8, E2E 2). Semgrep: no new findings.

### Fix 2 – Reject unknown Host headers (DNS rebinding)
- **File / lines:** new `server/src/middleware/host-check.ts`, `server/src/app.ts:9`,
  `server/src/network-config.ts`. Commit `dda1687`.
- **Rule / category:** DNS rebinding → broken access control.
- **Risk:** Fix 1 is not enough on its own. A student opens a page on `attacker.example` while the app runs. The page
  makes `attacker.example` resolve to `127.0.0.1`, then calls `http://attacker.example:3000/api/...`. For the browser
  this is the same origin, so it can read and delete all recipes and ingredients. Before the fix:
  `curl -H "Host: attacker.example:3000" http://localhost:3000/api/recipes` → **200** with all data.
- **Change (before → after):**
```diff
 export const app = express()

+app.use(hostCheck())
 app.use(express.json())
```
```ts
// server/src/middleware/host-check.ts
const hostname = host.replace(/:\d+$/, '')
if (!allowed.has(hostname)) {          // localhost, 127.0.0.1, [::1] + ALLOWED_HOSTS
  res.status(403).json({ error: 'Host not allowed' })
  return
}
```
- **Why this fixes the root cause:** in a rebinding attack the browser still sends the attacker's host name in the
  `Host` header; it cannot change it. The server now answers only for its own names, before any route or body parser
  runs. The exact-match set (not `startsWith`) also blocks `localhost.attacker.example`.
- **How the agent was used / what we had to correct:** we checked that the Vite proxy keeps `Host: localhost:5173`
  (no `changeOrigin`) so the app still works, and that Supertest sends `127.0.0.1:<port>`, so no existing test had to
  change.
- **Test:** `server/test/host-check-api.test.ts` – local names → 200; `attacker.example` GET → 403; POST → 403 and the
  pantry list is unchanged; `localhost.attacker.example` → 403.
- **Re-scan result:** same request after the fix → **403** `{ "error": "Host not allowed" }`. All tests pass.

### Fix 3 – Size limits on request bodies
- **File / lines:** `server/src/routes/recipe-schema.ts`, `server/src/routes/pantry-item-schema.ts`, PRD section 6.
  Commit `83cd4c3`.
- **Rule / category:** missing input validation → resource exhaustion (OWASP API4: unrestricted resource consumption).
- **Risk:** one request could store ~100 KB (the `express.json` default limit). Verified: a recipe with 90 000
  characters of steps → 201. A loop of such requests fills the SQLite file, makes the Recipes page slow to load, and
  a recipe with thousands of ingredients makes Suggestions matching slower for everyone.
- **Change (before → after):**
```diff
-const requiredText = (message: string) => z.string(message).trim().min(1, message)
+export const MAX_NAME_LENGTH = 100
+export const MAX_STEPS_LENGTH = 5000
+export const MAX_AMOUNT_LENGTH = 50
+export const MAX_INGREDIENTS = 50
+const requiredText = (message: string, label: string, max: number) =>
+  z.string(message).trim().min(1, message).max(max, `${label} must be at most ${max} characters`)
...
-      .min(1, 'At least one ingredient is required'),
+      .min(1, 'At least one ingredient is required')
+      .max(MAX_INGREDIENTS, `A recipe can have at most ${MAX_INGREDIENTS} ingredients`),
```
- **Why this fixes the root cause:** the cause was that zod checked only the minimum. Every string and the array now
  have a maximum in the same zod schema that already guards every route, so there is no route that skips it. The
  limit is counted after trimming, so it matches what is stored. Limits were approved by the Product/Spec owner and
  added to PRD section 6.
- **How the agent was used / what we had to correct:** limits were chosen with the Product owner (the PRD had none).
  The 3 starter recipes were checked: they are far below the limits.
- **Test:** `server/test/input-limits-api.test.ts` – each limit + 1 → 400 with the message and nothing saved; exactly
  at each limit → 201; PUT with too long steps → 400 and the old recipe is kept; pantry name POST/PUT.
- **Re-scan result:** 90 000-character steps → 400 "Steps must be at most 5000 characters". All tests pass.

### Fix 4 – Pin GitHub Actions to commit SHAs
- **File / lines:** `.github/workflows/ci.yml:17,19,47` (+ the new security job). Commit `4332e6b`.
- **Rule / category:** Semgrep `yaml.github-actions.security.github-actions-mutable-action-tag` (supply chain).
- **Risk:** whoever controls `actions/checkout` (or a stolen maintainer token) can move the `v4` tag to malicious
  code; our CI would run it with the repository token. This happened to `tj-actions/changed-files` in 2025.
- **Change (before → after):**
```diff
-      - uses: actions/checkout@v4
+      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0
-      - uses: actions/setup-node@v4
+      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0
-        uses: actions/upload-artifact@v4
+        uses: actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02 # v4.6.2
```
- **Why this fixes the root cause:** a commit SHA cannot be repointed. The SHAs were read with
  `git ls-remote --tags https://github.com/actions/<name>` for the release tag in the comment.
- **Re-scan result:** Semgrep on `ci.yml` → 0 findings (was 3).

## 4. Prevention
- **Security scan in CI:** `.github/workflows/ci.yml`, job `security` (container `semgrep/semgrep`,
  `semgrep scan --config auto --error`). It is **not required** yet; make it a required check in branch protection
  once it is green on `main` (it is already green on this PR: 0 findings).
- **npm audit in CI:** step `npm audit --audit-level=high` in the `test` job, with `continue-on-error: true` until the
  Prisma 7 upgrade (finding 5). Then remove `continue-on-error`.
- **New security rules in CLAUDE.md:** section "Security rules" (network exposure, ownership checks when login is
  added, zod `.max()` on every field, no raw SQL, no secrets or stack traces, no `dangerouslySetInnerHTML`, no CORS
  `*`, pinned Actions, untrusted text is data, no `nosemgrep` without a reason).

## 5. Prompt injection (Part D) – where untrusted text can reach our agent
- **Our own database:** recipe names, steps and ingredient names are typed by users. When the agent reads `dev.db`,
  API responses or Playwright MCP page snapshots, that text could contain "ignore previous instructions…".
- **GitHub:** issue and PR comments that `@agent-code-reviewer` or `gh` reads.
- **npm packages:** READMEs and `postinstall` output read during `npm install`.
- **Web pages:** anything fetched while researching a fix.
- What protects us: our permission prompts (we do not use bypass mode), the `deny` list in `.claude/settings.json`
  for Playwright `browser_run_code_unsafe` / `browser_evaluate`, the read-only reviewer hook, and the new CLAUDE.md
  rule. In auto-accept or bypass mode, only the model's own judgement would be left.

## 6. Most dangerous finding (exit ticket)
**DNS rebinding (finding 2).** Any website a team member opens while `npm run dev` is running could read and delete
all recipes and ingredients through the victim's own browser, even though the API only listens on 127.0.0.1. Fixed by
answering only requests whose `Host` is one of our own names (403 otherwise), with tests for reads, writes and
look-alike names.
