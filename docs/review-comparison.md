# Review Comparison Report – Nhóm 2 (Session 8)

> Mini research question: **How does AI code review compare with human code review on our real code?**
>
> Fill every `__` with real numbers from the PR. Do not estimate.

## 1. Setup
The class had no team pairing, so we ran the study **inside our team**: the three members who did not
write the PR reviewed it, and the author judged every comment (see Limitations).

- PR reviewed: https://github.com/huynhthinhatran/nhom2_project/pull/21 (US-06 "I cooked this", 458 lines, 9 files)
- Author / judge: Tân (written with Claude Code)
- Human reviewers: Trân, Tùng, Thiện; time spent: __ person-minutes (table below)
- AI reviewer: Claude Code, Lab 08 prompt, read-only (no edits); model: __; time spent: __ min.
  Run only after all human comments were posted, without showing it the human comments.

| Reviewer | Files | Start | End | Minutes |
|---|---|---|---|---|
| Trân | `server/` | | | |
| Tùng | `server/test/`, `client/src/**/*.test.tsx`, check AC1–AC5 | | | |
| Thiện | `client/src/` (not tests), `docs/` | | | |
| **Total** | | | | **__** |

## 2. Results
Severity: H = wrong behaviour, breaks an AC, or security hole; M = fix before merge but main flow works; L = naming/style.

| # | Source | Category | File:line | Valid? | Severity | Found by the other side? | Note |
|---|---|---|---|---|---|---|---|
| H1 | Human | | | | | | |
| A1 | AI | | | | | | |

## 3. Summary numbers
| Metric | How | Human | AI |
|---|---|---|---|
| Comments | count | | |
| Valid | "Valid? = Y" | | |
| Precision | valid ÷ comments | | |
| High-severity valid | count | | |
| Valid, found only by this side | valid and "other side = N" | | |
| Time | person-minutes | | |
| Valid findings per 10 min | valid ÷ time × 10 | | |

### By category
| Category | Human valid | AI valid | AI false positives |
|---|---|---|---|
| correctness | | | |
| security | | | |
| performance | | | |
| readability | | | |
| tests | | | |
| api-design | | | |
| ux | | | |
| docs | | | |

## 4. Examples
- Only humans found (quote it):
- Only AI found (quote it):
- AI false positive (and why it is wrong):
- A human comment judged wrong (if any):

## 5. Our heuristics for trusting AI review (3–5, each citing a number or example above)
1.
2.
3.

## 6. Limitations
- No cross-team pairing: reviewers are teammates who already know the codebase and the PRD, so they may
  find more than an outside team would.
- The author wrote the PR with an AI agent, and an AI also reviewed it; the same model family may share blind spots.
- One PR only, so the numbers are small.
- One judge (the author), who knew which comments came from the AI, so the judging may be biased.
- One model and one prompt; another tool or prompt may give different results.

## 7. Exit tickets (1 personal rule each)
- Tân:
- Trân:
- Tùng:
- Thiện:
