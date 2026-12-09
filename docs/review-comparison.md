# Review Comparison Report – Nhóm 2 (Session 8)

> Mini research question: **How does AI code review compare with human code review on our real code?**
>
> Fill every `__` with real numbers from the PR. Do not estimate.

## 1. Setup
- PR reviewed: <link> (from team <X>, US-__, __ lines, __ files)
- Human reviewers: Tân, Trân, Tùng, Thiện; time spent: __ person-minutes (table below)
- AI reviewer: <Claude Code + Lab 08 prompt in plan mode / @agent-code-reviewer / /review>; model: __; time spent: __ min
- Judged by: author team (<X>)
- Our own PR given to team <X>: https://github.com/huynhthinhatran/nhom2_project/pull/21 (US-06 "I cooked this")

| Reviewer | Files | Start | End | Minutes |
|---|---|---|---|---|
| Tân | | | | |
| Trân | | | | |
| Tùng | | | | |
| Thiện | | | | |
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
- One PR only, so the numbers are small.
- The author team knew which comments came from the AI, so the judging may be biased.
- One model and one prompt; another tool or prompt may give different results.

## 7. Exit tickets (1 personal rule each)
- Tân:
- Trân:
- Tùng:
- Thiện:
