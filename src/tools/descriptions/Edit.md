Replaces an exact string in a file.

- Read the file in this conversation first. Exception: memory files already in your system prompt.
- `file_path` must be an absolute path and is literal: `$VAR`, `$MEMORY_DIR`, and `~` are not expanded.
- `old_string` must match exactly, including indentation, without Read's line prefix (number and tab), and must be unique unless `replace_all` is true.
