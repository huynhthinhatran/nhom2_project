---
name: test-and-fix
description: Run the same checks as CI (unit/API tests, lint, TypeScript), fix failures in SOURCE code only (never tests or test config), repeat at most 3 times, then report. Use after implementing a plan step when tests are red.
argument-hint: "[server | client | server/test/<file>.test.ts | client/src/<file>.test.tsx]"
disable-model-invocation: true
allowed-tools: Read Grep Glob Edit Bash(npm test *) Bash(npm run lint) Bash(npx tsc --noEmit -p client) Bash(npx tsc --noEmit -p server) Bash(git status *) Bash(git diff *)
hooks:
  PreToolUse:
    - matcher: "Edit|Write|MultiEdit|NotebookEdit"
      hooks:
        - type: command
          command: 'node "${CLAUDE_PROJECT_DIR}/.claude/hooks/protect-test-files.mjs"'
---

# /test-and-fix

Goal: make the failing checks pass by fixing the source code, without touching any test.
Follow `CLAUDE.md` and `docs/PRD.md`. The tests are the spec: a red test means the code is wrong,
unless you can show with the PRD that the test is wrong.

## State before you start
- Branch: !`git branch --show-current`
- Uncommitted changes (do not touch files listed here unless a fix needs it):
```!
git status --short
```

## 1. Choose the test command from the argument

Argument: `$ARGUMENTS`

| Argument | Command |
|---|---|
| empty | `npm test` |
| `server` | `npm test -w server` |
| `client` | `npm test -w client` |
| `server/<path>` | `npm test -w server -- <path without "server/">` |
| `client/<path>` | `npm test -w client -- <path without "client/">` |

Anything else: stop and ask which test to run.

## 2. Run, then loop (at most 3 fix rounds)

1. Run the test command. If everything passes, go to step 3.
2. Summarise each failure in one line: `test name -> reason`.
3. Decide if it is an **environment problem**, not a code bug. Examples: `Cannot find module` for a
   package, Prisma client not generated, `.env` missing, port 3000 or 5173 in use, `test.db` locked.
   Then STOP. Do not change code. Tell the user the setup command from `README.md` / `CLAUDE.md`
   (for example `npm install`, `cd server && npx prisma migrate dev`).
4. Otherwise find the root cause in the source code (`server/src/`, `client/src/`) and fix it with the
   smallest change. Never edit:
   - `server/test/`, `e2e/`, `client/src/test/`, any `*.test.ts(x)` or `*.spec.ts(x)`
   - `server/vitest.config.ts`, `client/vitest.config.ts`, `playwright.config.ts`, `server/.env.test`
   - `.env`, `package.json`, `package-lock.json`, `server/prisma/migrations/`

   A hook blocks edits to test files. If you believe a test is wrong, STOP and explain why, quoting
   the PRD acceptance criterion. Do not "fix" it another way (no `.skip`, no changed expectations,
   no special case for test data such as `if (name === 'Recipe A')`).
5. Run the same test command again. Count one round. After 3 rounds that still fail, stop.

## 3. Final checks (only when the tests pass)
- `npm run lint`
- `npx tsc --noEmit -p server` if you changed a file under `server/`
- `npx tsc --noEmit -p client` if you changed a file under `client/`

If one of them fails because of YOUR change, fix it (this counts as a round). If it already failed
before your change, report it and leave it.

## 4. Rules
- Do not add dependencies, do not run `prisma migrate`, do not touch the database files.
- Do not commit, stage, stash or push. The user reviews `git diff` and commits.
- Do not refactor or restyle code that no failing check needs.
- Do not run E2E tests (`npm run test:e2e`); they start the dev server and use `dev.db`.

## 5. Report (always, even if you stopped early)

1. Result in one line, for example `server: 24/24 passed, lint OK, tsc OK – 2 rounds`.
2. Table:

| Failing test | Root cause | Fix (file:line) | Status |
|---|---|---|---|

3. Files you changed (`git diff --stat`), and confirm with `git status --short` that no test file
   or test config changed compared with the start state above.
4. What you could not fix, and why (environment problem, test looks wrong, 3 rounds used).
