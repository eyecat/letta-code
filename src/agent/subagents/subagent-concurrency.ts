import { getSubagentProjectionSource } from "@/agent/subagent-state";
import { getBackend } from "@/backend";
import { getRuntimeContext } from "@/runtime-context";
import { getRuntimeExecutionEnv } from "@/runtime-execution-settings";
import { getPrimaryAgentModelHandle } from "./subagent-model";

const ZAI_SUBAGENT_LIMIT = 2;

const starting = new Map<string, number>();

export function subagentLimit(model?: string | null): number {
  const env = getRuntimeExecutionEnv(
    process.env,
    getRuntimeContext()?.executionSettings,
  );
  const sharesZaiPlan =
    model?.startsWith("zai") && getBackend().capabilities.localModelCatalog;
  const limit = Number(
    env.LETTA_MAX_CONCURRENT_SUBAGENTS ??
      (sharesZaiPlan ? ZAI_SUBAGENT_LIMIT : 0),
  );
  return Number.isSafeInteger(limit) && limit > 0 ? limit : Infinity;
}

export async function reserveSubagentSlot(
  scope?: { agentId: string; conversationId: string },
  worker: { model?: string; harness?: string } = {},
): Promise<string | (() => void)> {
  const isExternal = worker.harness && worker.harness !== "letta";
  const model =
    isExternal || !getBackend().capabilities.localModelCatalog
      ? null
      : (worker.model?.includes("/") && worker.model) ||
        (await getPrimaryAgentModelHandle(scope)).handle;
  const limit = subagentLimit(model);
  if (limit === Infinity) return () => {};

  const owner = scope
    ? { agent_id: scope.agentId, conversation_id: scope.conversationId }
    : null;
  const key = JSON.stringify(owner);
  const pending = starting.get(key) ?? 0;
  let active = pending;
  for (const agent of getSubagentProjectionSource(owner).agents.values()) {
    if (agent.status === "pending" || agent.status === "running") active++;
  }
  if (active >= limit) {
    return `Concurrent subagent limit reached (${active}/${limit} active). Wait for a running subagent to finish or stop one with TaskStop before launching another.`;
  }

  starting.set(key, pending + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const count = starting.get(key) ?? 0;
    if (count <= 1) starting.delete(key);
    else starting.set(key, count - 1);
  };
}
