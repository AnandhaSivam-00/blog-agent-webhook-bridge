import { env } from "cloudflare:workers";

const notion = async (path: string, token: string): Promise<any> => {
	const result = await fetch(`https://api.notion.com/v1/${path}`, {
		headers: {
			Authorization: `Bearer ${token}`,
			"Notion-Version": "2026-12-01"
		},
	});

	if(!result.ok) {
		throw new Error(`Notion ${result.status}`);
	}

	return result.json();
};

export default {
	async fetch(req: Request): Promise<Response> {
		const raw = await req.text();
		const ev = JSON.parse(raw);
		if(ev.verification_token) {
			console.log(ev.verification_token); // setup only
			return new Response("ok");
		}

		return new Response("Failed to process webhook")
	},
} satisfies ExportedHandler<Request, Env, { KV: KVNamespace }>;