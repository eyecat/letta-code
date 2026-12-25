import { findRunStop } from "@/agent/run-guard";
import type { createBuffers } from "@/cli/helpers/accumulator";
import type { ApprovalRequest } from "@/cli/helpers/stream";
import type { PermissionMode } from "@/permissions/mode";
import type { StopReasonType } from "@/types/protocol_v2";
import { populateInterruptQueue } from "./interrupts";
import type { ListenerTransport } from "./transport";
import type { finishListenerTurn } from "./turn-terminal";
import type { ConversationRuntime } from "./types";

export function finishTurnIfMaxTurnsReached(params: {
  runtime: ConversationRuntime;
  socket: ListenerTransport;
  buffers: ReturnType<typeof createBuffers>;
  stopReason: StopReasonType;
  approvals: ApprovalRequest[];
  permissionMode: PermissionMode;
  fallbackError: string | null;
  runId: string | null | undefined;
  agentId: string | null;
  conversationId: string;
  finishTurn: (options: Parameters<typeof finishListenerTurn>[2]) => unknown;
}): boolean {
  const { runtime, buffers, stopReason, agentId, conversationId } = params;
  const maxTurns = runtime.executionSettings?.max_turns;
  if (stopReason === "error" && params.fallbackError) return false;
  const autoContinues =
    stopReason === "requires_approval" &&
    (params.permissionMode === "unrestricted" ||
      runtime.executionSettings?.agent_role === "subagent");
  const steps = buffers.usage.stepCount;
  const message = autoContinues
    ? findRunStop(buffers, steps, maxTurns)
    : maxTurns !== undefined && steps >= maxTurns
      ? `Maximum turns limit reached (${steps}/${maxTurns} steps)`
      : null;
  if (!message) return false;
  if (stopReason === "requires_approval") {
    populateInterruptQueue(runtime, {
      lastExecutionResults: null,
      lastExecutingToolCallIds: [],
      lastNeedsUserInputToolCallIds: params.approvals.map((a) => a.toolCallId),
      agentId,
      conversationId,
      denialReason: message,
    });
  }
  params.finishTurn({
    stopReason: "max_steps",
    socket: params.socket,
    agentId,
    conversationId,
    errorNotice: { message, runId: params.runId },
  });
  return true;
}
