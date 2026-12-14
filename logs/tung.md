# AI Engineering Log – Tùng (Nhóm 2 – Recipe Book)

> Individual. One entry per week from Session 3. Template: `Templates/AI_Engineering_Log_template.md`.

### 2026-12-02 – US-02 Manage my ingredients
- **Goal:** build US-02 (list my ingredients with expiry dates: add, edit date, delete) with the
  Plan → Build → Verify loop, one small commit per plan step.
- **Key prompt(s):**
  - "Implement US-02 from docs/PRD.md. Follow CLAUDE.md. Make a step-by-step plan: files to change, new files,
    data model changes, how you will verify each acceptance criterion. Each step must be small enough to review
    in one git diff and leave the app runnable."
  - "Implement only step N of the plan in docs/notes/us-02.md. Stop after it and tell me how to verify it."
- **What the agent did:** branch `feat/us-02-manage-ingredients`, 7 commits (`676608d..b3d92f3`): plan notes,
  `PantryItem` model + migration, `/api/pantry-items` (zod, 400/404), client types/API/form/list +
  dd/mm/yyyy formatter, My Ingredients page + tabs in `app.tsx`, delete with confirmation, inline edit.
- **What I checked:**
  - `npm run lint` and `tsc` after every step.
  - API with `curl`: POST/GET/PUT/DELETE, empty or missing date → 400, `2026-02-30` → 400, unknown id → 404.
  - Browser: AC1–AC4 by hand, including reload (F5) after each one. All pass.
- **What was wrong / what I changed:**
  - The plan included a `README.md` edit that no acceptance criterion needed. Removed it (out of scope).
  - The client step was too big for one diff. Split it into "building blocks" (types, API, date util, form,
    list – not shown yet) and "page + tabs", so each commit stays reviewable and the app keeps running.
  - `git status` showed `migration_lock.toml` as changed, but it was only line-ending noise (CRLF/LF). Did not
    commit it.
  - My environment: Git Bash `curl` mangled the Vietnamese name "trứng" in the JSON body (encoding), and
    `git diff` opened a pager that looked like a hang. Used `git --no-pager diff` and checked the encoding
    before trusting the curl results.
- **What I learned:** reading the plan and every diff before accepting it catches scope creep and noise early;
  the agent does not notice files it should *not* touch.

### 2026-12-03 – PR reviews (US-02 PR #5 and US-05 PR #7)
- **Goal:** review teammates' PRs properly, not just approve: read the diff and leave concrete, actionable
  comments.
- **What I reviewed:**
  - **PR #5 (US-02)** – 4 inline comments:
    1. `formatDate` should check a strict `YYYY-MM-DD` regex before splitting, instead of trusting any string.
    2. The pantry list could reuse the existing `.recipe-list` CSS instead of adding near-duplicate styles.
    3. `parseId` and id `0`: make sure `0` (and other non-positive ids) give 404 and are not treated as valid.
    4. The current tab is lost on reload (always back to Recipes) – fine for now, but worth noting as a follow-up.
  - **PR #7 (US-05)** – 2 inline comments.
- **What I learned:** a good review comment points at one line, says what can go wrong with a concrete input,
  and suggests a fix; edge cases (id `0`, malformed dates, reload) are where AI-written code is weakest.

### 2026-12-04 – Lab 04: US-03 Suggest dishes (test-first) & test suite
- **Goal:** implement US-03 test-first and expand the test suite to >= 10 meaningful tests + 1 full E2E flow,
  plus find & fix 1 weak test.
- **What the agent did:** on `feat/us-03-suggest-dishes`:
  - Committed 17 failing acceptance tests first (`b1d9b68`, all 404), then the plan (`49b1693`).
  - Implemented US-03 without modifying `server/test/`: service (`3272a6f`), `GET /api/suggestions` (`d4d5d54`),
    Suggestions page + tab (`e4aea92`), AC results in `docs/notes/us-03.md` (`44d9165`).
  - Added US-01/05 API tests (`528b198`), US-02 API tests (`86e165a`) and a full-flow E2E test
    `e2e/cook-flow.spec.ts` (`3c48cf8`: recipe → ingredient → suggestion → delete).
- **What I checked:** every test against the PRD before implementing (no conflict found); the 17 tests red
  first, then green. Final run: 50 unit/API tests + 2 Playwright E2E tests passing, `npm run lint` clean.
- **What was wrong / what I changed:**
  - Weak tests: `AC4` and `AC8` only checked `not.toContain` / `toEqual([])`, so they would also pass if the
    endpoint always returned `[]`. Added positive-control dishes/ingredients that *must* be suggested
    (`93a3298`).
  - Clarification: `feat/us-02-manage-ingredients` (`676608d..b3d92f3`, see the 2026-12-02 entry) was a local
    practice branch on my PC. It was not pushed because the team merged PR #5 for US-02 instead.

### 2026-12-04 – Lab 05: Cross-testing 3 automations & reviewing US-04 (PR #16)
- **Goal:** verify the team's Lab 05 automations (`chore/lab05-automations`, PR #15) on Windows + Git Bash,
  and use them to review Feature 4 (`feat/us-04-order-suggestions`, PR #16).
- **What I checked (with timings):**
  - `/test-and-fix server` (`21s`, 1 round): restored the broken `recipes.ts:39`; tests, lint and `tsc` passed
    without touching `server/test/`.
  - `@agent-code-reviewer`: `45s` on the planted bugs (`fbf34b3`), catching `[HIGH] recipes.ts:54-55` and
    `[MED] recipes.ts:53`; `1m 6s` on US-04 against `963ab80`.
  - Playwright MCP: `2m 37s` on My Ingredients CRUD, `3m 27s` on the US-04 Suggestions order (screenshot
    `.playwright-mcp/us-04-suggestions-order.png`).
- **What was wrong / what I learned:**
  - On my newer Claude Code version the `/agents` wizard was removed, so I invoked `@agent-code-reviewer`
    directly.
  - On US-04, `code-reviewer` caught that `Intl.Collator('vi')` in `suggestion-order.ts` still breaks ties by
    case, despite the comment saying otherwise.
  - The `base/us-04` ref was missing on `origin`, so I used `963ab80` as the review base.

### 2026-12-09 – Lab 06: Combined UI, design tokens and accessibility (PR #20)
- **Goal:** integrate the voted UI (Option A top-tab shell + Option B suggestion cards) into the real app,
  with a mini design system and no new dependencies, keeping every existing test green.
- **Key prompt(s):**
  - "Follow CLAUDE.md and Lab 06 (Part B & C) … Show me a numbered step-by-step plan and file list first …
    Wait for my approval before editing code." Then "Go ahead with step N only … Stop after step N."
  - Constraints in the prompt: no change under `server/`, no change to existing test files, no Tailwind /
    lucide-react, keep exact headings, labels and test selectors.
- **What the agent did:** on `feat/ui-suggestions`, one commit per step: `client/src/styles/tokens.css`
  (only place with colours), `index.css` rewritten with tokens only, Suggestions card UI ("Ready to cook" /
  "Almost there", amber "Expires" badge, Starter badge only when `isStarter`), deleted the v0 mock
  (`components/generated/`), "UI rules" in `CLAUDE.md`, then an a11y audit and fixes.
- **What I checked:**
  - Plan before code; every step's diff; `npm test`, `npm run lint`, `npx tsc --noEmit -p client`,
    `npm run test:e2e` after the steps.
  - `git diff --stat main -- server/` empty, no existing test file or `package*.json` changed.
  - Contrast: all token text pairs ≥ 4.5:1 (computed from the oklch values).
  - Playwright MCP at 1280px and 375px with real data; Lighthouse Accessibility = 100 on `localhost:5173`.
- **What was wrong / what I changed:**
  - A test conflict: a group heading "You have everything" would make `getByText(/You have everything/)` match
    twice → I chose the heading "Ready to cook".
  - The browser check found 3 CSS bugs the tests could not see: tab focus ring clipped by `overflow-x`, tabs
    wrapping to two lines at 375px, pantry names breaking one letter per line.
  - Ingredient row inputs had no visible label → visible labels; after a PR review comment they became
    "Ingredient name N" / "Ingredient amount N" so screen readers can tell rows apart without editing the E2E test.
  - The cleanup of my demo pantry data was blocked by the agent's permission check; we kept the 5 items as
    MVP demo data instead of bypassing it.
- **What I learned:** unit tests do not catch layout and focus problems; a real-browser check at 375px is needed.

### 2026-12-09 – Lab 07: Reviewing the security PR (PR #19) and the test PR (PR #14)
- **Goal:** review the team's security fixes and the US-01/02/05 test PR before they reach `main`.
- **What I reviewed:**
  - **PR #19 (Lab 07, security):** 15 files, the 3 new test files (`network-config`, `host-check-api`,
    `input-limits-api`) and `docs/security-report.md`, after the branch was synced with `main` (`5c90422`).
    2 line comments: `hostCheck()` reads `ALLOWED_HOSTS` only once at import (question for deployment), and
    `[correctness]` in `recipe-schema.ts` `.trim()` runs before `.max()`, so a body with many spaces still passes
    zod. Approved: the 4 fixes go to the root cause, have tests, and CI `test` + `security` were green.
  - **PR #14 (tests):** requested changes for 3 points – wrong base branch (`feat/us-03-suggestions`), missing
    latest `main`, and `recipe-form.test.tsx` using `getByLabelText('Ingredient name')` (exact match), which
    would fail after the labels were numbered in PR #20. Approved on 10/12 after all 3 were fixed.
- **What was wrong:** my prediction for PR #14 was right – the test went red as soon as `main` was merged
  (recorded as bug 1 in `docs/bug-hunt.md`).
- **What I learned:** reviewing a PR means checking it against the *current* `main`, not only its own diff.

### 2026-12-09 – Lab 08: Human review of PR #21 (US-06 "I cooked this")
- **Goal:** in-team Lab 08 Part A – review the test files and AC1–AC5 of PR #21 **without AI**, timed, so the
  team could compare human and AI review.
- **What I did:** read `docs/PRD.md` (US-06), `server/test/cooked-api.test.ts` and
  `client/src/pages/suggestions-cooked.test.tsx`; 4 line comments tagged `[tests]`, submitted as "Comment".
  Time: **18:42–18:53 (11 min)**.
  1. `cooked-api.test.ts:118` – AC3 "expires today" checked only the length of `removed`, not status 200 or the DB.
  2. `cooked-api.test.ts:132-133` – starter-recipe test did not check that the ingredient was removed.
  3. `cooked-api.test.ts:160` – missing edge cases: "Almost there" recipe, two items with the same earliest
     date, Vietnam midnight boundary.
  4. `suggestions-cooked.test.tsx:86` – no test for the disabled state while the POST is pending, or for
     "POST ok, reload fails".
- **Result:** the author judged all 4 valid (rows 6–9 in `docs/review-comparison.md`), none of them found by
  the AI review. All were fixed in PR #21 (`da414a1`, `c541c99`); I re-read the new tests and approved.
  After merge on `main`: client 24/24, server 79/79 on my machine.
- **What was wrong:** my edge case 1 assumed "Almost there" should still remove the present ingredients; the
  team decided the opposite (new AC6: only a complete recipe can be cooked, 400 otherwise). A test idea is
  only as good as the business rule behind it.
- **Exit ticket (my rule):** I do not trust an AI review that says "the tests look fine" because it counted
  tests per AC; I read the assertions and check the DB side-effects myself.

---

## Final reflection (Session 10, ~1 page)
1. How did your way of working with the agent change from Session 1 to Session 9?
2. One situation where the agent saved you a lot of time, and one where it cost you time.
3. Which parts of the product can you explain line by line? Which parts can't you, and why?
4. Your personal rules for using coding agents from now on (3–5 rules).
