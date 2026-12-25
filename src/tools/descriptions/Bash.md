Executes a shell command and returns its output.

- Each call starts in the conversation's working directory. A `cd` lasts only for that command; use `SetWorkingDirectory` to move later calls, or an absolute path or `git -C` for a one-off.
- Read files with Read and change them with Edit or Write, not `cat`, `sed`, or `echo`. Two exceptions: a search may also print the lines around its matches, and a mechanical replacement across many files should be one script, such as `sed -i`, confirmed by one search. Quote paths that contain spaces.
- The user does not reliably see command output.
- Output over 16000 characters (10000 when the command fails) returns only its head and tail and the path of a file with all of it. Search that file instead of re-running the command.
- A command still running after a brief wait continues in the background: you get a task ID and one completion notification, so do not poll or guess durations. Foreground `sleep` is blocked; wait for conditions with Monitor.
- Chain dependent commands with `&&`. Send independent commands as parallel tool calls, or as one command when you read their results together. A pipe such as `| tail` hides a failure unless the command starts with `set -o pipefail;`.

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
