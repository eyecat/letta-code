Create an isolated git worktree for this conversation, or switch it into an existing one.

Use it by default when starting a feature, fix, refactor, or other file-editing task, since the user or other agents may be working in the same checkout. Do not use it for read-only work, reviews, questions, work already in the right checkout, or when the user wants the current checkout. Prefer it to `git worktree add`: it creates the worktree under `.letta/worktrees/` from the latest default branch and switches the working directory.

- Pass `name` (optionally `branch_name`, `base_ref`) to create one, or `path` to enter an existing one.
- Uncommitted changes in the current checkout are not copied, and dependencies are not shared; install them with the repo's package manager.
- Creation fails when repository config (conditional includes, Git LFS transfer settings) prevents checkout filters and hooks from being disabled safely.
- Entering a worktree that another active agent holds fails. If that agent is no longer active, retry with `force: true`.

Afterwards, work from the returned path, confirm with `git status` before editing, and follow the `AGENTS.md` instructions in the result before setup, build, or validation commands.
