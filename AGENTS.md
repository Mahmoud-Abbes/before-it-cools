# AGENTS.md — Duo Collaboration & Merge Guardrails

This is a two-person repository. Treat `origin/main` as moving concurrently and assume another developer's changes may land between turns.

## Git & Branching Rules
- Never commit or push directly to `main`.
- Always work on a branch named `<area>/<short-task>` (for example, `pathfinding/dijkstra-graph` or `ui/minimap-overlay` or `feat/dijkstra-routing` or `fix/burnout-timer`).
- Use `rebase` or `squash` only on local sub-branches; sync `main` updates into branches via `git fetch origin && git merge origin/main`.
- Keep commits small and focused on one task at a time.

## Merge Conflict Rules
- Do NOT auto-resolve merge conflicts or apply conflict fixes on your own.
- When conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`) are present, stop, list the conflicted files, summarize both sides' intent, and propose resolution options without editing the files until explicitly authorized.
- Once authorized, remove all conflict markers and summarize what was merged in the final response or commit message.

## Scope & Edit Boundaries
- Only modify files needed for the assigned task.
- Do not rewrite unrelated formatting, comments, or config files.

## Commit Message Rules
- Use Conventional Commits: `<type>: <description>` or `<type>(<scope>): <description>`.
- No space before the colon, one space after it.
- Do not include the branch name in the commit message.
- Use `<scope>` optionally to label the area touched (for example, `feat(pathfinding): add dijkstra distance table`, `fix(ui): align burnout bar on resize`, or `chore(git): add .gitignore`).
- Omit the scope for repo-wide changes (for example, `chore: initial repo groundwork`).