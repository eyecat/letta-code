Return from the current worktree to the primary checkout, optionally deleting the worktree and its branch.

Use it only when the user asks to leave or clean up a worktree; finishing a task is not a reason. It applies to worktrees under `.letta/worktrees/`, whoever created them, and does nothing elsewhere.

- Removal is refused when there are uncommitted changes or commits not in the base ref. Show the user that work and get confirmation before setting `discard_changes: true`.
- Afterwards, confirm the working directory with `git status`. If a branch was kept, tell the user its name.
