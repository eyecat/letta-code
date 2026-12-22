import { canonicalToolName } from "@/permissions/canonical";
import {
  getRuntimeContext,
  type RuntimeContextSnapshot,
} from "@/runtime-context";
import {
  type RuntimeExecutionSettings,
  readRuntimeAllowedTools,
} from "@/runtime-execution-settings";
import type { ExternalToolDefinition } from "./external-tool-types";
import { getServerToolName } from "./tool-name-mapping";

function runtimeToolPolicy(settings: RuntimeExecutionSettings | undefined) {
  const allowedTools = settings
    ? settings.runtime_allowed_tools
    : readRuntimeAllowedTools(process.env);
  if (allowedTools === undefined) return undefined;

  const allowedFamilies = new Set(allowedTools.map(canonicalToolName));
  const isAllowed = (name: string) =>
    allowedFamilies.has(canonicalToolName(name));
  return { allowedTools, isAllowed };
}

export function filterExternalToolsByRuntimeContext(
  externalTools: Map<string, ExternalToolDefinition>,
  runtimeContext: RuntimeContextSnapshot,
  scopeAgentId: string | null = runtimeContext.agentId ?? null,
): Map<string, ExternalToolDefinition> {
  const policy = runtimeToolPolicy(runtimeContext.executionSettings);
  return new Map(
    Array.from(externalTools.entries()).filter(([, tool]) => {
      if (policy && !policy.isAllowed(tool.name)) return false;
      const matchesRuntime =
        !tool.runtime ||
        ((tool.runtime.agentId ?? null) === scopeAgentId &&
          tool.runtime.conversationId === runtimeContext.conversationId);
      const matchesConnection =
        tool.connectionId === undefined ||
        tool.connectionId === runtimeContext.connectionId ||
        tool.runtime !== undefined;
      return matchesRuntime && matchesConnection;
    }),
  );
}

export function getToolExecutionError(
  toolName: string,
  contextId: string | undefined,
  context:
    | {
        runtimeContext?: { executionSettings?: RuntimeExecutionSettings };
        toolRegistry: ReadonlyMap<string, unknown>;
        externalTools: ReadonlyMap<string, unknown>;
        modTools: ReadonlyMap<string, unknown>;
      }
    | undefined,
): string | undefined {
  if (contextId && !context)
    return `Tool execution context not found: ${contextId}`;
  const policy = runtimeToolPolicy(
    (context?.runtimeContext ?? getRuntimeContext())?.executionSettings,
  );
  if (!policy || policy.isAllowed(toolName)) return undefined;
  const { allowedTools, isAllowed } = policy;

  const available = context
    ? [
        ...new Set(
          [
            ...[...context.toolRegistry.keys()].map(getServerToolName),
            ...context.externalTools.keys(),
            ...context.modTools.keys(),
          ].filter(isAllowed),
        ),
      ]
    : allowedTools;
  return `Tool "${toolName}" is not allowed in this forked subagent. Allowed tools: ${available.join(", ") || "none"}.`;
}
