Watch for something in the background. Each stdout line of your command is an event that arrives in the chat while you keep working. Events are not replies from the user.

Use Monitor whenever you wait for something to happen. Use WatchPR for open github.com pull requests, and Wake only for an explicit time or when nothing can be monitored.

Match the command to the notifications you need:
- One, when a condition becomes true: a command that exits then, e.g. `until grep -q "Ready" dev.log; do sleep 0.5; done`. An unbounded command such as `tail -f log | grep -m 1 ...` can hang instead.
- One per occurrence: an unbounded command (`tail -f`, `inotifywait -m`, `while true`), or one that prints lines and exits at a known end.

Writing the command:
- **Silence is not success.** A watch that greps only for the success marker looks the same during a crash as during normal work. Match every terminal state, e.g. `grep -E --line-buffered "elapsed_steps=|Traceback|Error|FAILED|Killed|OOM"`.
- Flush every pipe stage per line: `grep --line-buffered`, `awk` with `fflush()`. `| head -N` holds output until N lines arrive.
- Print only lines you would act on, since each becomes a message. Lines within 200ms are batched, and a monitor with too many events is stopped.
- Stderr goes only to the output file; add `2>&1` when failures appear there.
- In poll loops, tolerate transient errors (`|| true`). Poll remote APIs every 30s or more, local checks every 0.5-1s.

The watch ends when the command exits, at the timeout, or with TaskStop. `persistent: true` runs it until the session ends; in managed Cloud sandboxes every monitor stops after {{MONITOR_MAX_TIMEOUT}}, so re-arm it, or combine shorter monitors with a Wake or cron for longer waits.

Set `backup_after_seconds` (e.g. 900) when someone is waiting on the result: if no event arrives in that time, a durable Wake brings you back to check the real state.

Instead of `command`, `ws` streams WebSocket text frames, and `script` runs JavaScript with CodeMode's globals plus `emit(text)` and `sleep(ms)`. `decide()` costs money on every call, so call it only when an observed change needs judgment.
