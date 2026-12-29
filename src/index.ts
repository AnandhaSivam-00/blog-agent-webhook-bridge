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
			return new Response("ok");
		}

		const isComment = ev.type === "comment.created";
		if(!isComment && ev.type !== "page.properties_updated") {
			return new Response("ignored");
		}
		const enc = new TextEncoder();
		const key = await crypto.subtle.importKey(
			"raw", 
			enc.encode(env.NOTION_WEBHOOK_VERIFICATION_TOKEN),
			{ 
				name: "HMAC", 
				hash: "SHA-256" 
			}, 
			false, 
			["sign"]
		);
		const mac = await crypto.subtle.sign("HMAC", key, enc.encode(raw));
		const hex = [...new Uint8Array(mac)].map(b => b.toString(16).padStart(2, "0")).join("");

		if(req.headers.get("x-notion-signature") !== `sha256=${hex}`) {
			return new Response("bad signature", { 
				status: 401 
			});
		}

		const pageId = isComment ? ev.data.page_id : ev.entity.id;
		const page = await notion(`pages/${pageId}`, env.NOTION_TOKEN);
    	if(page.parent.data_source_id !== env.DATA_SOURCE_ID) {
			return new Response("other board");
		}

		let fire = false;
		let status = "";
		if(isComment) {
			const c = await notion(`comments/${ev.entity.id}`, env.NOTION_TOKEN);
			const text = c.rich_text.map((t: any) => t.plain_text).join("");
			fire = c.created_by.type !== "bot" && text.toLowerCase().includes("[agent review]");
		} 
		else {
			status = page.properties.Status?.status?.name ?? page.properties.Status?.select?.name ?? "";
			fire = (await env.KV.get(pageId)) === "In progress" && status === "Needs review";
		}

		console.log({ type: ev.type, pageId, previous: await env.KV.get(pageId), status, fire }); // only for testing

		if(fire) {
			const result = await fetch(env.TRIGGER_URL, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${env.SARVAM_AGENT_TRIGGER_TOKEN}`,
					"Content-Type": "application/json",
					"Idempotency-Key": ev.id,
				},
				body: JSON.stringify({ 
					pageId, 
					reason: isComment ? "comment" : "status" 
				}),
			});

			console.log("sarvam", result.status, await result.text());

			if(!result.ok) {
				return new Response("trigger failed", { status: 502 });
			}
		}

		if(!isComment) {
			await env.KV.put(pageId, status);
		}

		return new Response("ok");
	},
} satisfies ExportedHandler<Request, Env, { KV: KVNamespace }>;