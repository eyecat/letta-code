Hand off a task to a subagent on this or a remote machine: coding and PRs, multi-step investigations, audits, training runs, and anything that needs a repository checkout, installs, builds, or another computer. It inherits your secrets and MCP tools. Use Agent for bounded work that needs this conversation, local files or state, or memory and recall.

On a connected desktop computer, harnesses with built-in computer use (such as `codex`) can operate local apps and signed-in browsers; keep existing sandbox browser sessions on the machine that owns them. Prefer `gpt-6.1-terra` for visual or GUI-heavy `codex` tasks when available.

Continue your own work until you are notified, then relay the result; report pending work as still running. Use SendAgentMessage with the Agent ID from the launch receipt to steer or continue the worker. The receipt also names its `Output file` (progress log) and `Event log` (complete JSONL record).
