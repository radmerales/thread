# Agent Instructions

## Commit every small change

- Commit after every small, self-contained change. Do not batch unrelated work into one commit.
- Keep each change under **500 lines** (added + removed, excluding generated files and lockfiles). If a change would exceed that, split it into smaller commits.
- Write clear, descriptive commit messages that explain what changed and why.
- Never leave completed work uncommitted. If a change is finished, it is committed.

## Review every change with the `review-work` skill

- After making a change, load and follow OpenCode's built-in **`review-work`** skill (`skill` tool with `name: "review-work"`). It runs manual QA plus one gate reviewer against the goal, constraints, diff, and QA evidence.
- Fix every blocking issue the review raises.
- Re-run the review after each fix, scoped to the new delta.
- Repeat this loop until the review verdict is **PASSED** (QA has no failing rows and the gate reviewer returns APPROVE). Do not consider the work complete until then.
- If the `review-work` skill is unavailable, stop and tell the user instead of skipping the review.
