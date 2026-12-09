# AI Engineering Log – Phạm Hồng Nhật Tân (Nhóm 2 – Recipe Book)

> Individual. One entry per week from Session 3. Template: `Templates/AI_Engineering_Log_template.md`.

### 2026-12-02 – US-02 Manage my ingredients (solo, no pair)
- **Goal:** build US-02 (list ingredients with expiry dates: add, edit date, delete) with the Plan → Build → Verify
  loop, one small commit per plan step.
- **Key prompt(s):**
  - "Implement US-02 from docs/PRD.md. Follow CLAUDE.md. Make a step-by-step plan: files to change, new files, data
    model changes, how you will verify each acceptance criterion. Keep the change as small as possible. Number the
    steps. Each step must be small enough to review in one git diff and must leave the app in a runnable state."
  - "Implement only step N of the plan in docs/notes/us-02.md. Stop after it and tell me how to verify it."
- **What the agent did:** branch `feat/us-02-my-ingredients`, 6 commits: plan notes, `PantryItem` model + migration,
  `/api/pantry-items` (zod validation, 400/404), client API + date formatter, My Ingredients page with a
  Recipes / My Ingredients switch.
- **What I checked:**
  - Ran `npx prisma migrate dev` on my PC: "Already in sync", no new migration, so the migration matches the schema.
  - Ran the app on my PC (`npm run dev`) and checked AC1–AC4 in the browser with the agent: all pass, including
    after reload. The date picker shows dd/mm/yyyy on my Vietnamese Windows.
  - API errors: empty date, 30/02/2026 and empty name → 400; edit of an unknown id → 404.
- **What was wrong / what I changed:**
  - The first plan added `react-router-dom` for two pages. Rejected: new dependency not needed; a tab state is enough.
  - The plan moved `send`/`readError` out of `api/recipes.ts` into a shared file. Rejected: refactor of a US-01 file,
    out of scope. Kept as a follow-up.
  - The plan stored `expiresOn` as `DateTime`. Changed to `YYYY-MM-DD` text: a date at midnight UTC can show as the
    wrong day in Vietnam (UTC+7), and CLAUDE.md already says to store dates as `YYYY-MM-DD`.
  - The plan blocked duplicate names and past dates. Removed: PRD US-03 needs both (earliest date wins; expired
    items are reported as missing).
  - `.gitignore` had a line `logs`, so this file would never be committed. Removed that line (`*.log` still ignores
    real log files).
  - My own mistakes: pasting commands into Git Bash added `^[[200~` and the command failed (I now type them);
    PowerShell blocked `npm` scripts (used Git Bash instead); an old `npm run dev` kept port 3000 busy.
- **What I learned:** fixing the plan took minutes; the `DateTime` mistake would have caused off-by-one-day bugs
  in US-03 and US-04 that are hard to find later.
- **Rule added to CLAUDE.md:** "Implement one plan step at a time. Stop after each step and say how to verify it."

### 2026-12-03 – US-02 review and US-05 Starter recipes (solo)
- **Goal:** finish Lab 03: close the US-02 review, merge the open PRs, and deliver a second Must story (US-05).
- **Review of US-02 (PR #5, reviewer Tùng):** 4 line comments (2 questions, 2 suggestions). Fixed 3 in separate
  commits (strict YYYY-MM-DD regex in `formatDate`, shared list CSS with `.recipe-list`, `parseId` rejects id 0) and
  answered the 4th (tab state on reload is kept in memory on purpose; URL hash is a follow-up).
- **What the agent got wrong:** its first CSS fix for the review deleted the wrong block, so `.recipe-name` got
  `white-space: pre-wrap` and `.pantry-name` lost `flex: 1`. Caught by reading `git diff` before pushing; rebuilt the commit.
- **US-05 plan changes:** the draft added an `isStarter` column, but it already existed from US-01 → removed.
  The draft used a `seed.ts` script → changed to a SQL migration so every new database gets the 3 starter recipes.
  The starter check runs before the body check, so PUT/DELETE on a starter recipe always returns 403 and writes nothing.
- **What I checked:** AC1–AC3 of US-05 on a fresh database (3 starters, no Edit/Delete, 403 + recipe unchanged);
  `isStarter` sent by a client is ignored. AC4 needs US-03 (Suggestions) and is not testable yet.
- **Team note:** no other member took a story this week, so I did US-02 and US-05 alone and merged my own PRs
  after the US-02 review. *Correction (2026-12-09, pointed out by Trân):* US-05 did have a reviewer – Tùng
  reviewed PR #7 (1 question on the `PUT /:id` check order, 1 suggestion on the Starter badge at 375 px), but the
  PR was merged before I answered. Both comments are now answered on PR #7.
- **What I learned:** read the whole diff even for "small" CSS fixes; check the existing schema before planning a migration.

### 2026-12-04 – Lab 04 Part C: tests for US-01/02/05 and review of the US-03 tests (Spec owner)
- **Goal:** Tùng set up Vitest/Supertest/Playwright + CI (PR #12). Trân built US-03 test-first and added the E2E
  main flow and the weak-test fix (PR #13). My part: tests for the stories merged before Lab 04 (US-01, US-02,
  US-05), and checking the US-03 tests against the acceptance criteria in the PRD.
- **Key prompt:** "List extra test cases for US-01, US-02 and US-05 that are not covered yet: edge cases,
  validation errors, not-found, permissions. For each case give: name, input, expected result, and which
  acceptance criterion it protects. Do not write code yet."
- **What the agent did:** proposed 21 cases; we kept the ones that protect an AC or a PRD rule and dropped 7
  (duplicates, tests of zod, a snapshot that only locks in today's markup). Branch `test/us-01-02-05-api`:
  13 server API tests + 4 client tests. Table with every decision: `docs/notes/test-suite.md`.
- **What I checked:** for every new test, a temporary bug in the app code made exactly that test red (table in
  the notes). Server tests pass in 3 random orders, so no test depends on another one's data.
- **Review of PR #13 (Spec owner):** every US-03 AC has a test. Found a weak check in the E2E test: after the
  last reload, "the recipe is gone" passes while the list is still loading. Proof: with a bug where Delete only
  hides the row and never calls the server, the E2E stayed green and the recipe was still in the DB. Waiting
  for a starter recipe before that check turns it red. Also asked for one test for "basics use the same
  matching" (e.g. "  Nước Mắm " counts as a basic), which no test covers.
- **What I learned:** a green test is not proof; breaking the code on purpose shows whether the test can fail.
  In E2E, a "not visible" check right after a reload is almost always green.
- **Rule added to CLAUDE.md:** "Never hard-code values from test data in application code."

### 2026-12-04 – Lab 05: automations (PR #15) and US-04 Order suggestions (PR #16)
- **Goal:** turn what we repeat most into project automations, and build US-04 test-first with them.
- **What the agent did:**
  - PR #15: `/test-and-fix` skill, `code-reviewer` subagent and Playwright MCP, with the evidence from PRs #2–#13
    and safety notes in `docs/automations.md`. Safety is in hooks, not only in the prompt:
    `protect-test-files.mjs` blocks edits to tests, `reviewer-readonly.mjs` only allows read-only commands.
  - PR #16: US-04 in 3 steps – plan, failing tests (7 API + 5 pure + 2 client), then a pure
    `suggestion-order.ts` used by `listSuggestions()`. No test file changed after the tests were committed.
- **What I checked:** the two hooks with sample tool calls (15/15 and 25/25 cases, e.g. `git push`, `sed -i`,
  reading `.env` blocked); US-04 tests red before the code and green after; CI on PR #16 (server 28/28,
  client 8/8, E2E 1/1).
- **What was wrong / what I changed:**
  - The agent's sandbox could not download the Prisma engine, so it ran the server tests once with an in-memory
    stand-in for Prisma. Only CI (real SQLite) counts as the real result; I recorded both separately.
  - US-04 was a stacked branch (on #13 + #15), so the review base had to be marked (`base/us-04`).
  - Not finished by me: the before/after stopwatch times in `docs/automations.md` and the "Automations used"
    part of PR #16. Tùng cross-tested the three automations on Windows (his log); his `code-reviewer` run found
    that `Intl.Collator('vi')` in `suggestion-order.ts` still separates names that differ only by case,
    although the comment says it ignores case. Follow-up.
- **What I learned:** a rule written only in the prompt can be ignored; a hook that blocks the tool call cannot.

### 2026-12-09 – Lab 06: review of the new UI (PR #20, Tùng)
- **Goal:** Tùng built the Lab 06 UI (two generated options, combined design, tokens, a11y fixes) and asked me
  to review it.
- **What I checked (with the agent):** merged PR #20 into `main` locally – no conflict, client 12/12,
  server 28/28; no file under `server/` or `package*.json` changed; v0 mock data removed and the real API
  used; no hex colours in components (only `tokens.css`); SVG icons are `aria-hidden`.
- **What was wrong / what I changed:** every ingredient row had the same labels ("Ingredient name"), so a screen
  reader could not tell rows apart → line comment on PR #20; Tùng numbered the labels (`dc143eb`) and I
  approved. The Lighthouse screenshot is still missing from the PR description.
- **Still open (my part as Product owner):** turn the MVP checkpoint feedback into GitHub issues with the label
  `mvp-feedback`.
- **What I learned:** accessibility checks need the case with two or more rows; with one row the problem
  does not show.

### 2026-12-09 – Lab 07: security scan and fixes (PR #19)
- **Goal:** scan the repo (Semgrep, npm audit, manual review), triage every finding, fix at least 3 at the root
  cause, and add security checks to CI and rules to CLAUDE.md.
- **Key prompt:** the review prompt from the lab (injection, access control, secrets, XSS, CORS, validation,
  error messages), then "Fix this issue … smallest change that removes the root cause. Add a test."
- **What the agent did:** branch `sec/scan-and-fix`, 4 fixes with tests (commits `2b72ce2`, `dda1687`,
  `83cd4c3`, `4332e6b`), Semgrep job + `npm audit` in CI, Security rules in CLAUDE.md,
  `docs/security-report.md` with the triage table.
- **What I checked:** every finding was proved with a request before and after the fix (foreign `Host` header
  200 → 403; 90 000-character steps 201 → 400). I approved the plan and the size limits before any code
  (limits added to PRD section 6). CI: `semgrep --config auto` 0 findings, tests and E2E pass.
- **What was wrong / what I changed:**
  - `semgrep.dev` was blocked on our network, so `--config auto` failed locally; we ran the open rules offline
    and let CI run the real `--config auto`. 56 local findings were noise (i18n, `^` versions) – explained in
    the report instead of silenced.
  - Listening on 127.0.0.1 broke nothing in tests but would have broken the Vite proxy where `localhost`
    resolves to `::1`; the proxy target was changed to `127.0.0.1` and the E2E run again.
  - `npm audit` (4 high in the Prisma CLI) can only be fixed by Prisma 7; an `overrides` attempt broke
    `npm install` and was reverted. Kept as "Later" with the reason; the CI step has `continue-on-error`.
- **What I learned:** with no login, "who can reach the API" is the access control: binding to 127.0.0.1 is not
  enough on its own, because DNS rebinding lets any website reach it through the user's browser.
