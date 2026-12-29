import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.js" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "blog-agent-webhook-bridge",
		compatibilityDate: "2026-12-17",
		entrypoint,
		observability: {
			enabled: true,
			logs: { enabled: true },
			traces: { enabled: true, headSamplingRate: 0.05 },
			issues: { enabled: true },
		},
		env: {
			DATA_SOURCE_ID: bindings.text("443c76c5-712b-8048-be0d-000b69cbb9fc"),
			NOTION_CLIENT_ID: bindings.text("444d872b-594c-81a9-a78c-0037dce08b5b"),
			TRIGGER_URL: bindings.text("https://chat.sarvamclaw.sarvam.ai/v1/triggers/01MAYA5CQW58RVEKHWTKG41FN1/fire"),
			SARVAM_AGENT_ID: bindings.text("01MAYA59XNEPKFEE595EF0Z8NG"),
			SARVAM_AGENT_TRIGGER_ID: bindings.text("01MAYA5CQW58RVEKHWTKG41FN1"),
			SARVAM_API_KEY: bindings.secret(),
			SARVAM_AGENT_TRIGGER_TOKEN: bindings.secret(),
			NOTION_TOKEN: bindings.secret(),
			NOTION_V2_TOKEN: bindings.secret(),
			NOTION_VERIFY: bindings.secret(),
			KV: bindings.kv({
				id: "4b3d32049a6f4a97aa4c6dba2e54f24f",
			}),
		},
		previewUrls: false
	},
});