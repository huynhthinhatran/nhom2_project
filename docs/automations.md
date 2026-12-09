# Automations (Lab 05)

Three project-scope extensions, committed so every member gets them after `git pull`:

| # | Name | Type | Files |
|---|---|---|---|
| 1 | `/test-and-fix` | Skill (slash command) | `.claude/skills/test-and-fix/SKILL.md`, `.claude/hooks/protect-test-files.mjs` |
| 2 | `code-reviewer` | Subagent | `.claude/agents/code-reviewer.md`, `.claude/hooks/reviewer-readonly.mjs` |
| 3 | `playwright` | MCP server (Part D) | `.mcp.json`, `.claude/settings.json` |

**Requirements on every machine:** Node.js 24 (or 22.13+), Git Bash on Windows (Claude Code runs hooks
with it), `npm install` and the README setup done once. The hooks are plain Node scripts, so there is
nothing else to install. The first time you run `claude` in the repo, accept the trust prompt for the
folder and the approval prompt for the `playwright` server in `.mcp.json` (read the file first).
Check with `/agents` (code-reviewer is listed), `/` (test-and-fix is listed) and `/mcp` (playwright: connected).

## Part A – What we repeat

Counted from our own history (PRs #2–#13, `docs/notes/`, `logs/`, Lab 03 screenshots), not guessed:

| Repeated task | Times so far (evidence) | Time each | Chosen type |
|---|---|---|---|
| Review a branch against the PRD and CLAUDE.md before the PR | 4 PRs needed it: #5 (4 review comments, 3 fix commits), #7 (2 comments by Tùng, merged before they were answered), #12, #13 (open, no review yet) | __ min | **Subagent** (read-only) |
| Run tests / lint / tsc, fix the source, run again | Every code PR lists these checks (#5, #7, #12); since Lab 04 every story is test-first (#13: "tests green, test file unchanged") | __ min | **Skill** `/test-and-fix` |
| Open the app and check each AC by hand, take screenshots | US-01, US-02 (2 screenshots), US-05 (2 screenshots) | __ min | **MCP** (Playwright) |
| Write the PR description with the AC table | #5, #7, #12, #13 | __ min | Not automated yet (idea: `/pr-description`) |

We automated the first two (one per pair) and connected Playwright MCP for the third. Plain
"run `npm test`" was not chosen: it would not save time on its own.

---

## 1. `/test-and-fix` (skill)

**Goal** – Replaces the loop "run the tests, read the failure, fix the code, run again, then lint and
tsc" that we do after every plan step since tests were added in Lab 04 (and the lint + tsc check that
every code PR lists).

**Design**
- Type: skill in `.claude/skills/test-and-fix/SKILL.md`, called as `/test-and-fix`. We used a skill
  (not a plain command file) because it needs its own hook while it runs.
- Input: optional `server`, `client`, or one test file (`$ARGUMENTS`). The skill maps it to
  `npm test`, `npm test -w server`, `npm test -w server -- test/<file>` and so on.
- Output: one-line result, a table *failing test → root cause → fix (file:line) → status*, the files
  changed, and what it could not fix.
- Loop: at most 3 fix rounds. After green tests it runs `npm run lint` and `npx tsc --noEmit -p
  server|client` for the parts it changed.
- Stops early (no code change) on environment problems: missing packages, Prisma client not
  generated, missing `.env`, busy port. It points to the README command instead.
- Tools pre-approved (`allowed-tools`): `Read Grep Glob Edit`, `Bash(npm test *)`, `npm run lint`,
  the two `tsc` commands, `git status`, `git diff`. Everything else still asks.
- `disable-model-invocation: true`: only a person can start it, because it edits source files.
- Why a skill and not a subagent: the fixes happen in the main session, so we see them and review
  `git diff` before we commit.

**How to run it**
```text
/test-and-fix                                  # all workspaces
/test-and-fix server                           # server API tests only
/test-and-fix server/test/suggestions-api.test.ts
/test-and-fix client/src/pages/suggestions.test.tsx
```
Try-out from the lab: change `res.status(400)` to `res.status(200)` in one route, run
`/test-and-fix server`, then check `git diff --stat` (only `server/src/` may change) and
`git diff -- server/test` (must be empty).

**Before vs. after** (measured with a stopwatch on the same broken line; see "How we measured")

| | Manual (prompting step by step) | With `/test-and-fix` |
|---|---|---|
| Time | not measured | 21 s (1 round, Tùng) |
| Prompts typed | not measured | 1 |
| Test files touched | not measured | 0 (blocked by the hook) |
| Quality notes | not measured | restored the broken `recipes.ts:39`; tests, lint and `tsc` green, `server/test/` untouched |

**Safety**
- Must NOT edit tests or test config (`server/test/`, `e2e/`, `client/src/test/`, `*.test.ts(x)`,
  `*.spec.ts(x)`, `vitest.config.ts`, `playwright.config.ts`, `server/.env.test`). **Hard block:** a
  `PreToolUse` hook (`protect-test-files.mjs`) exits with code 2 for Edit/Write/MultiEdit/NotebookEdit
  on those paths, and Claude gets the message "fix the source code instead". The hook fails closed:
  if it cannot read the tool call, the edit is blocked.
- Must NOT skip or special-case tests, add dependencies, run migrations, run E2E, commit or push:
  stated in the prompt; we check `git status` and `git diff` after each run.
- At most 3 rounds, so it cannot loop forever.
- Only the listed commands are pre-approved; any other Bash command asks for permission.
- **Known gaps:**
  1. Bash is not covered by the hook. If the agent asked to run `sed -i` on a test file, the command
     would still need our approval (it is not pre-approved), so a person must read it.
  2. Skill hooks stay active until `/clear` or the end of the conversation. After `/test-and-fix`,
     writing new tests in the same conversation is blocked: run `/clear` first.
  3. The hook needs `node` on the PATH of Git Bash. If `node` is missing, the hook errors and Claude
     Code lets the edit through (non-blocking error), so check `node -v` in Git Bash once.

## 2. `code-reviewer` (subagent)

**Goal** – Replaces the first round of human review: reading the whole diff against the PRD story
and CLAUDE.md before a PR. In #5 the human review raised 4 points (date format check, id 0 reaching
the database, duplicated CSS, tab state on reload): validation, error handling and duplication are all
on the subagent's checklist. #7 had no reviewer at all.

**Design**
- Type: subagent in `.claude/agents/code-reviewer.md`. It runs in its own context, so the long diff
  does not fill the main conversation; only the findings come back.
- Input: the current branch; base `main` unless we name another (`against base/us-04`).
- Output: findings `[HIGH|MED|LOW] file:line – problem – suggested fix`, an AC coverage table
  (which test covers each AC), questions for a human, the checks it ran, and `Ready for PR: yes/no`
  (no if there is any HIGH).
- What it checks, in order: AC vs tests and PRD rules → weakened tests (changed expectations,
  `.skip`, test-data special cases, test files changed after they were added) → CLAUDE.md conventions
  (zod in routes, 400/404/403 format, no `any`, no `localhost:3000`, dates, Vietnam "today") → scope
  (refactors, new dependencies, edited migrations) → leftovers (`console.log`, secrets) → readability.
- It must open every reported line with Read before reporting it (against invented line numbers).
- Tools: `Read, Grep, Glob, Bash` – no `Edit`, no `Write`. `maxTurns: 40`.
- Why a subagent and not a skill: a reviewer should not share the context (and the opinions) of the
  session that wrote the code, and it must not be able to edit.

**How to run it**
```text
@agent-code-reviewer review my branch
@agent-code-reviewer review my branch against base/us-04
Use the code-reviewer subagent on my branch.
```

**Before vs. after** (same branch, stopwatch)

| | Manual review (read diff + checklist) | With `code-reviewer` |
|---|---|---|
| Time | not measured | 45 s on the planted bugs; 1 min 6 s on US-04 (Tùng) |
| Real problems found | not measured | planted bugs: 2 (`[HIGH] recipes.ts:54-55`, `[MED] recipes.ts:53`); US-04: 1 (`Intl.Collator('vi')` still separates names that differ only by case) |
| Wrong findings (line does not exist / not a problem) | – | __ |
| Lab test: planted `console.log` + unvalidated input caught? | – | __ / __ |

**Safety**
- Must NOT edit files: no `Edit`/`Write` in `tools`.
- Bash could still change files (`sed -i`, `echo > file`, `git checkout`). **Hard block:** a
  `PreToolUse` hook (`reviewer-readonly.mjs`) allows only one command at a time from an allow-list:
  `git diff/log/show/status/blame/rev-parse/merge-base/ls-files`, `git branch --show-current`,
  `npm test …`, `npm run lint`, `npx tsc --noEmit -p client|server`. It blocks `; & | > < $(…)`, and
  the git options `--output`, `--ext-diff`, `--textconv`, `--no-index`. Tested with 25 sample tool
  calls (`git push`, `sed -i`, `git checkout --`, `> file`, `&& rm -rf` … all blocked).
- Must NOT read secrets: the same hook blocks Read/Grep on `.env` and `.env.*` (except `.env.example`
  and `.env.test`, which hold no secrets).
- We keep the default permission mode, so `npm test` and `npm run lint` still ask before they run.
- **Known gaps:** `npm test` runs our own test code, which could in theory do anything; we accept it
  because the tests are reviewed in every PR. Project hooks only run in a folder you trusted.

## 3. Playwright MCP (Part D)

**Goal** – Replaces opening the browser by hand to click through each AC and take screenshots.

**Design**
- Type: MCP server, project scope, in `.mcp.json` (same as
  `claude mcp add --scope project playwright -- npx -y @playwright/mcp@0.0.86 --isolated --allowed-origins "http://localhost:5173;http://localhost:3000"`).
- Version pinned to `0.0.86` instead of `@latest`, so an update cannot change what runs on our machines
  without a PR. `-y` stops `npx` from waiting for an install prompt.
- `--isolated`: browser profile in memory, no cookies or logins saved on disk.
- `--allowed-origins`: the browser only requests our app (Vite on 5173, API on 3000).
- `.claude/settings.json` denies 3 of its 25 tools: `browser_run_code_unsafe` (runs code on our
  machine), `browser_evaluate` (runs JavaScript in the page) and `browser_file_upload`.
- Screenshots go to `.playwright-mcp/` (git-ignored); we attach them to the PR.

**How to run it**
```text
npm run dev            # in a second Git Bash window first
```
then in Claude Code:
```text
Use the Playwright tools to open http://localhost:5173, go to My Ingredients and add "trứng"
expiring tomorrow, then open Suggestions and tell me whether the list is in the US-04 order.
Take a screenshot of the final state.
```

**Before vs. after**

| | Manual (browser) | With Playwright MCP |
|---|---|---|
| Time for one flow + screenshot | not measured | 2 min 37 s (My Ingredients CRUD); 3 min 27 s (US-04 Suggestions order) (Tùng) |
| Notes | __ | __ |

**Safety**
- Only an official server (Microsoft's `@playwright/mcp`), pinned version, no API keys in `.mcp.json`.
- Web pages can contain prompt injection. Limits: requests only to localhost (note: Playwright says
  `--allowed-origins` is not a full security boundary and does not cover redirects), no code
  execution tools, no file upload, and Claude Code asks before each MCP tool the first time.
- If `/mcp` shows "Failed to connect" on Windows, run the command from `.mcp.json` in Git Bash to see
  the error; if `npx` is the problem, use `"command": "cmd", "args": ["/c", "npx", …]` locally
  and tell the team before committing it.

---

## How we measured
- `/test-and-fix`: on a clean branch, break one line (`400` → `200` in a route). Manual: fix it by
  prompting the agent as before, stopwatch from the first prompt until tests, lint and tsc are green.
  `git checkout -- .`, break the same line again, run `/test-and-fix server`, stopwatch until the report.
- `code-reviewer`: same branch. Manual: read `git diff` with the PR checklist. Then run the subagent.
  Count findings that are real and findings that are wrong.
- Playwright MCP: one flow (add an ingredient, open Suggestions, screenshot) by hand, then with MCP.

## Tested on another member's machine
Source: `logs/tung.md` (Lab 05 entry, PR #18). The manual side of the before/after tables was not measured.
| Automation | Who | Result | Time | Unclear parts |
|---|---|---|---|---|
| `/test-and-fix` | Tùng (Windows + Git Bash) | fixed the planted break, tests/lint/tsc green, no test file touched | 21 s | – |
| `code-reviewer` | Tùng | caught both planted bugs; on US-04 found the `Intl.Collator` case issue | 45 s / 1 min 6 s | `/agents` wizard is gone in his newer Claude Code, so he called `@agent-code-reviewer` directly; `base/us-04` was not on `origin`, used `963ab80` |
| Playwright MCP | Tùng | checked My Ingredients CRUD and the US-04 order, screenshot taken | 2 min 37 s / 3 min 27 s | – |
