# AI Engineering Log – Huỳnh Thị Nhã Trân (Nhóm 2 – Recipe Book)

> Individual. One entry per week from Session 3. Template: `Templates/AI_Engineering_Log_template.md`.

### 2026-12-03 – Lab 03 wrap-up: merging PRs #7–#10 and checking the Lab 03 deliverables (Tech lead)
- **Goal:** as Tech lead, merge the open Lab 03 PRs and check the whole repo against the Lab 03 guide
  (deliverables, grading rules, final checklist) before Session 4.
- **Key prompt(s):**
  - "Do Lab 3 with the files Huong_dan_Lab03_Plan_Build_Verify and Lab03_Plan_Build_Verify, look at
    github.com/huynhthinhatran/nhom2_project to see how far the other members got, then check everything."
- **What the agent did:** read both guide files, the git history of `main`, every PR (#1–#10) with its reviews and
  line comments, `CLAUDE.md`, `docs/notes/us-02.md`, `docs/notes/us-05.md` and the logs. It ran `npm ci`,
  `npm run lint` and `tsc` (client), and applied all 3 migrations to an empty SQLite database
  (3 starter recipes, 4/4/6 ingredients, cascade delete works). It could not start the server: its sandbox
  blocks the Prisma engine download.
- **What I checked:** I ran `npm run dev` on my PC and opened a starter recipe: the "Starter" label shows and
  there are no Edit/Delete buttons. I read Tùng's 2 line comments on PR #7 and compared the Lab 03 checklist
  with the repo myself.
- **What was wrong / what I changed:**
  - I merged PR #7 (US-05) while Tùng's 2 review comments had no answer yet. The guide says approve and merge only
    after comments are resolved. Asked Tân to answer them.
  - PR #7 and `logs/tan.md` say "no reviewer", but Tùng did review PR #7. Asked Tân to correct this.
  - `logs/tung.md` names commits `676608d..b3d92f3` on `feat/us-02-manage-ingredients`, but this branch is not on
    GitHub. Asked Tùng to push it or say that it was a practice run on his PC.
  - My own log was missing; this is my first entry.
- **What I learned:** As a reviewer I should wait until every review comment is answered before merging,
  because merging early hides open problems from the rest of the team.
