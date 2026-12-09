# PRD – Recipe Book with "What Can I Cook?" (v1)

> Product Requirements Document for **humans and coding agents**. Spec owner: Tân (Product/Spec owner).
> Source: `docs/problem-statement.md` and the PRD interview with the Product owner (Q1–Q10).
> Points not decided yet are listed in section 9. **Scope is locked: do not add Must stories.**

## 1. Goal
Help students who cook for themselves keep their recipes in one place and see **which dishes they can cook with the
ingredients they already have**, using the ingredients that will go bad soonest first.

**Success test for v1:** 5 students from the target group each get a prepared ingredient list. The time is measured
from opening Suggestions to choosing a dish. **Pass: at least 4 of 5 choose within 2 minutes.** Testers also answer a
short survey about cooking and food waste. Reducing weekly waste is a long-term goal and is not measured in v1; a
one-week trial is kept for after login is added.

## 2. Users & roles
| Role | Description | What they can do |
|------|-------------|------------------|
| Cook | A student who cooks at home | Manage recipes, manage their ingredients, see dish suggestions |

**Target users (assumption, not yet tested):**
- **Primary – occasional cooks:** cook a few times a week, so food stays in the fridge longer.
- **Secondary – beginners:** want to cook but know few dishes, so they need starter recipes.

**Evidence so far:** the only first-hand story is from the Product owner, who cooks about 14 meals a week from
experience and is *not* a target user. No target user has been interviewed.

## 3. User stories & acceptance criteria
Priority: **M**ust / **S**hould / **C**ould / **W**on't (v1).

### US-01 (Must) – Manage recipes  ← main entity `Recipe`, built first in Part C
**As a** cook, **I want** to create, view, edit and delete my recipes, **so that** all my recipes are in one place.

A recipe has: name, cook time (minutes), servings, ingredients (each with a name and a free-text amount, for display
only), steps. Seasoning amounts use teaspoons and tablespoons (1 tablespoon = 3 teaspoons).

- **AC1:** **Given** I am on the Recipes page, **when** I submit a recipe with name "Trứng xào cà chua", ingredients
  "trứng" and "cà chua", and steps, **then** it appears in the list and is still there after I reload the page.
- **AC2:** **Given** the name is empty, **when** I submit, **then** I see "Name is required" and nothing is saved.
- **AC3:** **Given** a recipe I created exists, **when** I change its name and save, **then** the list shows the new
  name after reload.
- **AC4:** **Given** a recipe I created exists, **when** I click Delete and confirm, **then** it disappears from the
  list and `GET /api/recipes/:id` returns 404.
- **AC5 (API):** **Given** a POST or PUT body with an empty name, **when** the server validates it, **then** it returns
  HTTP 400 with `{ "error": "Name is required" }`.
- **AC6:** **Given** a recipe ingredient "nước mắm" with amount "2 tablespoons", **when** I view the recipe, **then** I
  see that amount as it was entered.

### US-02 (Must) – Manage my ingredients
**As a** cook, **I want** to list the ingredients I have at home with their expiry date, **so that** the app knows
what I have and what will go bad first.

An ingredient is "have it or not": name and expiry date only.

- **AC1:** **Given** I am on the My Ingredients page, **when** I add "trứng" with expiry date 03/12/2026, **then** it
  appears in the list and stays after reload.
- **AC2:** **Given** the expiry date is empty, **when** I submit, **then** I see "Expiry date is required" and nothing is saved.
- **AC3:** **Given** an ingredient exists, **when** I delete it, **then** it disappears from the list and from the DB.
- **AC4:** **Given** "trứng" expires on 03/12/2026, **when** I change the date to 05/12/2026 and save, **then** the list
  shows 05/12/2026 after reload.

### US-03 (Must) – Suggest dishes from my ingredients
**As a** cook, **I want** the app to suggest one or more recipes I can cook with my ingredients, **so that** I don't
have to search online or buy more food.

**Name matching**
1. Before comparing, ignore upper/lower case and extra spaces, and normalize Unicode. Keep accents.
2. Names match only if they are then equal, or listed as synonyms by the team ("trứng" = "trứng gà"). No partial match.
3. Basics are always available and never count as missing: muối, đường, dầu ăn, nước mắm, tiêu, gạo.
   They use the same matching.

**Suggestion rules**
1. An ingredient is usable up to and including its expiry date. "Today" is the date in Vietnam (Asia/Ho_Chi_Minh).
2. If the same ingredient is listed more than once, use the earliest unexpired date.
3. A recipe ingredient that is not a basic and has no usable match is **missing**.
4. Show a recipe only if it uses **at least one** listed usable ingredient that is not a basic, and is missing **0 or 1**.

- **AC1:** **Given** I have "trứng" and "cà chua", and recipe A needs "trứng" + "cà chua" while recipe B needs only
  "thịt bò", **when** I open Suggestions, **then** I see recipe A and I do not see recipe B (it uses none of my ingredients).
- **AC2:** **Given** none of the recipes meets the rules, **when** I open Suggestions, **then** I see
  "No recipe matches your ingredients yet".
- **AC3:** **Given** I have only "trứng", **when** a recipe needs "trứng" + "cà chua", **then** it is suggested with a
  clear note that "cà chua" is missing.
- **AC4:** **Given** I have only "trứng", **when** a recipe needs "trứng" + "cà chua" + "hành tây", **then** it is not suggested.
- **AC5:** **Given** today is 01/12/2026, I have "trứng" (05/12/2026), and my only "cà chua" expired on 30/11/2026,
  **when** a recipe needs both, **then** it is suggested with a note that "cà chua" is missing because it expired.
- **AC6:** **Given** today is 01/12/2026 and "trứng" expires on 01/12/2026, **when** a recipe needs "trứng", **then** it
  is suggested as complete.
- **AC7:** **Given** I have "  Trứng  ", **when** a recipe needs "trứng gà", **then** they match.
- **AC8:** **Given** I have only "cà" and "bơ", **when** a recipe needs "cà chua" or "bò", **then** they do not match.
- **AC9:** **Given** I have only "trứng", **when** a recipe needs "trứng" + "muối", **then** it is suggested as complete.

### US-04 (Must) – Order suggestions
**As a** cook, **I want** complete dishes that use my soonest-expiring ingredients shown first, **so that** I use food
before it goes bad.

**Order:** (1) complete recipes before recipes missing one; (2) earliest expiry date of the usable ingredients the
recipe uses, then its next date, and so on; if all shared dates are equal, the recipe with more dates comes first;
(3) recipe name.

- **AC1:** **Given** "trứng" expires in 1 day and "thịt bò" in 5 days, and recipe A uses only "trứng" while recipe B uses
  only "thịt bò", **when** I open Suggestions, **then** recipe A is shown above recipe B.
- **AC2:** **Given** a suggested recipe, **when** I look at it, **then** I see the expiry date of each of my ingredients
  it uses (dd/mm/yyyy).
- **AC3:** **Given** today is 01/12/2026 and the recipes below, **when** I open Suggestions, **then** the order is R, S, P, Q.

  | Recipe | Missing | Expiry dates of the ingredients it uses |
  |---|---|---|
  | P | 0 | 05/12/2026 |
  | Q | 1 | 02/12/2026 |
  | R | 0 | 02/12/2026, 03/12/2026 |
  | S | 0 | 02/12/2026 |

- **AC4:** **Given** two complete recipes with the same expiry dates, named "Canh trứng" and "Trứng chiên", **when** I
  open Suggestions, **then** "Canh trứng" is shown first.

### US-05 (Must) – Starter recipes
**As a** beginner, **I want** recipes to be there when I first open the app, **so that** I can get suggestions before I
add any of my own.

Starter recipes are written by the team in its own words and are read-only.

- **AC1:** **Given** a newly set-up database, **when** I open the Recipes page, **then** I see the starter recipes.
- **AC2:** **Given** a starter recipe, **when** I view it, **then** there are no Edit or Delete actions.
- **AC3 (API):** **Given** a starter recipe, **when** I send PUT or DELETE to `/api/recipes/:id`, **then** the server
  rejects it with HTTP 403 and the recipe is unchanged.
- **AC4:** **Given** a starter recipe meets the US-03 rules, **when** I open Suggestions, **then** it is suggested in the
  same way as my own recipes.

### Should
- "I cooked this" button to remove used ingredients → specified as **US-06** below.

### US-06 (Should) – "I cooked this"
**As a** cook, **I want** to mark a suggested dish as cooked, **so that** the ingredients I used leave my list
without deleting them one by one.

Uses the same name matching and "usable" rules as US-03. A whole pantry item is removed (amounts are free text).

- **AC1:** **Given** I have "trứng" (05/12) and "cà chua" (03/12), and a recipe needs "trứng" + "cà chua" + "muối",
  **when** I click "I cooked this", **then** "trứng" and "cà chua" are removed from My Ingredients and basics are not touched.
- **AC2:** **Given** I have "trứng" twice (03/12 and 06/12), **when** I click "I cooked this" on a recipe that needs
  "trứng", **then** only the 03/12 item (the one the suggestion used) is removed.
- **AC3:** **Given** I have an expired "cà chua" and a usable one, **when** I click "I cooked this", **then** only the usable
  one is removed and the expired one stays.
- **AC4:** **Given** a recipe id that does not exist, **when** the request is sent, **then** the API returns 404 and
  nothing is removed.
- **AC5:** **Given** I clicked "I cooked this", **when** the request succeeds, **then** I see "Removed: <names>" and the
  suggestions list is reloaded.
- **AC6:** **Given** a recipe misses a non-basic ingredient (not at home, or only expired), **then** its card has no
  "I cooked this" button, and a request for it returns 400 `Cannot mark as cooked: missing <names>` and removes
  nothing. (Added after the Lab 08 review: one click used to delete the other ingredients of an "Almost there" recipe.)
- Pages usable on a 375 px wide phone screen.

### Could
- Autocomplete for ingredient names.
- More synonyms.
- Recipe search.

## 4. Data model (first version)
| Entity | Key fields | Relations |
|--------|-----------|-----------|
| Recipe | id, name, cookTimeMinutes, servings, steps, isStarter, createdAt | 1–n RecipeIngredient |
| RecipeIngredient | id, recipeId, name, amount (free text) | n–1 Recipe |
| PantryItem | id, name, expiresOn (calendar date), createdAt | – |

Basics and synonyms can be constants in the server code. `isStarter` is set by the server and never accepted from a
client.

## 5. Main screens / flow
1. **Recipes** – list, view, create, edit, delete; starter recipes are read-only (US-01, US-05).
2. **My Ingredients** – list with expiry dates, add, edit, delete (US-02).
3. **Suggestions** – complete dishes first, then soonest expiry, with a missing-ingredient note (US-03, US-04).

## 6. Non-functional requirements (measurable)
- Every API validation error returns HTTP 400 with `{ "error": "<message>" }`; an unknown id returns 404.
- Dates are shown as dd/mm/yyyy.
- Size limits (Lab 07, security): names (recipe, ingredient, pantry item) ≤ 100 characters after trimming, steps ≤
  5000, ingredient amount ≤ 50, at most 50 ingredients per recipe. Longer input → HTTP 400 and nothing is saved.

## 7. Out of scope (Won't, v1)
- Login and user accounts (Session 7 at the earliest).
- AI and paid APIs of any kind.
- Mobile app.
- Tracking or calculating quantities and units (recipe amounts are display text only).
- Shared-fridge features.
- Notifications.

## 8. Constraints, known limitations and risks
**Constraints**
- Course stack: React + Vite + TypeScript (`client/`), Node.js + Express + TypeScript (`server/`),
  Prisma + SQLite locally, zod, npm workspaces.
- Recipe CRUD through REST APIs (`/api/recipes`).
- Public deployment in Session 9: PostgreSQL on Neon/Supabase, app on Vercel/Render.
- About 7 weeks of part-time work by 4 students.

**Known limitation: shared data, no access control.** Until login is added, everyone who uses the app shares one
ingredient list and one recipe list. Accepted for local development and demos. If login is not ready by Session 9,
anyone with the public link can change the data.

**Risks**
- **Upkeep (highest):** suggestions are wrong if users stop updating their ingredients. The Product owner has never
  kept such a list, and the v1 success test excludes typing time, so it does not test this.
- **Expiry dates are guesses** for loose food. A wrong date can hide good food or suggest food that is already bad.
- **No quantities:** a dish can be suggested when there is not enough of an ingredient.
- **Exact matching:** names outside the synonym list do not match.

## 9. Open questions (not decided yet)
1. Is food waste a real pain for our target users? (Q1: no incident could be recalled; to be checked by the survey)
2. Are occasional cooks and beginners the right target users? (no target user interviewed yet)
3. How many starter recipes, who writes them, and where do the dish ideas come from?
4. Who runs the 5-person test, and by when?
5. If login is not ready by Session 9, what protects the data on the public URL?
6. Which Vietnamese names go in the first synonym list?
