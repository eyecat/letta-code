import stripAnsi from "strip-ansi";
import type { Buffers } from "@/cli/helpers/accumulator";
import { INTERRUPTED_BY_USER } from "@/constants";
import { isRecord } from "@/utils/type-guards";

export const DEFAULT_MAX_TURNS = 100;
const MAX_REPEATED_FAILURES = 5;
const FAILURE_TAIL_LINES = 10;
const HARNESS_LINE =
  /^(Exit code: \S+|\(Command completed with no output\)|\[(Output truncated|Full output written).*)$/;
const VOLATILE =
  /\d{4}-\d\d-\d\d[T ][\d:.]+Z?|\b\d+(\.\d+)?\s?(ms|s|secs?|seconds?)\b|0x[\da-f]+|(?<=:)\d+/gi;

export interface ToolOutcome {
  name: string;
  args: string;
  output: string;
  ok: boolean;
}

function parseArgs(args: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(args);
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function findRepeatedFailure(outcomes: ToolOutcome[]): string | null {
  const failures = new Map<string, { count: number; target: string }>();
  for (const { name, args, output, ok } of outcomes) {
    const input = parseArgs(args);
    const command = input.command ?? input.cmd;
    const target = `${name} ${command ?? input.file_path ?? input.path ?? args}`;
    if (ok) {
      for (const [key, failure] of failures) {
        if (failure.target === target) failures.delete(key);
      }
      continue;
    }
    if (output.includes(INTERRUPTED_BY_USER)) continue;
    const lines = stripAnsi(output)
      .split(/[\r\n]+/)
      .map((line) => line.trim())
      .filter((line) => line && !HARNESS_LINE.test(line));
    const reason = (
      command === undefined
        ? lines.slice(0, 1)
        : lines.slice(-FAILURE_TAIL_LINES)
    )
      .join("\n")
      .replace(VOLATILE, "#");
    const key =
      command !== undefined && reason
        ? `${name}\n${reason}`
        : `${target}\n${reason}`;
    const count = (failures.get(key)?.count ?? 0) + 1;
    if (count >= MAX_REPEATED_FAILURES) {
      const detail = lines.at(command === undefined ? 0 : -1) ?? target;
      return `Stopped after ${count} failures of the same kind (${name}: ${detail.slice(0, 200)}).`;
    }
    failures.set(key, { count, target });
  }
  return null;
}

export function findRunStop(
  buffers: Buffers,
  steps = 0,
  maxTurns = DEFAULT_MAX_TURNS,
): string | null {
  if (steps >= maxTurns) {
    return `Maximum turns limit reached (${steps}/${maxTurns} steps)`;
  }
  const outcomes: ToolOutcome[] = [];
  for (let i = buffers.order.length - 1; i >= 0; i -= 1) {
    const line = buffers.byId.get(buffers.order[i] ?? "");
    if (line?.kind === "user") break;
    if (line?.kind !== "tool_call" || line.phase !== "finished") continue;
    outcomes.unshift({
      name: line.name ?? "",
      args: line.argsText ?? "",
      output: line.resultText ?? "",
      ok: line.resultOk === true,
    });
  }
  return findRepeatedFailure(outcomes);
}
