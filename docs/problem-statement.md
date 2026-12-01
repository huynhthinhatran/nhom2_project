# Problem Statement – Nhóm 2

> One page maximum. Commit as `docs/problem-statement.md`.
> Status: **DRAFT** – items marked _TODO_ must be confirmed by the team.

## Team
| Name | Student ID | Starting role |
|------|-----------|---------------|
| Phạm Hồng Nhật Tân | DE201155 | Product/Spec owner |
| Trân | _TODO_ | Tech lead |
| Tùng | _TODO_ | QA/Test lead + Reviewer |
| Thiện | _TODO_ | Security & DevOps lead |

## 1. Who is the user?
Students who live in a dorm or a rented room and cook for themselves a few times a week, with a small fridge and
a small budget. _TODO: confirm with the team (e.g. FPT University Da Nang students)._

## 2. What is their pain?
- They buy vegetables, eggs and meat, then forget what is in the fridge. Food goes bad and is thrown away,
  which wastes money.
- When they want to cook, they do not know what dish they can make with what they already have, so they
  search online for a long time or buy more food.
- Their recipes are spread across TikTok, Facebook and screenshots, so it is hard to find one again.

Evidence: _TODO: e.g. "we asked N students in our class/dorm and X of them throw away food every week"._

## 3. Proposed solution
A web app that is a **recipe book** plus a **"what can I cook now?"** helper. Users save their recipes with a list
of ingredients. They also list the ingredients they have at home and when each one goes bad. The app then
suggests one or more dishes they can cook with those ingredients, and shows first the dishes that use the
ingredients that will go bad soonest, so food is used before it is wasted.

## 4. Why now / why us?
_TODO: does the team cook for itself and waste food? (In the PRD interview on 01/12 nobody could recall a specific incident yet.)_ The core is small enough for a 9-week course (recipes
and ingredients are simple data), and the suggestion logic makes it more than a basic CRUD app.
_TODO: can it continue into EXE101?_

## 5. First guess at the main user flow
1. Add recipes (name, ingredients, steps) to the recipe book.
2. Add the ingredients I have at home, each with an expiry date.
3. Open "Suggestions" → see dishes I can cook, the ones using soon-to-expire ingredients first.
4. Open a dish and cook it.
5. Remove or update the ingredients I used.

## 6. Risks and open questions
- **Matching names:** "trứng" vs "trứng gà" vs "egg" – how do we match ingredients between recipes and the fridge?
- **Empty start:** a new user has no recipes, so there is nothing to suggest. Do we add some sample recipes?
- **What is "soon to go bad"?** We need a clear rule (e.g. expires within N days).
- **Partial match:** do we suggest a dish if one ingredient is missing?
- Users may forget to update their ingredient list, so suggestions become wrong.
