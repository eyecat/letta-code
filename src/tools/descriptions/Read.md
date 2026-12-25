Reads a file from the local filesystem, with line numbers starting at 1. Images are shown to you.

- `file_path` must be an absolute path and is literal: `$VAR`, `$MEMORY_DIR`, and `~` are not expanded.
- Reads up to 2000 lines; lines longer than 2000 characters are truncated. When you know which part you need, especially in a large file, read only that part with `offset` and `limit`.
- A directory or missing file returns an error; an empty file returns a system reminder.
