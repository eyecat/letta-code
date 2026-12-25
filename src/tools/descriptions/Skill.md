Invoke a skill: packaged instructions for a kind of task, such as deploy steps, a review checklist, or a repo-specific workflow. Your prompt context lists the available skills.

When a listed skill covers the task, call this first and follow its instructions in place of your default approach. Users may also ask for one by name (`/<name>`).

Only names from the listing, or that the user typed, are valid; CLI commands such as `/help` and `/clear` are not skills. Do not invoke a skill that is already running. If this turn has a `<command-name>` block, the skill is loaded, so follow it directly.
