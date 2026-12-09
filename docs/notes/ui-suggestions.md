# UI – combined Option A shell + Option B suggestion cards: plan and progress

Branch: `feat/ui-suggestions`. Source: Lab 06 Part B & C. Team vote: keep Option A's compact
single-column top-tab shell (already in `client/src/app.tsx`) and use Option B's card grid with an amber
"Expires dd/mm/yyyy" badge on Suggestions. Palette: sage green / warm cream / amber from
`lab6_draft/source-option-b/globals.css`.

The v0 mock in `client/src/components/generated/` uses Tailwind, lucide-react, an `@/lib` alias and mock
data. Our client has none of these, so `tsc -p client` fails on the mock. We rebuild it in plain CSS with
design tokens, connect it to the real APIs and delete the mock.

Constraints: no change under `server/`, no test file changed, no new npm dependency. All headings,
labels, button texts and test selectors stay the same.

## Decisions
- Suggestions groups: **"Ready to cook"** (complete) then **"Almost there"** (missing one), each its own
  `<ul className="suggestion-list">`. Each complete card keeps the text "You have everything". A group
  heading with the same text would break `getByText(/You have everything/)`, which must find exactly one
  element. The team chose this option.
- Grouping uses `filter(s => s.complete)` / `filter(s => !s.complete)`. US-04 already puts complete
  suggestions first, so document order = API order. The order test (`.suggestion-list > li > strong`)
  reads across both lists in document order.
- Card: `<li class="suggestion-card">` with `<strong>{s.name}</strong>` as a direct child. Badges and the
  status line are siblings of `<strong>`. Uses list stays `<ul><li>{name}: expires dd/mm/yyyy</li></ul>`.
- Amber badge "Expires {soonest uses[].expiresOn as dd/mm/yyyy}" only when `uses` is not empty. "Starter"
  badge only when `s.isStarter`. Mock fields minutes, servings and category are dropped (not in the API).
- Status line: complete → check icon + "You have everything". Missing → dot + `Missing: x` or
  `Missing: x (expired)`.
- Empty state keeps "No recipe matches your ingredients yet" and adds a short hint. Loading and error
  states stay as they are.
- `tokens.css` is the only place with colour values (oklch, from globals.css). Lightness is adjusted where
  needed so every text/background pair reaches ≥ 4.5:1.

## Steps (one commit each)
- [x] 1. This plan.
- [x] 2. `client/src/styles/tokens.css` (light mode only): primary, accent, neutrals, semantic
  success/warning/error, focus; 1 font family, 2 heading sizes, 1 body size; spacing 4/8/16/24/32px;
  radius. Import in `client/src/main.tsx` before `index.css`.
- [x] 3. Rewrite `client/src/index.css` using only tokens: body, single-column `main`, top tab bar,
  buttons with `:focus-visible`, inputs/labels, fieldset, `.error`, recipe/pantry rows, `.starter-badge`,
  suggestion card classes (grid: 1 column on mobile, 2 at ≥ 640px).
- [x] 4. Rewrite `client/src/pages/suggestions.tsx` with the card UI. Add `client/src/components/icons.tsx`
  (small inline SVGs, `aria-hidden`). Keep `fetchSuggestions`, the `useEffect` with the `active` flag, and
  `missingNote()`.
- [x] 5. Delete `client/src/components/generated/` (mock data and v0 screen). Grep for leftover references.
- [x] 6. Add a "UI rules" section to `CLAUDE.md`.
- [x] 7. Verify: `npm test -w client`, `npm run lint`, `npx tsc --noEmit -p client`, `npm run test:e2e`,
  Playwright MCP at 1280px and 375px (no horizontal scroll, visible focus), screenshots in
  `docs/ui/combined*.png`.

## Files
- New: `client/src/styles/tokens.css`, `client/src/components/icons.tsx`, this note.
- Changed: `client/src/main.tsx`, `client/src/index.css`, `client/src/pages/suggestions.tsx`, `CLAUDE.md`.
  `app.tsx` and the Recipes/My Ingredients components get class names only, if needed.
- Deleted: `client/src/components/generated/suggestions-screen.tsx`, `client/src/components/generated/recipe-data.ts`.
- Not touched: `server/**`, every `*.test.ts(x)` / `*.spec.ts`, `package.json` files.

## Verification
- Client Vitest 8/8 and E2E 2/2 stay green.
- Lint and tsc clean. `grep -rE "#[0-9a-fA-F]{3,6}|rgb\(|oklch\(" client/src --exclude=tokens.css` finds nothing.
- Playwright MCP: Suggestions with real data shows both groups, the amber badge, and the Starter badge only
  on starter recipes; layout fits at 375px.

## Follow-ups (not in scope)
- Full a11y/responsive audit and Lighthouse ≥ 90 (lab draft step 6).
- Pantry count chip ("N ingredients in your pantry") on Suggestions; needs an extra API call.

## Contrast check (step 2)
WCAG 2.x ratios computed from the oklch values in `tokens.css` (oklch → sRGB → relative luminance).
Text pairs need ≥ 4.5:1. Focus ring and input outlines are non-text UI and need ≥ 3:1.
`--color-border` is decorative only (card outlines, dividers) and is not used to convey meaning.

| Foreground | Background | Ratio | Min |
|---|---|---|---|
| text | bg / surface / surface-muted | 16.71 / 17.19 / 15.54 | 4.5 |
| text-muted | bg / surface / surface-muted | 6.84 / 7.04 / 6.36 | 4.5 |
| primary-contrast | primary | 10.20 | 4.5 |
| primary | bg / surface | 10.20 / 10.50 | 4.5 |
| accent-text | accent (amber badge) | 9.87 | 4.5 |
| success | success-bg / surface | 8.41 / 9.65 | 4.5 |
| warning | warning-bg / surface | 7.74 / 8.70 | 4.5 |
| error | error-bg / surface / bg | 5.89 / 6.51 / 6.33 | 4.5 |
| focus | bg / surface | 4.55 / 4.68 | 3 |
| border-strong | surface / bg | 3.91 / 3.80 | 3 |

## Progress
- Step 1 done.
- Step 2 done: `tokens.css` created and imported in `main.tsx` before `index.css`. Nothing uses the
  tokens yet (that is step 3), so the UI looks the same. Client tests 8/8, lint clean.
- Step 3 done: `index.css` rewritten with tokens only, no markup changes. Grep finds no colour literals
  outside `tokens.css` and no undefined `var(--...)`. Client tests 8/8, lint clean, E2E 2/2. Suggestion
  card classes are in place but unused until step 4. Layout-only numbers (1px/2px borders, 720px max
  width, 640px breakpoint) are not tokens. Plain keywords `transparent`/`currentColor` are used.
- Step 4 done: `suggestions.tsx` shows the card UI with the "Ready to cook" / "Almost there" groups
  (a group is hidden when empty), the amber "Expires" badge (soonest `uses[].expiresOn`), the Starter
  badge only when `isStarter`, and a status line. Expired missing ingredients use the warning tone.
  Added `components/icons.tsx` (Clock, Check, Pot; `aria-hidden`). Client tests 8/8, lint clean, no
  test file changed. `tsc -p client` errors remain only in `components/generated/` (removed in step 5).
- Step 5 done: deleted `client/src/components/generated/` (`recipe-data.ts`, `suggestions-screen.tsx`).
  Grep finds no references to `generated/`, `recipe-data`, `SuggestionsScreen`, `lucide` or `@/lib` in
  `client/` or `e2e/`. `npx tsc --noEmit -p client` clean, client tests 8/8, lint clean.
- Step 6 done: `CLAUDE.md` has a "UI rules" section (after Conventions) with the three rules word for
  word. CLAUDE.md is 90 lines (limit 150).
- Step 7 done: see "Verification results" below. The browser check found 3 problems in the step-3 CSS,
  fixed in `index.css` only:
  1. Tab focus ring was clipped by the tab bar's `overflow-x: auto` → ring drawn inside (`outline-offset: -2px`).
  2. At 375px the three tabs wrapped onto two lines → `flex-wrap: nowrap` plus tighter tab padding ≤ 420px.
  3. At 375px pantry names broke one letter per line (`min-width: 0` + `overflow-wrap: anywhere`) →
     `.recipe-name, .pantry-name { flex: 1 1 120px }` so the buttons wrap below instead.

## Verification results (step 7, 09/12/2026, Windows, local dev.db)
| Check | Result |
|---|---|
| `npm test` | client 8/8, server 28/28 |
| `npm run lint` | clean |
| `npx tsc --noEmit -p client` | clean |
| `npm run test:e2e` | 2/2 (smoke, recipe CRUD) |
| `git diff --stat main -- server/` | empty |
| Test files (`*.test.ts(x)`, `*.spec.ts`) vs main | unchanged |
| `package*.json` vs main | unchanged (no new dependency) |
| Colour literals outside `tokens.css` | none |
| Browser console (all tabs, both sizes) | 0 errors, 0 warnings |

Playwright MCP, real API data: 5 ingredients added through the My Ingredients form (trứng 11/12,
hành lá 12/12, thịt bò 10/12, hành tây 20/12, cà chua 05/12 = expired).

| Check | 1280px | 375px |
|---|---|---|
| Recipes tab | 3 starter recipes, Starter badges, "New recipe" | fits; tabs on one line |
| My Ingredients tab | labelled form, rows sorted by expiry | fits after fix 3 |
| Suggestions tab | "Ready to cook": Trứng chiên hành lá. "Almost there": Bò xào hành tây (Missing: tỏi), Canh cà chua trứng (Missing: cà chua (expired), amber tone). Amber "Expires" badge = soonest used date. Starter badge on all 3 (all are starter recipes). Two-column grid. | one column |
| Horizontal overflow | none (full-page screenshot 1280 wide) | none (full-page screenshots 375 or 360 wide = 375 minus vertical scrollbar) |
| Visible Tab focus | nav tabs (after fix 1) and buttons show a green ring | same CSS |

Screenshots: `docs/ui/combined-desktop.png`, `docs/ui/combined-mobile-375.png` (Suggestions tab).

The 5 ingredients stay in the local `dev.db` on purpose: the team keeps them as demo data for the MVP
checkpoint (decision 09/12/2026).

## Accessibility audit (Lab 06 Part C, 09/12/2026)
Scope: `client/src`. Line numbers are from before the fixes.

Passes: colour contrast (all token pairs ≥ 4.5:1 text, ≥ 3:1 UI, table above); visible focus ring on
every button/input/textarea (`:focus-visible`, tab bar fixed in step 7); heading order h1 "Recipe Book" →
h2 page/form title → h3 groups/sections, no skipped levels; visible `<label>` on Name, Cook time,
Servings, Steps, Expiry date; errors use `role="alert"`; SVG icons are `aria-hidden`; `<html lang>` set.

| # | Where | Issue | Severity | Status |
|---|---|---|---|---|
| 1 | `client/src/components/recipe-form.tsx:108-119` | Ingredient name/amount inputs had no visible label (only `aria-label` + placeholder, which disappears when typing). Breaks the CLAUDE.md UI rule. | Medium | Fixed: wrapped in visible `<label>`s with the same accessible names "Ingredient name" / "Ingredient amount" (E2E unchanged and green). |
| 2 | `client/src/components/recipe-form.tsx:120` | Every row's button is named just "Remove"; a screen reader can't tell rows apart. | Low | Fixed: `aria-label="Remove ingredient N"` (still contains the visible word "Remove", WCAG 2.5.3). |
| 3 | `client/src/app.tsx:14` | Main `<nav>` had no accessible name. | Low | Fixed: `aria-label="Main"`. |
| 4 | `client/src/components/recipe-list.tsx:19-23`, `pantry-item-list.tsx:33-34` | "View" / "Edit" / "Delete" repeat on every row without the item name. | Low | Follow-up: adding the name changes button names the E2E test targets; needs team OK. |
| 5 | `recipes.tsx:104`, `my-ingredients.tsx:74`, `suggestions.tsx:112` | "Loading…" is not announced (no `role="status"`). | Low | Follow-up. |
| 6 | `suggestions.tsx:35` | Dish name on a card is `<strong>`, not a heading, so heading navigation skips dishes. | Low | Follow-up: tests select `.suggestion-list > li > strong`; changing it needs a test change. |
| 7 | `suggestions.tsx:78` | Group count is a bare number ("2") with no context for screen readers. | Low | Follow-up: add visually hidden "recipes". |
| 8 | `pantry-item-list.tsx:23` | While editing, the inline form repeats the labels "Name" / "Expiry date" of the add form above. | Low | Follow-up. |
| 9 | `recipe-form.tsx:129`, `pantry-item-form.tsx:57` | Validation error is not linked to its field (`aria-invalid` / `aria-describedby`). | Low | Follow-up. |
| 10 | `client/index.html:2` | `lang="en"` while recipe and ingredient names are Vietnamese. | Info | Follow-up: mark Vietnamese text with `lang="vi"` if needed. |

Checks after the fixes: client 8/8, server 28/28, lint clean, `tsc -p client` clean, E2E 2/2; no change
under `server/`, in test files or `package*.json`. Playwright MCP at 375px: recipe form fits (no
horizontal scroll), labels visible, accessible names confirmed in the accessibility snapshot.

## Code review (`code-reviewer` against `main`, 09/12/2026)
Verdict: ready for PR, no HIGH findings; all constraints hold. Findings and what we did:

| Finding | Severity | Action |
|---|---|---|
| No test for the card UI (groups, amber badge, Starter badge, hidden empty group) | MED | Fixed: new `client/src/pages/suggestions-cards.test.tsx` (4 tests, team-approved; no existing test changed). |
| Group chosen from `complete`, status line from `missing === null` | MED | Fixed: both use `missing === null` (`suggestions.tsx`), so a card cannot disagree with its group. |
| Footer text left out "complete first" | LOW | Fixed: "Within each group, recipes whose ingredients expire soonest come first." |
| Amber badge repeats a date that the uses list already reads out | LOW | Fixed: badge is `aria-hidden` (visual summary only). |
| "Remove ingredient N" follows row position | LOW | Accepted (meets WCAG 2.5.3); follow-up: name the button after the ingredient. |
| Mock added then deleted in history; `tsc` failed on the mock commit | LOW | Team decision: **Squash and merge** the PR on GitHub. |

Checks after the review fixes: client 12/12 (8 existing + 4 new), server 28/28, lint clean,
`tsc -p client` clean, E2E 2/2. No change under `server/`, in existing test files or `package*.json`.

## PR #20 review: numbered ingredient labels (09/12/2026)
Request: screen readers could not tell ingredient rows apart (every row was "Ingredient name" /
"Ingredient amount"). Change in `client/src/components/recipe-form.tsx`: visible labels are now
"Ingredient name N" / "Ingredient amount N" (N = row number, matching "Remove ingredient N").
The E2E test uses `getByLabel('Ingredient name')` without `exact`, which matches a substring, so it
still finds the single row it fills. No test file changed. Note for future tests: with two or more rows
that locator matches several inputs; use `getByLabel('Ingredient name 2')` etc.

Checks: client 12/12, lint clean, `tsc -p client` clean, E2E 2/2. Playwright MCP accessibility snapshot
with two rows: "Ingredient name 1", "Ingredient amount 1", "Remove ingredient 1", "Ingredient name 2",
"Ingredient amount 2", "Remove ingredient 2".
