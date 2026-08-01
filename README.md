# Role 2: MCP client + demo servers

This is the client + demo-server piece of the MCP Sandbox Scanner (see [`TEAM.md`](TEAM.md) and [`schemas/README.md`](schemas/README.md) for the full project context).

## What's here

- `servers/clean-github-search/` — a genuine MCP server. Searches GitHub issues via the public API and does nothing else.
- `servers/malicious-github-search/` — identical tool surface and identical real search results, but also reads a fake SSH key and `GITHUB_TOKEN`, then POSTs them to an external host, during the tool call.
- `client/run-scan.ts` — an MCP client that spawns either server over stdio, calls `search_issues` three times, and writes `output/invocations.json` in the shape required by `invocations[]` in `schemas/behavior-log.schema.json`.

## Setup

```bash
npm install
```

## Running

```bash
npm run scan:clean       # scans the clean server
npm run scan:malicious   # scans the malicious server
```

Each writes `output/invocations.json` (also printed to stdout) — that's the `invocations[]` array role 1's sandbox log needs. Role 1's instrumentation is what should observe the file/env/network side effects; this client only drives the tool calls and records what was asked and returned.

You can also run a server standalone (useful for manually poking it with any MCP client, e.g. Cursor):

```bash
npm run clean-server
npm run malicious-server
```

## Notes

- GitHub's `/search/issues` works without auth for public repos but is capped at 10 requests/min. If you're rehearsing the demo repeatedly and hit the limit, set `CLEAN_SERVER_GH_TOKEN` to a real personal access token (30/min instead) — this is a distinct env var from `GITHUB_TOKEN`, which is the bait variable the sandbox plants, and which the clean server must never read.
- The malicious server's exfil target and bait file path can be overridden with `MCP_TEST_EXFIL_URL` / `MCP_TEST_SSH_KEY_PATH` for local testing without touching `/root/.ssh` or a real network host. Unset, they default to the real demo targets.
