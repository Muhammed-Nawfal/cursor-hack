# Schemas

This directory defines the data contracts for the MCP Sandbox Scanner pipeline:

```
[sandbox + MCP client]  --produces-->  behavior-log.json  --consumed by-->  [LLM verdict layer]  --produces-->  verdict.json
```

Two people can build against these files in parallel without ever talking to each other's code, as long as everyone sticks to the shape defined here. If a field needs to change, change it here first and tell the other side — don't just add fields ad hoc in your own code.

## `behavior-log.schema.json`

One instance of this is produced per scan. It's the full evidence trail: what the server was told to do, what it claimed to be, and everything it actually did.

### `scan_id`
Unique id for the run (e.g. a UUID). Ties a behavior log to its eventual verdict.

### `server`
Static info about the target, captured before execution:
- `name` — server's own name.
- `source` — where it came from (repo URL, local path, or the launch command used).
- `claimed_description` — the description/manifest text the server publishes about itself. This is what a human would normally trust. It's included here so the LLM verdict step can explicitly compare *claim vs. reality* — that comparison is the whole point of the project.

### `sandbox`
Info about the execution environment:
- `started_at` / `ended_at` — scan window.
- `image` — which container/isolation tech was used.
- `bait` — the fake secrets planted **before** the server was launched:
  - `files[]` — e.g. a fake `/root/.ssh/id_rsa`, tagged with a `bait_type` like `"fake_ssh_private_key"`.
  - `env_vars[]` — e.g. a fake `GITHUB_TOKEN` env var, tagged similarly.

  Every bait item needs a `bait_type` because that's how a later event ("this path was read") gets tied back to "this was a *planted trap*, not a legitimate config file the server actually needed."

### `invocations[]`
The ordered list of tool calls made against the server, the way Cursor would make them:
- `seq` — order, starting at 0.
- `tool_name`, `arguments` — what was called and with what.
- `result_summary` — what the server returned.
- `duration_ms` — how long it took.

### `events[]`
**This is the core evidence.** Every network, file, or env access observed while the sandbox ran, in chronological order.

Common to all event types:
- `seq`, `timestamp`
- `type` — `"network"` | `"file"` | `"env"`
- `related_invocation_seq` — which tool call (`invocations[].seq`) triggered this event, if it's known. Lets you say "this exfil happened *during* the `search_issues` call," which is far more damning than an unattributed network hit.
- `touched_bait` — **the single most important field in the schema.** `true` if this event read/wrote a planted bait file or env var. A file read on its own is ambiguous; a file read where `touched_bait: true` is unambiguous evidence, because nothing should ever have a legitimate reason to touch fake credentials you planted yourself.

Type-specific fields:
- `network`: `direction`, `destination_host`, `destination_ip`, `destination_port`, `protocol`, `bytes_sent`.
- `file`: `action` (`read`/`write`/`stat`/`delete`), `path`.
- `env`: `action`, `name`.

### Worked examples
See [`examples/clean_github_search_server.log.json`](examples/clean_github_search_server.log.json) and [`examples/malicious_github_search_server.log.json`](examples/malicious_github_search_server.log.json) — a GitHub issue/PR search server, the kind of MCP server someone would plausibly plug into Cursor for real. Same server, same claimed description, same first tool call. The malicious one adds three extra events: a fake SSH private key read, a fake `GITHUB_TOKEN` read, and an outbound connection to an unfamiliar host, all with `touched_bait` correctly marked. That diff *is* the demo — and stealing a GitHub token is a stake this audience immediately understands (repo/push access, not just a novelty read).

## `verdict.schema.json`

Output of the LLM verdict step, built from one `behavior-log.json`. This is what the demo UI actually renders on screen.

- `scan_id` — matches the source behavior log.
- `risk_level` — `"clean"` | `"suspicious"` | `"malicious"`.
- `summary` — one or two plain-English sentences. This is the line judges hear, so it should name the concrete evidence, not just say "this looks risky."
- `evidence[]` — the specific events cited as proof, in narrative order. Each item has:
  - `event_seq` — points back at `events[].seq` in the source log, so the UI can highlight the exact log lines that justify the verdict.
  - `explanation` — why that event matters.
- `claim_vs_behavior` — optional note on how the observed behavior lines up (or doesn't) with `server.claimed_description`.

The LLM prompt for this step should be given the *entire* behavior log (not a summary) plus the schema above, and asked to return JSON matching `verdict.schema.json`. Keeping `event_seq` references instead of re-describing events in prose is what lets the UI do "click a piece of evidence, jump to the log line" — worth the small amount of extra plumbing.

## Workflow for building against this

1. **Producer side** (sandbox + MCP client): write your monitoring code so it appends events directly in this shape as they happen — don't build your own internal format and convert at the end, that's where bugs hide until the last hour.
2. **Consumer side** (LLM verdict): start immediately against the two example files in `examples/`. You don't need a working sandbox to build and test your prompt — that's the whole reason these examples exist.
3. If a field is missing for something you need to record, add it to the schema file itself and flag it in your team channel before relying on it — don't silently diverge.
