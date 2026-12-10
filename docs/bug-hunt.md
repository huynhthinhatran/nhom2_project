# Bug hunt notes – Lab 08 Part B (Tân)

The instructor's bug-hunt app (`Instructor/demos/bug-hunt/`, 5 seeded bugs) was not available to us, so these notes
use the same method (reproduce → isolate → hypothesise → fix → regression test) on **real bugs from our own repo**
found on 09/12/2026. Bugs found: 3 real bugs (not out of 5 seeded ones).

| # | Bug | Found by |
|---|-----|----------|
| 1 | Client test fails after merging `main` into PR #14 | CI/local test run (predicted by Tùng's review) |
| 2 | Cross-site form can empty My Ingredients (`/cooked`, PR #21) | AI review |
| 3 | "I cooked this" on an incomplete recipe deletes ingredients (PR #21) | Trân + AI review |

Time per bug was not measured with a stopwatch, so it is not reported.

## 1. `recipe-form.test.tsx` red after merging `main` (PR #14)
1. **Reproduce:** `git merge origin/main` → `npm test -w client` → `Unable to find a label with the text of: Ingredient name`.
2. **Isolate:** only `client/src/components/recipe-form.test.tsx`; `git log main -- client/src/components/recipe-form.tsx`
   shows `dc143eb` (PR #20) changed the label.
3. **Hypothesis:** #20 numbered the labels ("Ingredient name 1") after a review comment, so an exact-match selector
   for "Ingredient name" finds nothing. (Tùng predicted this in his review of #14.)
4. **Fix:** selector `getByLabelText('Ingredient name 1')` – the test, not the app, was out of date.
5. **Regression:** client 16/16, E2E 2/2.

## 2. CSRF on `POST /api/recipes/:id/cooked` (PR #21)
1. **Reproduce:** a test that sends `Origin: https://evil.example` and `Content-Type: application/x-www-form-urlencoded`
   → **200** `{"removed":[…]}`, pantry item gone.
2. **Isolate:** `server/src/routes/recipes.ts` – the route reads no body, so the zod check that blocks this on other
   routes never runs; the Host check (Lab 07) passes because the Host is `localhost:3000`.
3. **Hypothesis:** a form post needs no CORS preflight, so the browser sends it from any site.
4. **Fix:** require `Content-Type: application/json` (415 otherwise); the client sends `{}`.
5. **Regression:** new tests (form post → 415, no body → 415, client sends JSON). Removing the check makes both server
   tests red. Server 65/65.

## 3. Incomplete recipe can be "cooked" (PR #21)
1. **Reproduce:** pantry has thịt bò + hành, recipe Phở bò needs thịt bò + hành + bánh phở → POST `/cooked` → 200 and
   both items deleted, although the dish could not be cooked.
2. **Isolate:** client shows the button on "Almost there" cards; `markCooked` never checks for missing ingredients.
3. **Hypothesis:** the rule "only a complete recipe" lives nowhere – not in the PRD, not in the server.
4. **Fix:** AC6 in the PRD; `pickItemsToRemove` also returns `missing`; the route returns 400; the button is hidden.
5. **Regression:** 2 server AC6 tests + 1 client test; mutation check: removing the server check makes 3 tests red.

## When the agent's first guess was wrong
Lab 07, `npm audit` (4 high in the Prisma CLI): the agent's first guess was that `overrides` pinning `effect@3.22.6`
and `deepmerge-ts@8.0.2` would fix it without upgrading Prisma. After the change `npm ls` showed broken packages and
Prisma no longer ran. We reverted and kept the finding as "Later" (needs Prisma 7). Lesson: check a dependency fix by
running the tool that uses the dependency, not only `npm audit`.
