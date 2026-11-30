# Agent Instructions

## Commit every small change

- Commit after every small, self-contained change. Do not batch unrelated work into one commit.
- Keep each change under **500 lines** (added + removed, excluding generated files and lockfiles). If a change would exceed that, split it into smaller commits.
- Write clear, descriptive commit messages that explain what changed and why.
- Never leave completed work uncommitted. If a change is finished, it is committed.

## Review every change with `/review`

- After making a change, run the `/review` skill to review it.
- Fix every issue the review agent raises.
- Re-run `/review` after each fix.
- Repeat this loop until the review agent is satisfied. Do not consider the work complete until the review passes.
- If the `/review` skill is unavailable, stop and tell the user instead of skipping the review.
