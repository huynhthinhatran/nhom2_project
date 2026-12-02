# CLAUDE.md

## Project
Recipe Book with "What Can I Cook?" – a web app where students who cook for themselves save recipes,
list the ingredients they have at home with expiry dates, and get dish suggestions that use the
soonest-expiring ingredients first.
Full spec: `docs/PRD.md` (the source of truth). Problem: `docs/problem-statement.md`.

## Tech stack
- Frontend: React + Vite + TypeScript (`client/`)
- Backend: Node.js + Express + TypeScript (`server/`)
- Database: Prisma ORM, SQLite locally (`server/prisma/schema.prisma`). PostgreSQL only in Session 9.
- Validation: zod
- Monorepo: npm workspaces (`client`, `server`)
- Tests: not set up yet (planned for Session 4)

## Commands
Run from the repo root unless noted.
```bash
npm install                                   # install all workspaces
npm run dev                                   # client on http://localhost:5173 + server on http://localhost:3000
npm run lint                                  # lint client and server
cd server && npx prisma migrate dev --name <change>   # after editing schema.prisma
```
There is no test command yet. Do not invent one.

## Project structure
```
client/src/pages/        # one file per page: Recipes, MyIngredients, Suggestions
client/src/components/   # reusable UI pieces
server/src/routes/       # Express routers, one per resource (recipes, pantry-items, suggestions)
server/src/services/     # business logic (matching and ordering for suggestions lives here)
server/prisma/           # schema.prisma, migrations, seed for starter recipes
docs/                    # problem-statement.md, PRD.md
Templates/               # course templates – do not edit
```

## Domain (from PRD)
- Entities: `Recipe` (name, cookTimeMinutes, servings, steps, isStarter), `RecipeIngredient`
  (recipeId, name, amount as free text), `PantryItem` (name, expiresOn as a calendar date).
- Main entity for US-01: `Recipe`, REST at `/api/recipes`.
- `isStarter` is set by the server only, never accepted from a client. Starter recipes are read-only:
  PUT/DELETE on them returns 403.
- Basics (muối, đường, dầu ăn, nước mắm, tiêu, gạo) and the synonym list are constants in server code.
- "Today" means the date in Asia/Ho_Chi_Minh. Store dates as `YYYY-MM-DD`; show them as dd/mm/yyyy.
- Suggestion matching and ordering rules: follow PRD US-03 and US-04 exactly. Do not change them.

## Conventions
- TypeScript strict mode; no `any`.
- Validate every request body with zod in the route, before calling a service.
- Errors: HTTP 400 with `{ "error": "<message>" }` for validation; 404 for unknown id; 403 for starter recipes.
- Files: kebab-case. React components: PascalCase.
- The client calls `/api/...` through the Vite proxy. Never hard-code `http://localhost:3000`.

## Workflow rules for the agent
- Before writing code, show a plan and the list of files you will create or change. Wait for approval.
- Only implement what is asked. List other suggestions separately.
- Do not add npm dependencies without asking first and saying why.
- Never commit to `main`, never `git push --force`. Work on a feature branch.
- Never read, print, create or edit `.env`. Put example values in `.env.example`.
- If the PRD is unclear or conflicts with a request, stop and ask.
- Implement one plan step at a time. Stop after each step and say how to verify it.
- Commit new files with `git add -A`, not `git commit -am` (it skips new files). Check `git status` after committing.
- Do not refactor or restyle files that the current story does not need. List such ideas as follow-ups.
- Keep the approved plan and progress for each story in `docs/notes/us-XX.md`.
