Run a JavaScript async function body that calls tools and returns only the results you need.

- Call tools with `await tools.<name>(args)` and MCP tools with `await tools.mcp__server__tool(args)`. `listTools()` and `describeTool(name)` give names and schemas. Failed calls throw.
- `await sh(command)` runs a shell command when a shell is available; a non-zero exit returns the output with the exit code. `await sleep(ms)` pauses.
- `args` is the optional input, `process.env` has the shell's variables plus the agent's secrets, and `console.log()` is captured. `store(key, value)` and `load(key)` keep JSON data between calls in the same conversation.
- `await decide(state, questions, options?)` makes one typed model decision. `questions` maps id → `{ type, instructions, criteria }`: `choice` takes a map of id → description, `score` an array, `noul` none. It resolves to `{ answers }` keyed by id (`.choice`, `.score`, or `.noul` in 0–1), or `null` after an invalid answer.

Returns `{ result, output }`. A script still running after a brief wait continues in the background and notifies you when done; use CodeModeWait to read new output, wait, or terminate it, or TaskStop to abort it. Nested calls follow permission rules and may wait for the user's approval. This is not a security sandbox.
