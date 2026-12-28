import { SarvamManagedAgents } from "@sarvam/managed-agents";

const apiKey = process.env.SARVAM_API_KEY;

if(!apiKey) {
  throw new Error("Missing SARVAM_API_KEY. Set it in the environment before running this script.");
}

const sarvam = new SarvamManagedAgents({ apiKey });
let agentCount = 0;

for await (const agent of sarvam.agents.list()) {
  console.log(agent.id, agent.name);
  agentCount += 1;
}

if(agentCount === 0) {
  console.log("No agents found for this API key.");
}