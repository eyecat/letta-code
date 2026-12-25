Schedule a future turn for the current conversation.

Use Wake only for an explicit time (a reminder, a follow-up at a set time, a recurring check-in), or when nothing you can check would show the change. If you can check for the condition, use Monitor; never poll with a wake.

- `create`: provide `name`, `prompt`, and exactly one of `after_seconds`, `scheduled_at`, or `cron`.
- `list`: active and paused wakes of this conversation.
- `cancel`: provide the `id`.

For calendar requests such as "tomorrow at 9am", resolve the time in the user's timezone (inferred from context), pass an explicit offset, and state the timezone you used. To schedule another conversation or computer, load the `scheduling-tasks` skill.
