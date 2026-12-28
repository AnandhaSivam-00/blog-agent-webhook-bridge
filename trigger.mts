import { SarvamManagedAgents } from "@sarvam/managed-agents";
const sarvam = new SarvamManagedAgents();

const agent = await sarvam.agents.get("YOUR_AGENT_ID");

await agent.settings.update({
  triggers: [{
    name: "notion_review",
    verify: { mode: "bearer" },
    prompt_template: "Review page {{ payload.pageId }}. Reason: {{ payload.reason }}.",
    tool_policy: { allow: ["notion_*"] },
  }],
});

await agent.versions.save({ note: "Add Notion trigger" });
const deployed = await agent.deploy();
for (const t of deployed.triggerTokens ?? []) console.log(t.name, t.url, t.token);