# Lab 04 Part C – grow the test suite + 1 E2E: plan and progress

Branch: `test/us-01-02-05-api` (from PR #13 `feat/us-03-suggestions` @ fd130a3).
Owner: Tân (Product/Spec owner). Source: `docs/PRD.md` (US-01, US-02, US-05), Lab 04 Part C.
Already in PR #13 (Trân) and not repeated here: US-03 API + page tests, the E2E main flow
(`e2e/recipe-crud.spec.ts`) and the weak-test fix of the starter-recipes test.
This branch adds the missing cases for the stories that were merged before Lab 04.

## Step 1 – extra test cases proposed by the agent, filtered against the PRD
Prompt: "List extra test cases for US-01, US-02 and US-05 that are not covered yet: edge cases, validation
errors, not-found, permissions. For each case give: name, input, expected result, and which acceptance
criterion it protects. Do not write code yet."

Rule for keeping a case: it protects a PRD acceptance criterion or a PRD rule (section 4 or 6).
Dropped: duplicates, tests of a library, tests that only lock in today's output.

| # | Proposed case | Protects | Decision |
|---|---|---|---|
| 1 | POST recipe with name `"   "` → 400 `{ error: "Name is required" }`, nothing saved | US-01 AC5 | Keep |
| 2 | PUT own recipe with empty name → 400, recipe unchanged in DB | US-01 AC5 | Keep |
| 3 | PUT own recipe with a new name → GET shows the new name | US-01 AC3 | Keep |
| 4 | DELETE own recipe → 204, GET → 404, its ingredients are gone from the DB | US-01 AC4 | Keep |
| 5 | Ingredient amount "2 tablespoons" comes back exactly as entered | US-01 AC6 | Keep |
| 6 | POST without ingredients → 400 | not in the PRD (scaffold rule) | Drop: protects no AC |
| 7 | cookTimeMinutes 0 / -1 / 1.5 → 400 | not in the PRD | Drop: mostly tests zod |
| 8 | GET `/api/recipes/999999` → 404 | PRD §6 | Drop: already checked inside case 4 |
| 9 | Broken JSON body → 400 | PRD §6 | Drop for now: follow-up |
| 10 | POST "trứng" 2026-12-03 → 201 and it is in the list | US-02 AC1 | Keep |
| 11 | Empty expiry date or 2026-02-30 → 400, nothing saved | US-02 AC2 | Keep (one test) |
| 12 | DELETE ingredient → 204, row gone from DB, second DELETE → 404 | US-02 AC3 | Keep |
| 13 | PUT 03/12 → 05/12 → GET shows 2026-12-05; unknown id → 404 | US-02 AC4, PRD §6 | Keep (two tests) |
| 14 | Same name twice and past dates are accepted | US-03 rule 2, AC5 | Drop: PR #13 tests already create both |
| 15 | PUT and DELETE on a starter recipe → 403, recipe unchanged in DB | US-05 AC3 | Keep |
| 16 | POST with `"isStarter": true` → saved as `false` | PRD §4 | Keep |
| 17 | Recipe form: empty name → "Name is required", nothing sent | US-01 AC2 | Keep (client) |
| 18 | Ingredient form: empty date → "Expiry date is required", nothing sent | US-02 AC2 | Keep (client) |
| 19 | Starter recipe: no Edit/Delete in the detail view and in the list | US-05 AC2 | Keep (client) |
| 20 | Snapshot of the whole App | – | Drop: locks in today's markup |
| 21 | zod rejects a number as name | – | Drop: tests the library |

## Step 2 – E2E and weak test
Done by Trân in PR #13. Spec-owner review of both (comment on PR #13):
- E2E: the last check (`getByText(name)` count 0 right after `page.reload()`) also passes while the list is
  still loading, so it can never fail. Waiting for a starter recipe first makes it a real check.
- Weak-test fix: OK for US-05 AC1. It still expects *every* recipe in the list to be a starter, so it relies on
  other tests cleaning up; this branch adds `beforeEach`/`afterAll` cleanup in that file.

## Mutation check ("break the code on purpose")
Each line: a temporary change in the app code → the test that went red. All changes were undone after the run.

| Temporary bug | Test that went red |
|---|---|
| PUT skips the starter check | US-05 AC3 PUT |
| DELETE skips the starter check | US-05 AC3 DELETE |
| Recipe name not trimmed | US-01 AC5 POST blank name |
| Update ignores the new name | US-01 AC3 |
| DELETE answers 204 but keeps the recipe | US-01 AC4 (API) |
| Client may send `isStarter` | PRD §4 isStarter test |
| "2 tablespoons" turned into "6 teaspoons" | US-01 AC6 |
| Expiry date not required | US-02 AC2 (API) |
| Ingredient DELETE does nothing | US-02 AC3 |
| Ingredient PUT ignores the date | US-02 AC4 |
| Date saved as a timestamp | US-02 AC1 |
| Recipe form accepts a blank name | client US-01 AC2 |
| Ingredient form accepts an empty date | client US-02 AC2 |
| Edit/Delete shown on starter recipes (detail / list) | client US-05 AC2 (each) |

## Results
| Check | Result |
|---|---|
| `npm test -w server` | 29 passed (PR #13: 16 → +13 here) |
| `npm test -w client` | 10 passed (PR #13: 6 → +4 here) |
| `npm run test:e2e` | 2 passed (smoke + main flow from PR #13) |
| `npm run lint` | clean |
| Server tests in 3 random file/test orders | 29 passed each time |

Note: Prisma engine downloads are blocked in the agent's sandbox, so the runs above used a local-only copy
with a driver adapter (not committed). CI on the PR is the real check.

## Progress
- [x] API tests US-01 + US-05 (cases 1–5, 15, 16)
- [x] API tests US-02 (cases 10–13)
- [x] Client tests (cases 17–19)
- [ ] PR, CI green, review by someone else, merge

## Follow-ups (not in scope)
- E2E for the Suggestions flow (add ingredients → see a suggestion), the real value of the app.
- Broken JSON body → 400 (PRD §6), case 9.
- Give the E2E server its own DB locally instead of `dev.db`.
