import { SarvamManagedAgents } from "@sarvam/managed-agents";
import { URL } from "node:url";

process.loadEnvFile(new URL("../../.env", import.meta.url)); 

const apiKey = process.env.SARVAM_API_KEY;
if(!apiKey) {
    throw new Error("Missing SARVAM_API_KEY. Set it in the environment before running this script.");
}

const sarvam = new SarvamManagedAgents({ apiKey });

const link = await sarvam.apps.connection.create("notion");
console.log(link.authUrl);