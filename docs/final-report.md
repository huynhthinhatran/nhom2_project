# Final Report – Recipe Book with "What Can I Cook?" (Nhóm 2)

> Draft assembled from the repository on 2026-12-09. Sections that depend on work not yet done
> (deployment, the incident drill, the cross-team review) are marked _TODO_ and must not be
> submitted as they stand.

## 1. Problem & users

Students in dorms and rented rooms buy vegetables, eggs and meat, forget what is in the fridge, and
throw food away. When they do want to cook they cannot tell what dish they can make from what they
already have, so they search for a long time or buy more. Their recipes are scattered across TikTok,
Facebook and screenshots.

**Users.** One role, "Cook": a student who cooks at home. Primary group is occasional cooks, who cook
a few times a week so food sits in the fridge longer. Secondary group is beginners, who want to cook
but know few dishes, which is why starter recipes exist.

**Evidence — the honest state.** No target user has been interviewed. The only first-hand account is
from the Product owner, who cooks about 14 meals a week and is explicitly *not* in the target group.
This is recorded in `docs/problem-statement.md` and PRD section 2 as an open assumption.
_TODO: either run the interviews and replace this paragraph with what they showed, or keep it as a
stated limitation. Do not invent evidence._

## 2. Solution

A web app that is a recipe book plus a "what can I cook now?" helper. The cook saves recipes with
their ingredients, lists the ingredients at home with an expiry date, and opens Suggestions to see
dishes they can cook, with the dishes that use the soonest-expiring ingredients first.

Five Must stories, all in `docs/PRD.md`:

| Story | What it gives the cook |
|---|---|
| US-01 | Create, view, edit and delete recipes |
| US-02 | List ingredients at home with expiry dates |
| US-03 | Suggest dishes that match those ingredients, at most one missing |
| US-04 | Order suggestions: complete dishes first, then soonest expiry, then name |
| US-05 | Read-only starter recipes so a new database is not empty |

Three screens: Recipes, My Ingredients, Suggestions.

**Success test for v1 (from the PRD):** 5 students from the target group each get a prepared
ingredient list; time is measured from opening Suggestions to choosing a dish; pass is at least 4 of
5 within 2 minutes. _TODO: run it and put the result here._

**Screenshots of the main flow** are in `docs/ui/`, taken from the running app while verifying the
combined UI (commit `2133877`):

| File | Shows |
|---|---|
| `combined-desktop.png` | The shipped UI at desktop width: top-tab shell with suggestion cards |
| `combined-mobile-375.png` | The same at 375 px, after the tab and pantry-name layout fixes |
| `option-a.png`, `option-a-mobile-375.png` | Design option A, the shell that was chosen |
| `option-b.png`, `option-b-mobile-375.png` | Design option B, whose suggestion cards were chosen |

The final UI is Option A's shell with Option B's suggestion cards, planned in
`docs/notes/ui-suggestions.md`.

## 3. Architecture

```
client/  React + Vite + TypeScript     →  /api/... through the Vite proxy
server/  Node + Express + TypeScript   →  routes → zod validation → services → Prisma
                                          middleware: host-check, error-handler
database SQLite via Prisma (dev.db)       PostgreSQL planned for Session 9
```

npm workspaces monorepo. Routes stay thin: every request body is validated with zod in the route
before a service is called. Business logic for matching and ordering lives in
`server/src/services/` (`suggestion-rules.ts`, `suggestion-order.ts`, `suggestion-service.ts`),
not in the route, so it can be tested without HTTP.

**Design decisions worth naming:**

- **Dates stored as `YYYY-MM-DD` text, not `DateTime`.** A timestamp at midnight UTC shows as the
  previous day in Vietnam (UTC+7), which would have produced off-by-one-day bugs in US-03 and US-04.
  Caught while reviewing an agent plan, recorded in `logs/tan.md`.
- **`isStarter` is set by the server only.** A client that sends it is ignored, and PUT/DELETE on a
  starter recipe returns 403 before the body is even checked.
- **Starter recipes seeded by SQL migration, not a seed script,** so every new database has them.
- **No router library.** Tab state in `app.tsx` was enough for three screens; adding
  `react-router-dom` was rejected as an unneeded dependency.

```
                    Browser (student's laptop)
                              |
                    http://localhost:5173
                              |
        +---------------------v----------------------+
        |  client/  React 19 + Vite + TypeScript      |
        |  app.tsx (tab state: Recipes / My           |
        |  Ingredients / Suggestions)                 |
        |  components/  recipe-list, recipe-form,     |
        |               recipe-detail, pantry-*       |
        |  api/  recipes.ts, pantry-items.ts,         |
        |        suggestions.ts                       |
        +---------------------+----------------------+
                              |  /api/...  (Vite proxy, no hard-coded host)
        +---------------------v----------------------+
        |  server/  Node + Express + TypeScript        |
        |                                              |
        |  middleware/  host-check  -> 403 on unknown  |
        |               error-handler -> {error: ...}  |
        |                                              |
        |  routes/  recipes | pantry-items |           |
        |           suggestions                        |
        |           (zod validation happens here)      |
        |                                              |
        |  services/  recipe-service                   |
        |             pantry-item-service              |
        |             suggestion-rules  (matching)     |
        |             suggestion-order  (ordering)     |
        |             suggestion-service               |
        +---------------------+----------------------+
                              |  Prisma Client
        +---------------------v----------------------+
        |  SQLite  server/prisma/dev.db                |
        |  Recipe | RecipeIngredient | PantryItem      |
        |  (PostgreSQL planned for Session 9)          |
        +----------------------------------------------+

Listens on 127.0.0.1 only. No login, no external APIs.
```

The layering rule is the point of the diagram: a route never contains business logic, and a service
never parses a request. US-03 matching and US-04 ordering live in `suggestion-rules.ts` and
`suggestion-order.ts`, which is why they can be tested without starting an HTTP server.

## 4. AI-native workflow

**CLAUDE.md** is the main control. It holds the stack, the commands, the project structure, the
domain rules taken from the PRD, security rules, and a "Workflow rules for the agent" section. Rules
were added when the agent misbehaved, not written up front. Two examples: "Implement one plan step at
a time. Stop after each step and say how to verify it," added after a plan arrived too big to review;
and "Commit new files with `git add -A`, not `git commit -am`," added after new files were missed.

**Plan → Build → Verify.** Each story starts with a plan written to `docs/notes/us-XX.md`, then one
small commit per plan step, each one reviewable in a single diff and leaving the app runnable.

**Where the agent was wrong and a human caught it.** This is the part worth reporting:

- A plan added `react-router-dom` for two pages — rejected, tab state was enough.
- A plan proposed `DateTime` for expiry dates — rejected, see section 3.
- A plan blocked duplicate names and past dates — rejected, because US-03 needs both.
- A plan added an `isStarter` column that already existed — removed after checking the schema.
- A CSS fix for a review comment deleted the wrong block; caught by reading `git diff` before pushing.
- Two tests (`AC4`, `AC8`) only asserted `not.toContain` / `toEqual([])`, so they would also have
  passed against an endpoint that always returned `[]`. Positive controls were added.

**Automations (Lab 05), timed on a second member's machine:**

| Automation | What it does | Measured |
|---|---|---|
| `/test-and-fix` (skill) | Runs tests, lint and tsc; fixes source only, never `server/test/`, max 3 rounds | 21 s, 1 round, restored a deliberately broken line |
| `@agent-code-reviewer` (subagent) | Read-only review against the PRD and CLAUDE.md | 45 s on planted bugs (found both); 1 m 6 s on the US-04 PR, where it caught that `Intl.Collator('vi')` still breaks ties by case despite a comment claiming otherwise |
| Playwright MCP | Browser checks against the running dev server | 2 m 37 s on My Ingredients CRUD; 3 m 27 s on the US-04 suggestion order |

**What did not work:** the `/agents` wizard was gone in a newer Claude Code version, so the subagent
had to be invoked directly; a `base/us-04` ref was missing on `origin`, so a commit SHA was used as
the review base.

## 5. Quality

**Tests.** 7 server test files with 41 server tests (Vitest + Supertest), 5 client test files with 12
client tests (Vitest + Testing Library + jsdom), and 2 Playwright E2E specs in `e2e/`. US-03 was built
test-first: 17 acceptance tests were committed failing, then the implementation went in without
touching `server/test/`.

Verified on 2026-12-09 in a clean checkout of `main`: `npm run lint` clean in both workspaces,
`npm test -w client` 12 passed. The server suite could not be run in that environment because Prisma
engine binaries could not be downloaded through the network proxy; it is not a code failure.
_TODO: paste a full `npm test` run from a team machine._

**CI.** GitHub Actions on every pull request and push to `main`: a `test` job and a `security` job
that runs Semgrep with `--config auto` in the Semgrep container. Actions are pinned to full commit
SHAs with the version in a comment.

**Security (Session 7, full detail in `docs/security-report.md`).** Semgrep, `npm audit` and a manual
review found 3 real issues plus 2 supply-chain items. Four were fixed: the API now listens on
`127.0.0.1` by default; unknown `Host` headers are rejected (DNS rebinding, verified with
`Host: attacker.example` → 200 before, 403 after); every string and array has a `.max()` after a
90 000-character recipe was accepted with 201; GitHub Actions are pinned to SHAs. Checked and not
found: SQL injection, XSS, secrets in code or history, stack traces to the client, CSRF.

**Review process.** Every change goes through a pull request with the template in
`.github/pull_request_template.md`; `main` is protected. Reviews are line comments with a concrete
failing input, not approvals — for example `parseId` and id `0`, and a strict `YYYY-MM-DD` regex in
`formatDate` instead of trusting any string.

## 6. Deployment & operations

_TODO (Session 9). Nothing is deployed yet. `docs/runbook.md` holds the local runbook and lists every
field the deploy must fill: hosted URLs, PostgreSQL, a `/health` route (which does not exist yet),
`ALLOWED_HOSTS` for the public domain, backups and rollback. The incident drill and
`docs/postmortem.md` also belong here._

## 7. Team contribution

Reconstructed from the git history of `main` (58 commits, 30/11 to 09/12/2026). PR numbers come from
merge commits and squash subjects, not from the GitHub API, so treat the counts as a floor.

| Member | Role | Main contributions | Commits | PRs authored | PRs merged by them |
|---|---|---|---|---|---|
| Trân (`Nha Tran`, `huynhthinhatran`) | Tech lead | Repo and course templates; CLAUDE.md and `.gitignore`; scaffold of client and server with US-01 Recipe CRUD and the README; US-03 Suggest dishes, built test-first | 14 | #2 (scaffold + US-01), #13 (US-03) | #1, #7, #8, #9, #10, #12, #18, #19 |
| Phạm Hồng Nhật Tân (`NHAT TAN`, `phamhongnhattan-boop`) | Product/Spec owner | Problem statement; PRD v1 after the Q1–Q10 interview; Lab 03 workflow rules in CLAUDE.md; US-02 Manage my ingredients; US-05 Starter recipes; PR template; Lab 05 automations; US-04 Order suggestions | 16 | #3, #4, #5 (US-02), #6, #7 (US-05), #9, #15 (automations), #16 (US-04) | – |
| Tùng (`gnutho1401`) | QA/Test lead + Reviewer | Server and client test setup (Vitest, Supertest, Testing Library, jsdom); CI workflow; Playwright E2E and root test scripts; test and UI rules in CLAUDE.md; the whole design-token and UI pass (tokens, suggestion cards, accessibility fixes, screenshots); reviews of PR #5, #7 and #16 | 21 | #10, #12 (test setup), #18, #20 (UI) | #2, #20 |
| Thiện | Security & DevOps lead | **No commits under any name appear in the history of `main`.** The Session 7 security work (four fixes, the Semgrep CI job and the security report) was produced on `sec/scan-and-fix` by agent commits and merged as PR #19 by Trân. | 0 | – | – |
| Claude Code (agent) | – | 7 commits on `sec/scan-and-fix`: the four security fixes, the Semgrep job, the audit notes and the security report | 7 | – | – |

_The row for Thiện states what the repository shows, not why. Before submitting, Thiện should either
add the work he did (it may sit on an unmerged branch or on another account) or the team should agree
how to describe the split. Do not fill this row with a guess._

_Reviews: PR review counts are not in the git history. Tùng's reviews of #5, #7 and #16 are recorded
in `logs/tung.md`; the rest must be read off the PR list on GitHub._

## 8. Lessons learned & next steps

**Lessons that came out of the work, not out of a list:**

- Reading the plan is cheaper than reading the diff, and reading the diff is cheaper than debugging.
  The `DateTime` decision took minutes to reject and would have cost days in US-03 and US-04.
- The agent does not notice files it should *not* touch. Scope creep arrived as README edits and
  refactors of files the story did not need.
- Agent-written tests can be green and worthless. A test that only asserts "X is not in the list"
  passes against an endpoint that returns nothing at all.
- Edge cases are where agent code is weakest: id `0`, malformed dates, state lost on reload.

**Next steps:** deploy with PostgreSQL (Session 9); add a `/health` route; upgrade to Prisma 7 in its
own PR to clear the audit findings; `app.disable('x-powered-by')`; add login, and with it the
ownership checks already written into CLAUDE.md.

_TODO: "what we would do differently" and the EXE101 question need the team's own answers._
