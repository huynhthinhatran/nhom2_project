# PRD – Recipe Book with "What Can I Cook?" (v1)

> Product Requirements Document for **humans and coding agents**. Spec owner: Tân (Product/Spec owner).
> Source: `docs/problem-statement.md` and the decisions the team has made so far.
> Only agreed items are written here. Points not decided yet are listed in section 9.

## 1. Goal
Help students who cook for themselves keep their recipes in one place and see **which dishes they can cook with the
ingredients they already have**, using the ingredients that will go bad soonest first.

## 2. Users & roles
| Role | Description | What they can do |
|------|-------------|------------------|
| Cook | A student who cooks at home | Manage recipes, manage their ingredients, see dish suggestions |

## 3. User stories & acceptance criteria
Priority: **M**ust / **S**hould / **C**ould / **W**on't (this course).

### US-01 (Must) – Manage recipes  ← main entity `Recipe`, built first in Part C
**As a** cook, **I want** to create, view, edit and delete my recipes, **so that** all my recipes are in one place.

A recipe has: name, cook time (minutes), servings, ingredients (a list of names), steps.

- **AC1:** **Given** I am on the Recipes page, **when** I submit a recipe with name "Trứng xào cà chua", ingredients
  "trứng" and "cà chua", and steps, **then** it appears in the list and is still there after I reload the page.
- **AC2:** **Given** the name is empty, **when** I submit, **then** I see "Name is required" and nothing is saved.
- **AC3:** **Given** a recipe exists, **when** I change its name and save, **then** the list shows the new name after reload.
- **AC4:** **Given** a recipe exists, **when** I click Delete and confirm, **then** it disappears from the list and
  `GET /api/recipes/:id` returns 404.
- **AC5 (API):** **Given** a POST or PUT body with an empty name, **when** the server validates it, **then** it returns
  HTTP 400 with `{ "error": "Name is required" }`.

### US-02 (Must) – Manage my ingredients
**As a** cook, **I want** to list the ingredients I have at home with their expiry date, **so that** the app knows
what I have and what will go bad first.

- **AC1:** **Given** I am on the My Ingredients page, **when** I add "trứng" with expiry date 03/12/2026, **then** it
  appears in the list and stays after reload.
- **AC2:** **Given** the expiry date is empty, **when** I submit, **then** I see "Expiry date is required" and nothing is saved.
- **AC3:** **Given** an ingredient exists, **when** I delete it, **then** it disappears from the list and from the DB.

### US-03 (Must) – See dishes I can cook
**As a** cook, **I want** the app to suggest one or more recipes I can cook with my ingredients, **so that** I don't
have to search online or buy more food.

- **AC1:** **Given** I have "trứng" and "cà chua", and recipe A needs "trứng" + "cà chua" while recipe B needs
  "thịt bò", **when** I open Suggestions, **then** I see recipe A and I do not see recipe B.
- **AC2:** **Given** none of my recipes can be cooked with my ingredients, **when** I open Suggestions, **then** I see
  "No recipe matches your ingredients yet".

### US-04 (Must) – Use ingredients before they go bad
**As a** cook, **I want** suggestions that use my soonest-expiring ingredients shown first, **so that** I use food
before it goes bad.

- **AC1:** **Given** "trứng" expires in 1 day and "thịt bò" in 5 days, and recipe A uses "trứng" while recipe B uses
  "thịt bò", **when** I open Suggestions, **then** recipe A is shown above recipe B.
- **AC2:** **Given** a suggested recipe, **when** I look at it, **then** I see the expiry date of each of my ingredients
  it uses (dd/mm/yyyy).

## 4. Data model (first version)
| Entity | Key fields | Relations |
|--------|-----------|-----------|
| Recipe | id, name, cookTimeMinutes, servings, steps, createdAt | 1–n RecipeIngredient |
| RecipeIngredient | id, recipeId, name | n–1 Recipe |
| PantryItem | id, name, expiresOn (date), createdAt | – |

## 5. Main screens / flow
1. **Recipes** – list, create, edit, delete (US-01).
2. **My Ingredients** – list with expiry dates, add, delete (US-02).
3. **Suggestions** – recipes I can cook, soonest-expiring ingredients first (US-03, US-04).

## 6. Non-functional requirements (measurable)
- Every API validation error returns HTTP 400 with `{ "error": "<message>" }`; an unknown id returns 404.
- Dates are shown as dd/mm/yyyy.

## 7. Out of scope (Won't, this course)
- Login and user accounts (not before Session 7).
- Paid APIs of any kind.
- Mobile app.

## 8. Constraints
- Course stack: React + Vite + TypeScript (`client/`), Node.js + Express + TypeScript (`server/`),
  Prisma + SQLite locally (PostgreSQL in Session 9), zod, npm workspaces.
- About 7 weeks of part-time work by 4 students.

## 9. Open questions (not decided yet)
1. Is food waste a real pain for our users? (interview Q1: nobody on the team could recall an incident yet)
2. How many days before expiry counts as "going bad soon"?
3. How do we match ingredient names between recipes and My Ingredients (upper/lower case, "trứng" vs "trứng gà")?
4. Do expired ingredients count in suggestions?
5. Do we suggest a recipe when one ingredient is missing?
6. Which features are Should / Could (search, sample recipes, "I cooked this" button…)?
