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
