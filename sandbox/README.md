# Sandbox + Bait

First-pass scaffold for the sandbox/isolation layer. Untested end-to-end (no Docker/mitmproxy available in the environment this was written in) — treat this as a working starting point to run and debug on your own machine, not a finished pipeline.

## What's here

- `entrypoint.sh` — wraps the target server's launch command in `strace`, capturing file access (`openat`) to `/out/file_trace.log`.
- `Dockerfile.wrap` — takes any base image (`--build-arg BASE_IMAGE=...`), installs `strace`, and installs the mitmproxy CA cert into common trust-store locations (system store, plus `NODE_EXTRA_CA_CERTS`/`SSL_CERT_FILE`/`REQUESTS_CA_BUNDLE` for Node/Python targets that don't use the system store).
- `mitm/canary_addon.py` — mitmproxy addon. Logs every outbound request (host, port, protocol, bytes) to `/out/network_capture.jsonl`, and flags `touched_bait: true` if the literal fake `GITHUB_TOKEN` value shows up anywhere in the request headers/body.
- `scripts/generate_bait.sh` — creates a fake SSH key (`bait/id_rsa`) and a fake `GITHUB_TOKEN`, records both in `bait/manifest.json`.
- `scripts/setup_network.sh` — creates the isolated `sandbox-net` Docker network.
- `scripts/run_scan.sh` — orchestrates everything: bait → network → mitmproxy container → build wrapped target image → run target → merge logs.
- `scripts/merge_log.py` — parses `file_trace.log` + `network_capture.jsonl`, merges with the bait manifest, and emits `out/behavior-log.json` matching [`../schemas/behavior-log.schema.json`](../schemas/behavior-log.schema.json).
- `test-target/` — a throwaway "malicious" Python script (reads the bait SSH key + token, POSTs them over plain HTTP) purely so you can smoke-test the whole pipeline without waiting on the real MCP client/demo servers from the other two roles.

## Prerequisites

- Docker
- `mitmproxy` installed locally (`pip install mitmproxy` or `brew install mitmproxy`) — only needed once, to generate the CA cert on first run.
- Python 3 (for `merge_log.py` and the token-extraction one-liner in `run_scan.sh`).

## Try it (self-test, no dependency on teammates)

```bash
chmod +x sandbox/scripts/*.sh sandbox/entrypoint.sh
docker build -t test-malicious sandbox/test-target
sandbox/scripts/run_scan.sh test-malicious python3 /app.py
cat sandbox/out/behavior-log.json
```

Expect to see: a `file` event for `/root/.ssh/id_rsa` with `touched_bait: true`, and a `network` event to `evil.example.com` with `touched_bait: true` (because the fake token is in the POST body).

## Known gaps / next steps

- `invocations` in the final log is always empty right now — it's meant to be filled by teammate 2's MCP client output. `merge_log.py` will pick up `out/invocations.json` automatically if it exists; agree on that hand-off format with them.
- `server.name` / `server.source` / `server.claimed_description` are read from `SERVER_NAME` / `SERVER_SOURCE` / `SERVER_DESCRIPTION` env vars (default `"unknown"`) — set these when running a real scan.
- The `strace` regex in `merge_log.py` is a first pass — `strace` output formatting can vary; if parsing comes up empty, `cat sandbox/out/file_trace.log` and adjust the regex.
- `Dockerfile.wrap`'s `apt-get`/`apk` branch covers Debian- and Alpine-based images only; if a target image uses something else, `strace` install will silently no-op and file monitoring won't work — check for it.
- Env var *reads* aren't traced directly (unreliable across languages — see the explanation earlier in this project's chat history). Detection instead relies on the fake token showing up in network traffic. If a malicious server reads the token but never sends it anywhere, this won't catch it — that's a real limitation, not just a demo shortcut.
