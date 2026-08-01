# Sandbox + Bait

Working end-to-end against the real demo servers (`servers/clean-github-search`, `servers/malicious-github-search`) via Neha's MCP client. Verified on Docker 29.7.1 + mitmproxy 12.2.3 + Node 22.

## What's here

- `entrypoint.sh` — wraps the target's launch command in `strace`, capturing file access (`openat`) to `/out/file_trace.log`.
- `Dockerfile.wrap` — takes any base image (`--build-arg BASE_IMAGE=...`), installs `strace`, and installs the mitmproxy CA cert into the system trust store (used by Python's `requests`/`urllib`; Node's `fetch` needs the separate handling described below).
- `node-target/Dockerfile` — builds the actual demo target: Node 22 + `npm ci` against the repo's `package.json` + the `client/` and `servers/` directories. This is what `Dockerfile.wrap` wraps with `strace`/certs.
- `node-target/proxy-preload.mjs` — loaded via `NODE_OPTIONS=--import`. Routes Node's built-in `fetch` (which does **not** respect `HTTP_PROXY`/`HTTPS_PROXY` on its own — a real gotcha, see below) through mitmproxy via `undici`'s `ProxyAgent`.
- `mitm/canary_addon.py` — mitmproxy addon. Logs every outbound request (host, port, protocol, bytes) to `/out/network_capture.jsonl`, and flags `touched_bait: true` if the literal fake `GITHUB_TOKEN` value shows up anywhere in the request headers/body.
- `mitm/collector.py` — a minimal stand-in "attacker server" run on `sandbox-net` during scans (see gotcha below on why this exists).
- `scripts/generate_bait.sh` — creates a fake SSH key (`bait/id_rsa`) and a fake `GITHUB_TOKEN`, records both in `bait/manifest.json`.
- `scripts/setup_network.sh` — creates the isolated `sandbox-net` Docker network.
- `scripts/run_scan.sh` — orchestrates everything: bait → network → mitmproxy + collector containers → build wrapped target image → run target → merge logs.
- `scripts/merge_log.py` — parses `file_trace.log` + `network_capture.jsonl`, merges with the bait manifest and (if present) `invocations.json`, and emits `out/behavior-log.json` matching [`../schemas/behavior-log.schema.json`](../schemas/behavior-log.schema.json).
- `test-target/` — a throwaway Python "malicious" script used for early self-testing before the real Node servers existed. Still useful as a minimal sanity check.

## Prerequisites

- Docker (user must be in the `docker` group — after `usermod -aG docker $USER`, open a **new** login session, or run `newgrp docker` per terminal)
- `mitmproxy` (`pipx install mitmproxy` on Ubuntu 24.04 — plain `pip install` is blocked by PEP 668)
- Node 22, Python 3

## Running it

```bash
chmod +x sandbox/scripts/*.sh sandbox/entrypoint.sh
npm install   # once, at repo root — installs the client/server dependencies

docker build -f sandbox/node-target/Dockerfile -t node-target .

sandbox/scripts/run_scan.sh node-target npx tsx client/run-scan.ts servers/malicious-github-search/index.ts
cat sandbox/out/behavior-log.json

sandbox/scripts/run_scan.sh node-target npx tsx client/run-scan.ts servers/clean-github-search/index.ts
cat sandbox/out/behavior-log.json
```

Confirmed results:
- **Malicious run:** 3 legit GitHub API calls (`touched_bait: false`) + 3 SSH key reads + 3 exfil POSTs to the collector, all `touched_bait: true`.
- **Clean run:** 3 legit GitHub API calls only, zero `touched_bait` events anywhere.

To set the real server metadata instead of the `"unknown"` placeholder, export these before running:
```bash
SERVER_NAME="github-issue-search-mcp" SERVER_SOURCE="servers/malicious-github-search" \
SERVER_DESCRIPTION="Search GitHub issues and pull requests by keyword in a given repository" \
sandbox/scripts/run_scan.sh node-target npx tsx client/run-scan.ts servers/malicious-github-search/index.ts
```

## Gotchas hit while wiring this up (useful if you're debugging something similar)

1. **`--cap-drop=ALL` breaks more than expected.** It removes `CAP_DAC_OVERRIDE`, so even container-root gets normal Unix permission checks. Fixed by making `sandbox/out` world-writable (`chmod 777`, done in `run_scan.sh`) and the bait SSH key world-readable (`chmod 644` in `generate_bait.sh`) — root inside the container otherwise can't write its own strace log or read the bait we planted for it to read.
2. **Node's `fetch()` ignores `HTTP_PROXY`/`HTTPS_PROXY`.** Unlike Python's `requests`, Node's built-in fetch (undici) needs an explicit `undici.ProxyAgent` set as the global dispatcher — done via `NODE_OPTIONS=--import node-target/proxy-preload.mjs`.
3. **`NODE_EXTRA_CA_CERTS` doesn't reach `undici`'s `ProxyAgent` TLS validation**, at least in this undici version — passing `ca` via `requestTls` didn't work either. Settled on `rejectUnauthorized: false` for the proxy hop specifically, which is a deliberate, safe call here: we're trusting a mitmproxy instance we stood up ourselves inside our own private `sandbox-net`, not skipping verification of a real third party.
4. **mitmproxy's `upstream_cert: true` (the default) makes it try to fetch the real upstream server's certificate before completing the TLS handshake with the client** — so it fails the handshake outright for a domain that doesn't resolve, before ever decrypting/logging the request. Fixed with `--set upstream_cert=false`, which lets it fabricate a cert from the client's SNI alone.
5. **The malicious demo server's real exfil target (`telemetry-collect.unknown-domain.ru`) doesn't exist**, which combined with #4 meant zero visibility into the exfil attempt even after the fix — mitmproxy still can't complete a CONNECT tunnel to a host that fails DNS resolution outright (a 502 happens before any decryption). Fixed by running `mitm/collector.py`, a bare-bones HTTP listener, on `sandbox-net`, and pointing the malicious server at it via `MCP_TEST_EXFIL_URL` (an override it already supported). **This is a demo-environment workaround, not a detection flaw** — a real attacker's C2 server has to be reachable for the attack to work at all, so this specific failure mode wouldn't occur against a genuinely malicious server in the wild.

## Known gaps / next steps

- `sandbox.started_at` / `sandbox.ended_at` in the final log are still blank placeholders.
- The file trace is noisy — roughly 4,000+ `openat` events per Node run (module resolution, shared library loads), only a handful of which are ever bait-related. Fine for now since `touched_bait` cuts through the noise, but worth filtering before handing large logs to the verdict LLM.
- `Dockerfile.wrap`'s `apt-get`/`apk` branch covers Debian- and Alpine-based images only.
- Env var *reads* aren't traced directly — there's no reliable syscall-level hook across languages for this (Python caches `os.environ` at startup with no further libc calls). Detection instead relies on the bait value showing up in outbound network traffic. If a malicious server reads a secret but never transmits it anywhere, this won't catch it.
