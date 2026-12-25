Update a task: `pending` → `in_progress` → `completed`, or `deleted` to remove it. Example: `{"taskId": "1", "status": "in_progress"}`

Mark a task completed only when it is fully done. With failing tests, partial work, or unresolved errors, keep it `in_progress` and create a task for what remains. Read the latest state with `TaskGet` before changing other fields, and call TaskList for your next task when you finish one.
