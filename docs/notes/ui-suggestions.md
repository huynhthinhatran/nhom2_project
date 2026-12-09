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

Open item: the 5 test ingredients are still in the local `dev.db` (pantry was empty before). Deleting
them through the API was blocked by the agent's permission check; delete them in My Ingredients or allow
the cleanup.
