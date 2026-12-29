import { SarvamManagedAgents } from "@sarvam/managed-agents";
import { readFile } from "node:fs/promises";
import { URL } from "node:url";
import process from 'node:process'

process.loadEnvFile(new URL("../../.env", import.meta.url)); 

const apiKey = process.env.SARVAM_API_KEY;
const agentId = process.env.SARVAM_AGENT_ID;

if(!apiKey || !agentId) {
    throw new Error("Missing SARVAM_API_KEY or SARVAM_AGENT_ID. Set them in the environment before running this script.");
}

const sarvam = new SarvamManagedAgents({ apiKey });

const agent = await sarvam.agents.get(agentId);

try {
    const instructions = await readFile(new URL("./INSTRUCTIONS.md", import.meta.url), "utf-8");
    const result = await sarvam.agents.instructions.replace(
        agentId,
        {
            data: instructions
        }
    )
    console.log("Agent updated successfully:", result);

    const saved = await agent.versions.save({ note: "Needs Review → In Review → Done/In Progress flow" });
    await agent.deploy({ version: saved.version });

    console.log("Agent deployed successfully");
}
catch (error: unknown) {
    console.error("Failed to update agent:", error);
    process.exit(1);
}