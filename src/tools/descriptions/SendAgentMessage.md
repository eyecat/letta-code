Send a message to another agent or conversation without waiting for its answer: to coordinate with an Agent or Handoff worker, or to contact any conversation you may access.

- Target an existing thread with its full `conversation_id`, a new hidden thread with `agent_id` alone, or an agent's default thread with `agent_id` and `conversation_id: "default"`.
- To steer a child, use the Agent ID (keep any computer qualifier) and Conversation ID from its launch receipt. Mid-turn, the message steers that turn; if it was idle, the result has a `task_id` and you are notified when the new turn finishes.
- Success means the message was accepted, not read. Your IDs are attached as the return address, but the recipient must send a reply explicitly. If delivery cannot be confirmed, check the recipient's messages before resending.
- Send only concise assignments, specific questions, or material updates; skip status pings and acknowledgments. The agent doing the work owns it: give it what it needs and let it decide. If ownership should change, ask the human.
- If you are a subagent, omitting both IDs messages your parent. Your final report already reaches it, so message it only when its decision would otherwise force you to redo work: state the default you will take, then keep working.
