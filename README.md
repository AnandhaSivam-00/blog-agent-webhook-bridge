# Sarvam Blog Co-Editor & Notion Webhook Bridge

A Cloudflare Worker and a small set of TypeScript utilities that connect a
Notion **"Blog Works"** Kanban board to a **Sarvam Managed Agents** blog
co-editor.

Notion cannot call a Sarvam agent trigger directly. This repository provides
the missing bridge: Notion sends webhooks to a Cloudflare Worker, the Worker
verifies and filters them, and then fires the agent's bearer-authenticated
`notion_review` trigger. The agent restructures and edits the Notion card
following `medium-blog-writer` and moves it through its review statuses.

What this repository contains:

- **Cloudflare Worker** (`src/index.ts`) that receives Notion webhooks, verifies
  their HMAC signature, filters events to the "Blog Works" database, uses
  Workers KV to remember each card's last status, and forwards relevant events
  to the Sarvam trigger.
- **Agent provisioning scripts** (`src/build-agent/`) to list agents, create
  and deploy the Blog Co-Editor agent, and update its instructions.
- **Agent instructions and review playbook**
  (`src/build-agent/INSTRUCTIONS.md`, `src/build-agent/SKILL.md`).

## How it works

```mermaid
flowchart LR
    Writer(["Writer"]) -->|"Moves card In progress → Needs review<br/>or comments [agent review]"| Board["Notion: Blog Works board"]
    Board -->|"Webhook: page.properties_updated<br/>or comment.created"| Worker

    subgraph Bridge["Cloudflare Worker (src/index.ts)"]
        Worker --> Sig{"Valid HMAC-SHA256 signature?"}
        Sig -->|"no"| Unauthorized["401 bad signature"]
        Sig -->|"yes"| IsBoard{"Page belongs to DATA_SOURCE_ID?"}
        IsBoard -->|"no"| OtherBoard["other board"]
        IsBoard -->|"yes"| EventType{"Event type"}
        EventType -->|"comment.created"| CommentCheck{"Not a bot and contains<br/>[agent review]?"}
        EventType -->|"page.properties_updated"| StatusCheck{"KV previous status = In progress<br/>and new status = Needs review?"}
        CommentCheck -->|"yes"| Forward["POST TRIGGER_URL<br/>Bearer token + Idempotency-Key"]
        StatusCheck -->|"yes"| Forward
        StatusCheck -->|"no"| StoreKV["KV.put(pageId, new status)"]
    end

    Worker -->|"Read page, status and comments"| NotionAPI["Notion API"]
    Forward --> Trigger["Sarvam trigger: notion_review"]
    Trigger --> Agent["Sarvam Blog Co-Editor Agent"]
    Agent -->|"Moves card, edits blocks, comments"| Board
```

### Card lifecycle

```mermaid
stateDiagram-v2
    state "In progress" as InProgress
    state "Needs review" as NeedsReview
    state "In review" as InReview
    state "Done" as Done
    state "Published" as Published

    [*] --> InProgress: Writer drafts a card
    InProgress --> NeedsReview: Writer moves card<br/>(Worker fires status trigger)
    NeedsReview --> InReview: Agent moves card<br/>before reading the page
    InReview --> Done: Edit saved, verified and commented
    InReview --> InProgress: Any failure, with a reason comment
    Done --> Published: Human approves
    Done --> InProgress: Human sends back for rework

    note right of NeedsReview
        The Worker also forwards a comment.created event
        when a non-bot comment contains [agent review].
        The agent still only works on Needs review cards.
    end note
```

The agent's exact editing rules live in
[`INSTRUCTIONS.md`](src/build-agent/INSTRUCTIONS.md) and the step-by-step
review procedure in
[`SKILL.md`](src/build-agent/SKILL.md). In
short, it follows the `medium-blog-writer` skill for structuring and rewriting
the blog, keeping the draft's facts, voice, tone and natural human-like
language. It never invents facts, numbers, claims, code or links, and it keeps
existing code blocks, images, embeds and links intact.

## Requirements

- Node.js `^22.19.0 || ^24.11.0 || >=26.0.0` and pnpm `12.31.0` (pinned in
  `package.json`; `pnpm` can download the right version itself).
- A Sarvam Managed Agents API key.
- The `medium-blog-writer`, `blog-card-review` and `sarvam-docx` skills
  available in your Sarvam account, plus the Notion app connector.
- A Cloudflare account for deploying the Worker, and a Workers KV namespace.
- A Notion integration token with access to the "Blog Works" database, pages
  and comments, plus a Notion webhook subscription pointed at the deployed
  Worker.
- A "Blog Works" Notion database with these status options: `In progress`,
  `Needs review`, `In review`, `Done` and `Published`. The Worker compares the
  exact strings `In progress` and `Needs review`; if your board uses different
  names, update `src/index.ts`.

## Project layout

| Path | Purpose |
| --- | --- |
| [`src/index.ts`](src/index.ts) | Cloudflare Worker webhook bridge. |
| [`cloudflare.config.ts`](cloudflare.config.ts) | Worker name, compatibility date, KV and secret bindings, and environment values. |
| [`src/build-agent/list.mts`](src/build-agent/list.mts) | Lists agents available to the configured API key. |
| [`src/build-agent/setup.mts`](src/build-agent/setup.mts) | Creates, configures and deploys the Blog Co-Editor agent. |
| [`src/build-agent/agent-update.mts`](src/build-agent/agent-update.mts) | Replaces an existing agent's instructions, saves a version and redeploys it. |
| [`src/build-agent/INSTRUCTIONS.md`](src/build-agent/INSTRUCTIONS.md) | The Blog Co-Editor agent's operating instructions. |
| [`src/build-agent/SKILL.md`](src/build-agent/SKILL.md) | Local reference copy of the `blog-card-review` review playbook. |
| [`test/index.test.ts`](test/index.test.ts) | Placeholder Worker test from the template (still expects `Hello World!`). |

## 1. Install and configure scripts

```sh
pnpm install
```

The scripts under `src/build-agent/` read the repository root `.env` file
automatically. Create `.env` with:

```env
SARVAM_API_KEY=<your-sarvam-api-key>
SARVAM_AGENT_ID=<agent-id-for-instruction-updates>
```

`SARVAM_AGENT_ID` is only needed by `pnpm run agent-instruction-update`; it can
be added after `pnpm run setup` creates an agent. You can also export these
variables in your shell instead of using `.env`.

Never commit `.env` or real credentials. `.env*` is already ignored by git.

## 2. Create and deploy the Sarvam agent

List agents to inspect IDs and names:

```sh
pnpm run list
```

Create a new **Blog Co-Editor Agent**:

```sh
pnpm run setup
```

`setup` is a create-new-agent command, not an update-in-place command. Each run
does the following:

1. Verifies that the `medium-blog-writer`, `blog-card-review` and
   `sarvam-docx` skills exist in your Sarvam account (it fails before creating
   anything if one is missing).
2. Creates the agent with `web_search`, `sandbox` and `code_mode` built-in
   tools enabled.
3. Replaces the agent's instructions with `src/build-agent/INSTRUCTIONS.md`,
   attaches the three skills and the Notion app.
4. Prints a Notion sign-in URL. Open it and authorize the app connection.
5. Adds the `notion_review` webhook trigger (bearer verification, prompt
   `Review page {{ payload.pageId }}. Reason: {{ payload.reason }}`, tool policy
   limited to `notion_*` and `skill_view`). `skill_view` is required so the agent
   can read its attached `blog-card-review` and `medium-blog-writer` skills.
6. Saves the first version, deploys the agent, and prints the trigger URL and
   tokens.

Save the printed trigger URL and token securely. The trigger token is shown
only in the terminal output; treat it as a secret and never commit it.

### Update the agent's instructions

After editing `src/build-agent/INSTRUCTIONS.md` (or pulling changes to it), run:

```sh
pnpm run agent-instruction-update
```

This requires `SARVAM_API_KEY` and `SARVAM_AGENT_ID`. It replaces the agent's
instructions, ensures every trigger's tool policy allows `notion_*` and
`skill_view`, saves a new version and redeploys it. Skills are managed in the
Sarvam platform and are not updated by this script.

## 3. Configure and deploy the Cloudflare Worker

The Worker is named `blog-agent-webhook-bridge`. Its bindings are declared in
[`cloudflare.config.ts`](cloudflare.config.ts). The checked-in file contains
account-specific values from the original deployment (`DATA_SOURCE_ID`,
`TRIGGER_URL`, `SARVAM_AGENT_ID`, `SARVAM_AGENT_TRIGGER_ID`, `NOTION_CLIENT_ID`
and the KV namespace ID). Replace those with your own values before deploying.

### Bindings used by `src/index.ts`

| Binding | Type | Purpose |
| --- | --- | --- |
| `DATA_SOURCE_ID` | Text | The Notion data source ID of the "Blog Works" database. The Worker compares it with `page.parent.data_source_id` and ignores other boards. |
| `NOTION_TOKEN` | Secret | Notion integration token used to read pages, statuses and comments from the Notion API. |
| `NOTION_WEBHOOK_VERIFICATION_TOKEN` | Secret | Secret from the Notion webhook subscription; used to verify the `x-notion-signature` HMAC-SHA256 header. |
| `TRIGGER_URL` | Text | The deployed Sarvam trigger URL printed by `pnpm run setup`. |
| `SARVAM_AGENT_TRIGGER_TOKEN` | Secret | Bearer token for the Sarvam trigger. |
| `KV` | KV namespace | Stores the last observed status for each page ID. |

`cloudflare.config.ts` also declares `SARVAM_API_KEY`, `SARVAM_AGENT_ID`,
`SARVAM_AGENT_TRIGGER_ID` and `NOTION_CLIENT_ID`. They are kept for reference
and deployment bookkeeping and are not read directly by the current Worker
code.

### Worker commands

```sh
pnpm run dev        # Run the Worker locally with the Cloudflare Vite plugin
pnpm run build      # Build the Worker
pnpm run deploy     # Build and deploy to Cloudflare
pnpm run check      # Generate Worker types and run Vite+ lint/format/type checks
pnpm run test       # Run tests (see note below)
pnpm run format     # Format the repository
```

For local development, also provide local values for the secret bindings
according to your Cloudflare tooling setup, and do not commit them.

### Connect Notion

1. In the Notion integration settings, create a webhook subscription pointing
   at the deployed Worker URL.
2. Subscribe to the `comment.created` and `page.properties_updated` events.
3. Complete Notion's verification handshake. When the request body contains a
   `verification_token`, the Worker responds `ok`. Copy that token into the
   `NOTION_WEBHOOK_VERIFICATION_TOKEN` secret and redeploy.
4. Share the "Blog Works" database with your Notion integration so the Worker
   can read pages and comments.

### Worker responses

| Response | Meaning |
| --- | --- |
| `ok` (200) | Event handled, ignored safely, or verification handshake completed. |
| `bad signature` (401) | `x-notion-signature` did not match the HMAC of the raw request body. |
| `other board` (200) | The page is not inside the configured `DATA_SOURCE_ID`. |
| `ignored` (200) | Event type is neither `comment.created` nor `page.properties_updated`. |
| `trigger failed` (502) | Forwarding to `TRIGGER_URL` failed; KV is not updated so a retry can succeed. |

## Day-to-day workflow

1. The writer creates or updates a draft card in the Notion "Blog Works"
   database, starting in `In progress`.
2. A review is triggered in one of two ways:
   - **Status trigger:** the writer moves the card from `In progress` to
     `Needs review`. The Worker fires only when its KV record shows the previous
     status was `In progress`; it also writes each new status to KV on
     `page.properties_updated` events.
   - **Comment trigger:** a non-bot comment containing `[agent review]`
     (case-insensitive) is posted on the page or anchored to specific blocks.
     The Worker forwards it with `reason: "comment"` and the agent scopes its
     review to the blocks the comment covers. With no such comment, the agent
     reviews the whole page.
3. The Worker sends `{ pageId, reason }` to `TRIGGER_URL` with the bearer token
   and an `Idempotency-Key` equal to the Notion event ID.
4. The Sarvam `notion_review` trigger starts the Blog Co-Editor. The agent:
   - moves the card from `Needs review` to `In review` before reading it;
   - loads `blog-card-review` and `medium-blog-writer` with `skill_view`;
   - structures and rewrites the in-scope blocks by following
     `medium-blog-writer` without inventing facts or touching code blocks,
     images, embeds or links;
   - saves the edits, re-reads the page to verify them, and posts or updates a
     short comment describing the structural and editorial changes;
   - moves the card to `Done`. On any failure it moves the card to
     `In progress` and comments why.
5. A human reviews the `Done` card and either moves it to `Published` or sends
   it back to `In progress` for another pass.

## Troubleshooting

- **Notion shows webhook deliveries, but the agent never runs.** Check the
  Worker response and logs. `ignored` means the event type is not subscribed;
  `other board` means `DATA_SOURCE_ID` does not match the page's parent data
  source; `401 bad signature` means
  `NOTION_WEBHOOK_VERIFICATION_TOKEN` is wrong.
- **Status triggers never fire.** Confirm the Notion options are exactly
  `In progress` and `Needs review`, and confirm KV has a previous `In progress`
  value for that page. The Worker only fires on a transition it observes; it
  stores the new status when it does not fire, and a 502 from the trigger keeps
  the old KV value.
- **Comment triggers never fire.** The comment must contain the literal phrase
  `[agent review]` (case-insensitive), must not be authored by a bot, and must
  be on the configured "Blog Works" board.
- **`trigger failed` (502).** Verify `TRIGGER_URL` and
  `SARVAM_AGENT_TRIGGER_TOKEN` match the trigger URL and token printed by
  `pnpm run setup`, and that the trigger is still deployed and active.
- **The agent is not editing the card.** Check the Notion app authorization
  printed during `setup`, that `NOTION_TOKEN` has access to the database, and
  that the latest instructions were deployed with
  `pnpm run agent-instruction-update`.
- **The agent ignores the skill rules.** Check that the attached skills are up
  to date in the Sarvam platform and that the trigger's `tool_policy.allow`
  includes `skill_view` (so the attached skills are readable). Session
  transcripts from `agent.session_log` show whether `skill_view` was callable.
- **`pnpm test` fails.** The existing test is the template placeholder
  (`Hello World!`) and has not been updated for the webhook Worker. Treat it as
  a starting point for real webhook tests rather than a working regression
  suite.

## Security notes

- The Worker rejects requests whose `x-notion-signature` does not match the
  HMAC-SHA256 of the raw body.
- Sarvam trigger tokens are printed to the terminal by `pnpm run setup`. Store
  them in a password manager or secret store, and rotate them if they leak.
- The agent's trigger tool policy allows only `notion_*` and `skill_view`, so it
  cannot post or share content outside Notion.