import { readFile } from "node:fs/promises";
import { URL } from "node:url";
import { SarvamManagedAgents } from "@sarvam/managed-agents";

process.loadEnvFile(new URL("../../.env", import.meta.url)); 

const apiKey = process.env.SARVAM_API_KEY;

if(!apiKey) {
  throw new Error("Missing SARVAM_API_KEY. Set it in the environment before running this script.");
}

const sarvam = new SarvamManagedAgents({ apiKey });
const SKILLS = ["medium-blog-writer", "blog-card-review", "sarvam-docx"];
const instructions = await readFile(new URL("./INSTRUCTIONS.md", import.meta.url), "utf8");

// Find the skills first, so nothing is created if one is missing
const skillIds: string[] = [];
for(const name of SKILLS) {
    let id: string | undefined;
    for await (const s of sarvam.skills.list({ q: name, limit: 100 })) {
        if(s.name === name) { 
            id = s.id; 
            break; 
        }
    }
    if(!id) throw new Error(`Skill not found: ${name}`);
    skillIds.push(id);
}

const agent = await sarvam.agents.create({
    name: "Blog Co-Editor Agent",
    settings: {
        version: 1,
        builtin_tools: {
            web_search: true,
            sandbox: true,
            code_mode: true,
            todo: false,
            schedules: false,
            clarify: false,
            subagents: false,
        },
    },
});
console.log("Agent ID:", agent.id);

await agent.update({
    description: "Reviews Notion blog cards, follows medium-blog-writer to structure and rewrite them, and moves them through review statuses.",
});
await sarvam.agents.instructions.replace(agent.id, { data: instructions });

// Skills: attach the three, remove any others
for (const id of skillIds) await agent.skills.attach(id);
const { data: attached } = await agent.skills.list();
for (const s of attached) {
    if(!SKILLS.includes(s.name)) await agent.skills.detach(s.id);
}

// Notion connector
const { data: apps } = await agent.apps.list();
const notion = apps.find((a) => a.name === "Notion");
if(!notion) throw new Error("Notion is not in the app list");
await agent.apps.attach(notion.mcpId);
console.log("Sign in:", (await sarvam.apps.connection.create(notion.appId)).authUrl);

// Webhook trigger
await agent.settings.update({
    triggers: [{
        name: "notion_review",
        verify: { mode: "bearer" },
        prompt_template: "Review page {{ payload.pageId }}. Reason: {{ payload.reason }}.",
        tool_policy: { allow: ["notion_*", "skill_view"] },
    }],
});

await agent.versions.save({ note: "Initial setup" });
const deployed = await agent.deploy();
console.log(deployed.triggerTokens); // save the URL and token now
console.log(await agent.settings.get()); // check the final settings