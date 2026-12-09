# Review Comparison Report – Nhóm 2 (Session 8)

> **Status: scaffold, not a finished report.** This lab compares AI code review with human code
> review on a real pull request **from another team**. That PR does not exist in this repo, and no
> human-vs-AI run on the same PR has been recorded yet, so the comparison table cannot be filled
> from what we have. What is filled in below is real data already recorded in `logs/tung.md` and
> `docs/automations.md`; everything marked _TODO_ has to come from the session itself.
>
> Mini research question: **How does AI code review compare with human code review on our real code?**

## 1. Setup

| | Value |
|---|---|
| PR reviewed | _TODO: link to the PR from the other team_ |
| Team that wrote it | _TODO_ |
| Human reviewers | _TODO: names_ |
| Human time spent | _TODO: minutes, measured_ |
| AI reviewer | `@agent-code-reviewer` (`.claude/agents/code-reviewer.md`), read-only, reviews a branch against the PRD and CLAUDE.md |
| AI time spent | _TODO: measure on the day_ |

**Method to follow on the day, so the comparison is fair:**

1. Humans review first, without running the agent, and write their comments down before seeing it.
2. Then run `@agent-code-reviewer review my branch against <base>` on the same diff.
3. Only after both are done, merge the two lists into the table in section 2.
4. Judge validity against the other team's PRD, not ours.

## 2. Results

| # | Comment summary | Category\* | Found by (Human / AI / Both) | Valid? (Y/N) | Severity (H/M/L) |
|---|---|---|---|---|---|
| 1 | _TODO_ | | | | |
| 2 | _TODO_ | | | | |

\* Categories: correctness bug, edge case, security, performance, readability, test gap, scope creep,
convention breach, false positive.

### Totals

| | Human | AI | Both |
|---|---|---|---|
| Comments raised | _TODO_ | _TODO_ | _TODO_ |
| Valid | _TODO_ | _TODO_ | _TODO_ |
| High severity | _TODO_ | _TODO_ | _TODO_ |
| Time spent | _TODO_ | _TODO_ | – |

## 3. Evidence we already have from our own repo

These are from our own PRs, recorded at the time. They are not the Session 8 comparison, but they
are real and they are the baseline this report should be read against.

**Human review on our code (Tùng, recorded in `logs/tung.md`):**

| PR | Comments | Examples |
|---|---|---|
| #5 (US-02) | 4 inline | `formatDate` should check a strict `YYYY-MM-DD` regex before splitting instead of trusting any string; the pantry list could reuse the existing `.recipe-list` CSS; `parseId` must give 404 for id `0` and other non-positive ids; the current tab is lost on reload |
| #7 (US-05) | 2 inline | _not written down in detail_ |

Three of the four on PR #5 were fixed in separate commits; the fourth was answered and kept as a
follow-up.

**AI review on our code (`@agent-code-reviewer`, timings from `docs/automations.md` and `logs/tung.md`):**

| Target | Time | Result |
|---|---|---|
| Deliberately planted bugs (commit `fbf34b3`) | 45 s | Found both: `[HIGH] recipes.ts:54-55` and `[MED] recipes.ts:53` |
| US-04 PR #16, against base `963ab80` | 1 m 6 s | Caught that `Intl.Collator('vi')` in `suggestion-order.ts` still breaks ties by case, although the comment above it said otherwise |

**What this already suggests, to be tested properly in section 2:** the human comments cluster on
edge cases and on conventions that only a person who knows the codebase would raise (reusing existing
CSS, a tab that resets on reload). The AI comments cluster on a line contradicting its own comment and
on planted defects, found in about a minute. Neither list contains the other.

## 4. Analysis

_TODO, once section 2 is filled. Answer these four, with numbers from the table:_

1. Which categories did only the human find? Which only the AI?
2. How many AI comments were false positives, and what did they have in common?
3. Time per valid comment, each side.
4. Did the AI review change what the human reviewer then looked at, or did it just confirm it?

## 5. Conclusion and the rule we adopt

_TODO: one paragraph, plus the rule the team will actually follow — for example, which review runs
first, whether an AI review is required before asking a person, and what an AI comment must contain
before it is acted on._

## Appendix – how the AI reviewer is configured

`.claude/agents/code-reviewer.md`, invoked as `@agent-code-reviewer review my branch [against <base>]`.
It is read-only: it does not edit files. It reviews against `docs/PRD.md` and `CLAUDE.md`.
Known operational notes: on newer Claude Code versions the `/agents` wizard is gone, so invoke the
subagent directly; if the base ref is missing on `origin`, review against a commit SHA instead.
