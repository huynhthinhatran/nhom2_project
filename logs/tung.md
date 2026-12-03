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

---

## Final reflection (Session 10, ~1 page)
1. How did your way of working with the agent change from Session 1 to Session 9?
2. One situation where the agent saved you a lot of time, and one where it cost you time.
3. Which parts of the product can you explain line by line? Which parts can't you, and why?
4. Your personal rules for using coding agents from now on (3–5 rules).
