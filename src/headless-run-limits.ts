import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ClassifiedApproval } from "@/cli/helpers/approval-classification";
import type { ApprovalRequest, DrainStreamHook } from "@/cli/helpers/stream";
import type {
  ApprovalDecision,
  ApprovalResult,
} from "./agent/approval-execution";
import { getScopedMemoryFilesystemRoot } from "./agent/memory-filesystem";
import type { sendMessageStream } from "./agent/message";
import {
  DEFAULT_MAX_TURNS,
  findRepeatedFailure,
  type ToolOutcome,
} from "./agent/run-guard";
import {
  type Buffers,
  extractTextPart,
  findLastAssistantText,
  toLines,
} from "./cli/helpers/accumulator";
import { formatPermissionDenial } from "./permissions/format-denial";
import { permissionMode } from "./permissions/mode";
import { writeWireMessageAsync } from "./stream-json-writer";
import type { ErrorMessage } from "./types/protocol";
import { priceUsageEvent } from "./usage/cost";
import {
  runBudgetExceeded,
  runBudgetLimit,
  runSpend,
  setAgentRunCost,
} from "./usage/run-budget";

type TurnInput = Parameters<typeof sendMessageStream>[1];

interface RunLimitOptions {
  maxTurns: number | undefined;
  buffers: Buffers;
  outputFormat: string;
  sessionId: string;
  model: string | undefined;
  exit: (code: number, reason: string) => Promise<never>;
  unattendedOnly?: boolean;
}

export function buildAutoDecisions(
  autoAllowed: ClassifiedApproval[],
  autoDenied: ClassifiedApproval[],
): ApprovalDecision[] {
  return [
    ...autoAllowed.map(({ approval }) => ({
      type: "approve" as const,
      approval,
    })),
    ...autoDenied.map(({ approval, permission, denyReason }) => ({
      type: "deny" as const,
      approval,
      reason: formatPermissionDenial(permission, denyReason),
    })),
  ];
}

export function createHeadlessRunLimits(options: RunLimitOptions) {
  const { buffers, outputFormat } = options;
  const report = async (message: string, id: string) => {
    const partial =
      id === "run-budget" ? undefined : findLastAssistantText(toLines(buffers));
    if (outputFormat === "stream-json") {
      const errorMsg: ErrorMessage = {
        type: "error",
        message,
        stop_reason: "max_steps",
        ...(id !== "run-budget" && { partial_result: partial ?? "" }),
        session_id: options.sessionId,
        uuid: `error-${id}-${randomUUID()}`,
      };
      await writeWireMessageAsync(errorMsg);
    } else {
      console.error(partial ? `${partial}\n\n${message}` : message);
    }
  };
  const stop = async (message: string, reason: string, id: string) => {
    await report(message, id);
    await options.exit(1, reason);
  };

  const outcomes: ToolOutcome[] = [];
  let guardMessage: string | null = null;
  let wrapUpRefused = false;

  const checkMaxTurns = async (): Promise<void> => {
    const { maxTurns } = options;
    if (guardMessage) {
      await stop(guardMessage, "headless_run_guard_stopped", "run-guard");
    }
    if (maxTurns !== undefined && buffers.usage.stepCount >= maxTurns) {
      await stop(
        `Maximum turns limit reached (${buffers.usage.stepCount}/${maxTurns} steps)`,
        "headless_max_steps_reached",
        "max-turns",
      );
    }
  };

  const applyRunGuard = async (
    approvals: ApprovalRequest[],
  ): Promise<ApprovalDecision[] | null> => {
    if (!guardMessage) return null;
    if (wrapUpRefused) await checkMaxTurns();
    wrapUpRefused = true;
    const reason = `${guardMessage.replace(/\.$/, "")}. No more tools can run. Reply with your summary.`;
    return approvals.map((approval) => ({ type: "deny", approval, reason }));
  };

  const finishGuardedMessage = async (stopReason: string): Promise<boolean> => {
    if (!guardMessage) return false;
    if (stopReason === "requires_approval" && !wrapUpRefused) return false;
    await report(guardMessage, "run-guard");
    return true;
  };

  const recordToolResults = (
    decisions: ApprovalDecision[],
    results: ApprovalResult[],
    input: TurnInput,
  ): TurnInput => {
    const attended =
      options.unattendedOnly &&
      options.maxTurns === undefined &&
      permissionMode.getMode() !== "unrestricted";
    if (guardMessage || attended) return input;
    for (const result of results) {
      const approval = decisions.find(
        (decision) => decision.approval.toolCallId === result.tool_call_id,
      )?.approval;
      outcomes.push({
        name: approval?.toolName ?? "",
        args: approval?.toolArgs ?? "",
        output:
          result.type === "tool"
            ? extractTextPart(result.tool_return)
            : (result.reason ?? ""),
        ok: result.type === "tool" && result.status === "success",
      });
    }
    const maxTurns = options.maxTurns ?? DEFAULT_MAX_TURNS;
    guardMessage =
      buffers.usage.stepCount >= maxTurns
        ? `Maximum turns limit reached (${buffers.usage.stepCount}/${maxTurns} steps)`
        : findRepeatedFailure(outcomes);
    if (!guardMessage) return input;
    return [
      ...input,
      {
        role: "user",
        content: `<system-reminder>${guardMessage.replace(/\.$/, "")}. Do not call any more tools. Reply now with what is done, what still fails, and what to try next.</system-reminder>`,
        otid: randomUUID(),
      },
    ];
  };

  let agentUsd = 0;
  const withUsageMeter = (
    hook?: DrainStreamHook,
  ): DrainStreamHook | undefined => {
    if (runBudgetLimit() === undefined) return hook;
    return (context) => {
      const { chunk, shouldOutput } = context;
      if (shouldOutput && chunk.message_type === "usage_statistics") {
        const reportedCost = (
          chunk as typeof chunk & { api_cost_usd?: number | null }
        ).api_cost_usd;
        const cost =
          typeof reportedCost === "number" &&
          Number.isFinite(reportedCost) &&
          reportedCost >= 0
            ? reportedCost
            : priceUsageEvent(chunk, options.model).api_cost_usd;
        agentUsd += cost ?? 0;
      }
      return hook?.(context);
    };
  };

  const checkRunBudget = async (): Promise<void> => {
    const limit = runBudgetLimit();
    if (limit === undefined) return;
    setAgentRunCost(agentUsd);
    if (runBudgetExceeded()) {
      commitMemoryAtBudgetStop(
        getScopedMemoryFilesystemRoot(options.sessionId),
      );
      await stop(
        `Run cost budget reached ($${runSpend().toFixed(2)} spent of $${limit})`,
        "headless_run_budget_reached",
        "run-budget",
      );
    }
  };

  return {
    applyRunGuard,
    checkMaxTurns,
    checkRunBudget,
    finishGuardedMessage,
    recordToolResults,
    withUsageMeter,
  };
}

export function commitMemoryAtBudgetStop(dir: string): void {
  try {
    if (!existsSync(join(dir, ".git"))) return;
    const git = (...args: string[]) =>
      execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" });
    if (!git("status", "--porcelain").trim()) return;
    git("add", "-A");
    const message = "dream: commit uncommitted work at the run budget stop";
    try {
      git("commit", "-q", "-m", message);
    } catch {
      git("commit", "-q", "--no-verify", "-m", message);
    }
    console.error(`Committed uncommitted memory in ${dir} at the budget stop`);
  } catch (error) {
    console.error(`Could not commit memory at the budget stop: ${error}`);
  }
}
