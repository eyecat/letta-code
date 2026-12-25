Watch one open github.com PR for checks, comments, reviews, review threads, pushes, conflicts, merge state, merge, and close. Use it instead of a Monitor or polling loop, with at most one watch per PR. Updates arrive as task notifications.

- It is read-only, errors if the PR is already merged or closed, and keeps watching a green PR.
- The result lists current blockers. The first snapshot is never merge-ready, because readiness needs a second read of the same head, so `awaiting a second same-head readiness read` is normal at startup. Call a PR ready, green, or mergeable only once the watcher reports it merge-ready.
- A workflow run URL (`https://github.com/owner/repo/actions/runs/123`) reports status, conclusion, and failed jobs and steps. It does not rerun anything.
- It ends at merge, close, TaskStop, or timeout. Local watches also end with the session, and in managed Cloud stop after {{MONITOR_MAX_TIMEOUT}}. Cloud watches (task ids starting `cmon-`) continue between sessions for up to 7 days, then stop silently. For longer waits, start a new watch or combine shorter ones with Wake or cron.
- Before starting a watch that may duplicate one, use `list`.
