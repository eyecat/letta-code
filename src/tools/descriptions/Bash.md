Executes a shell command and returns its output.

- Each call starts in the conversation's working directory. A `cd` lasts only for that command; use `SetWorkingDirectory` to move later calls, or an absolute path or `git -C` for a one-off.
- Use Read, Edit, and Write instead of `cat`, `head`, `tail`, `sed`, `awk`, or `echo` for file operations. Quote paths that contain spaces.
- The user does not reliably see command output.
- Output over 30000 characters returns only the first 2000 characters and the path of a file with all of it. A failed command over 10000 characters returns the head and tail plus that path. Search that file instead of re-running the command.
- A command still running after a brief wait continues in the background: you get a task ID and one completion notification, so do not poll or guess durations. Foreground `sleep` is blocked; wait for conditions with Monitor.
- Run independent commands as parallel tool calls; chain dependent ones with `&&`.

# Git
- Interactive flags (`git rebase -i`, `git add -i`) do not work here. Use the `gh` CLI for GitHub.
- GitHub notifies the owner of any bare `@name` in a PR, issue, or comment. Put roles, placeholders, and code (`@types/node`) in backticks.
- Commit or push only when the user asks. Do not amend, skip hooks, force-push, or run other destructive git commands unless the user asks; if a pre-commit hook fails, fix the issue and create a new commit.
- Pass commit messages and PR bodies as single-quoted strings with real newlines, not `$(...)` or backticks. End commit messages with:
{{COMMIT_TRAILER}}
<example>
git commit -m 'Commit message here.

{{COMMIT_TRAILER}}'
</example>
- Passing checks do not make a PR mergeable: unresolved threads and pending required checks still block it. To follow a PR toward merge, use WatchPR and call it ready only when WatchPR reports it merge-ready.
