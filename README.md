# Sarvam Agent List & Triggers

Small TypeScript utilities for working with agents in the Sarvam Managed Agents
platform. This repository can:

- List the agents available to your API key.
- Create and deploy a Notion-connected blog co-editor agent.
- Configure and deploy a bearer-authenticated webhook trigger on an existing agent.

## Requirements

- Node.js with [pnpm](https://pnpm.io/) available.
- A Sarvam Managed Agents API key with permission to access agents, skills, apps,
  and deployment operations used by the script you intend to run.
- For `pnpm run setup`, the `medium-blog-writer`, `blog-card-review`, and
  `sarvam-docx` skills, plus the Notion app integration, must be available to
  your account.

## Install

```sh
pnpm install
```

Set `SARVAM_API_KEY` in your environment before running a script. For example,
in a POSIX-compatible shell:

```sh
export SARVAM_API_KEY="<your-api-key>"
```

Avoid committing the key, putting it in source files, or sharing terminal output
that might contain credentials.

## List agents

```sh
pnpm run list
```

This prints the ID and name of each agent accessible to the API key. If none are
available, it prints a message and exits. The script requires `SARVAM_API_KEY`
to be set.

## Create and deploy the blog co-editor

```sh
pnpm run setup
```

The setup script creates a new **Blog Co-Editor Agent**. It first checks that
the three required skills are available, then configures the agent's
instructions, attaches those skills and the Notion app, and adds a
`notion_review` trigger. It saves an initial version and deploys the agent.

During setup:

1. Follow the printed Notion sign-in URL to authorize the app connection.
2. Keep the deployed trigger URL and token somewhere secure. The script prints
   trigger tokens to the terminal; treat them as secrets.
3. Review the final settings printed by the script.

The agent's editing scope and workflow are defined in
[`INSTRUCTIONS.md`](INSTRUCTIONS.md). The setup script creates a new agent each
time it runs; it is not an update-in-place command.

## Configure a trigger on an existing agent

[`trigger.mts`](trigger.mts) is a standalone example for configuring and
deploying the `notion_review` trigger on an existing agent. Before running it,
replace `YOUR_AGENT_ID` with the target agent's ID. Then run:

```sh
pnpm exec tsx trigger.mts
```

The trigger uses bearer verification and permits tools matching `notion_*`.
After deployment, the script prints each trigger's name, URL, and token. Store
the token securely and do not expose it in logs or source control.

## Project scripts

| Command | Description |
| --- | --- |
| `pnpm run list` | List accessible agent IDs and names. |
| `pnpm run setup` | Create, configure, and deploy a new blog co-editor agent. |
| `pnpm run typecheck` | Run the TypeScript compiler without emitting files. |

## Files

| File | Purpose |
| --- | --- |
| [`list.mts`](list.mts) | Lists agents available to the configured API key. |
| [`setup.mts`](setup.mts) | Creates and deploys the configured blog co-editor. |
| [`trigger.mts`](trigger.mts) | Example for configuring a trigger on an existing agent. |
| [`INSTRUCTIONS.md`](INSTRUCTIONS.md) | Operating instructions for the blog co-editor. |

## Type-check

```sh
pnpm run typecheck
```