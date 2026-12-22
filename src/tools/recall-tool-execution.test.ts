import { expect, test } from "bun:test";
import { buildSubagentArgs } from "@/agent/subagents/manager";
import { runWithRuntimeContext } from "@/runtime-context";
import {
  executeTool,
  prepareToolExecutionContextForSpecificTools,
  registerExternalTools,
  unregisterExternalTools,
} from "@/tools/manager";
import { prepareToolExecutionContextForResolvedTarget } from "@/tools/toolset";

test.each([
  { name: "recall", allowedTools: ["Bash", "Read"], expected: "Bash, Read" },
  { name: "explore", allowedTools: ["Read"], expected: "Read" },
])(
  "$name advertises the inherited toolset and rejects other tools at execution",
  async ({ name, allowedTools, expected }) => {
    const args = buildSubagentArgs(
      name,
      {
        name,
        description: "",
        systemPrompt: "",
        allowedTools: [...allowedTools],
        recommendedModel: "inherit",
        skills: [],
        fork: true,
        launchProfile: "default",
        sandbox: name === "recall" ? "read-only" : "none",
      },
      null,
      "Recall earlier work",
      "agent-parent",
      "conv-fork",
    );
    expect(args).not.toContain("--tools");

    await runWithRuntimeContext(
      {
        executionSettings: {
          runtime_allowed_tools: [...allowedTools],
          allowed_tools: [],
          disallowed_tools: [],
          disable_memory_guard: false,
        },
      },
      async () => {
        const prepared = await prepareToolExecutionContextForSpecificTools([
          "Bash",
          "Read",
          "Write",
        ]);
        expect(prepared.clientTools.map((tool) => tool.name)).toContain(
          "Write",
        );
        expect(
          await executeTool("Write", {}, { toolContextId: prepared.contextId }),
        ).toEqual({
          status: "error",
          toolReturn: `Tool "Write" is not allowed in this forked subagent. Allowed tools: ${expected}.`,
        });
      },
    );
  },
);

test("Codex recall can execute exec_command and rejects apply_patch", async () => {
  await runWithRuntimeContext(
    {
      executionSettings: {
        runtime_allowed_tools: ["Bash", "Read"],
        allowed_tools: [],
        disallowed_tools: [],
        disable_memory_guard: false,
      },
    },
    async () => {
      const { preparedToolContext } =
        await prepareToolExecutionContextForResolvedTarget({
          toolsetPreference: "codex",
        });
      const options = { toolContextId: preparedToolContext.contextId };
      const result = await executeTool(
        "exec_command",
        { cmd: "printf recall-ok" },
        options,
      );
      expect(result.status).toBe("success");
      expect(JSON.stringify(result.toolReturn)).toContain("recall-ok");
      expect(await executeTool("apply_patch", {}, options)).toEqual({
        status: "error",
        toolReturn:
          'Tool "apply_patch" is not allowed in this forked subagent. Allowed tools: exec_command, write_stdin.',
      });
    },
  );
});

test("forked tools expose only permitted external definitions without changing the parent", async () => {
  const tool = {
    name: "lookup_record",
    registrationKey: "connection:lookup_record",
    description: "Look up a record",
    parameters: { type: "object" },
    parallelSafe: true,
    executor: async () => ({
      content: [{ type: "text", text: "found" }],
      isError: false,
    }),
  };
  registerExternalTools([tool]);
  try {
    const prepare = (runtime_allowed_tools?: string[]) =>
      prepareToolExecutionContextForSpecificTools(
        ["Bash", "Read", "CodeMode"],
        {
          runtimeContext: {
            executionSettings: {
              runtime_allowed_tools,
              allowed_tools: [],
              disallowed_tools: [],
              disable_memory_guard: false,
            },
          },
        },
      );
    const restricted = await prepare(["Bash", "Read"]);
    expect(JSON.stringify(restricted.clientTools)).not.toContain(tool.name);
    const denied = await executeTool(
      tool.name,
      {},
      { toolContextId: restricted.contextId },
    );
    expect(denied.status).toBe("error");
    expect(denied.toolReturn).toContain("not allowed");
    for (const prepared of [await prepare([tool.name]), await prepare()]) {
      expect(prepared.clientTools.map((t) => t.name)).toContain(tool.name);
      expect(
        (
          await executeTool(
            tool.name,
            {},
            { toolContextId: prepared.contextId },
          )
        ).status,
      ).toBe("success");
    }
  } finally {
    unregisterExternalTools([tool]);
  }
});
