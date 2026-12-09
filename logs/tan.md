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
