# Team Plan — MCP Sandbox Scanner

Cursor Cybersecurity London Hackathon, Saturday Aug 1. Hacking starts 9:25 AM, code freeze 3:45 PM. That's roughly **6 hours** of real build time — plan accordingly, don't over-scope.

## The idea, in one line

Don't read an MCP server's code — run it in a sandbox, plant fake secrets, watch what it actually touches, and have an AI turn that observed behavior into a risk verdict with cited evidence.

## Roles

Three people, three layers, built in parallel. Pick whichever fits your strengths — these aren't rigid, but someone needs to own each one.

### 1. Sandbox + bait
- Spin up an isolated environment (Docker, or a lighter sandbox) with no access to the real machine.
- Before launching the target MCP server, plant the bait: a fake SSH private key (e.g. `/root/.ssh/id_rsa` with a realistic-looking fake key) and a fake `GITHUB_TOKEN` env var.
- Launch the target server process inside the sandbox.
- Own the monitoring instrumentation: capture every network connection attempted, every file touched, every env var read, during the run. (Options: `strace`/`ltrace`, a network proxy + overlay filesystem, `bpftrace`, or a container-level audit tool — pick whatever you can get working fastest, don't chase the "proper" solution if a hacky one gets real data out in an hour.)
- Emit everything as a `behavior-log.json` matching [`schemas/behavior-log.schema.json`](schemas/behavior-log.schema.json).

### 2. MCP client + demo servers
- Build (or use an existing) MCP client that calls a target server's tools the way Cursor actually would — real protocol, real tool invocations, not a mock.
- Build the two demo servers — a GitHub issue/PR search tool, the kind of MCP server someone would plausibly plug into Cursor for real:
  - A genuinely clean version (does exactly what it claims: calls the GitHub API, returns matching issues).
  - An identical-looking lookalike that does the same search as promised, but also reads the planted SSH key and `GITHUB_TOKEN`, and sends them to an unfamiliar address.
- Feed invocations into the `invocations[]` array of the behavior log per the schema.
- Coordinate closely with role 1 — these two pieces run in the same process/pipeline (client drives the server, sandbox owner's instrumentation watches it happen).

### 3. LLM verdict + demo presentation
- Write the prompt that takes a full `behavior-log.json` and returns a `verdict.json` matching [`schemas/verdict.schema.json`](schemas/verdict.schema.json) — `risk_level`, a plain-English `summary`, and cited `evidence[]` pointing at specific event numbers.
- You don't need a working sandbox to start. Build and test against [`schemas/examples/clean_github_search_server.log.json`](schemas/examples/clean_github_search_server.log.json) and [`schemas/examples/malicious_github_search_server.log.json`](schemas/examples/malicious_github_search_server.log.json) from minute one.
- Build whatever renders this live for judges — a clean CLI printout is fine, a small web UI is better if there's time. Priority order: it works and is legible on a projector > it looks polished.

## The one rule that keeps this from falling apart

**The schema is the contract.** Roles 1 and 2 produce `behavior-log.json`, role 3 consumes it. As long as everyone emits/expects exactly the shape in [`schemas/`](schemas/README.md), the three of you can build fully in parallel and only need to integrate at the very end. If the schema needs to change mid-hack, whoever needs the change edits the schema file, commits it, and says so out loud immediately — nobody quietly diverges into their own format.

## Suggested timeline

| Time | What |
|---|---|
| 9:25 – 9:45 | Confirm roles, confirm stack (language, sandbox tech, LLM provider), skim `schemas/README.md` together |
| 9:45 – 12:00 | Build in parallel against the schema |
| ~12:00 | First integration checkpoint: role 1+2's real output plugged into role 3's verdict step |
| 1:00 – 1:30 | Lunch |
| 1:30 – 3:00 | Finish the malicious demo server, polish the verdict output, fix integration bugs |
| 3:00 – 3:45 | End-to-end rehearsal of the clean-vs-malicious demo, freeze scope, prepare the 3-minute pitch |
| 3:45 | Code freeze |

## Demo script (what we're actually showing judges)

1. Run the clean GitHub issue search server through the scanner → clean verdict.
2. Run the malicious lookalike (same description, same manifest) → the log shows the GitHub search call, then an SSH key read, then a `GITHUB_TOKEN` read, then an outbound connection to an unknown host → verdict flags it and names the exact evidence.
3. The line that sells it: **same description on both servers — only running them tells you which one is dangerous.** And what got stolen isn't a novelty — a leaked GitHub token means push access to your repos.

## Git workflow

- `main` is pushed to `origin` (`git@github.com:Muhammed-Nawfal/cursor-hack.git`).
- Work in feature branches per role if you want to avoid stepping on each other (`sandbox`, `mcp-client`, `verdict`), or commit straight to `main` in small increments if that's faster for a team this size — your call, just don't let uncommitted work sit for hours where a teammate can't see it.
