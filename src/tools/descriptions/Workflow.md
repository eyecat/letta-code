Run a script that orchestrates multiple subagents deterministically (loops, conditionals, fan-out).

Every `agent()` call is a full model session and `decide()` is a model call, so both spend money. Run a script that uses them only when the user asked for a workflow or multi-agent orchestration, or a skill calls for this tool; otherwise describe it and ask first. Do single lookups, small edits, and sequential work inline. Do not add extra solvers, checkers, or voters that redo the same answer unless the user asks. For scripts that only call tools, use CodeMode.

- It runs in the background: you get a task ID now and a <task-notification> with the return value at the end. Do not poll, and never invent the result. TaskStop aborts it. `wait: true` runs it in the foreground, which is the default in one-shot headless runs.
- Pass `maxCostUsd` when the user gives a spending limit. At the limit, new calls reject with `code: "budget_exceeded"`; scripts can catch that and read `budget.spent`, `budget.limit`, and `budget.remaining`.
- Scripts are plain JavaScript that begins with `export const meta = {...}`, a pure literal.

Load the `workflow-authoring` skill before writing a script. It has the API (`agent`, `parallel`, `pipeline`, `tools`, `listTools`, `describeTool`, `budget`), error handling, and how to diagnose a run.
