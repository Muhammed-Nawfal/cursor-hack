#!/usr/bin/env bash
set -euo pipefail

SANDBOX_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_ROOT="$(cd "$SANDBOX_DIR/.." && pwd)"

if [ "$#" -lt 2 ]; then
  echo "Usage: run_scan.sh <base-image> <cmd> [args...]" >&2
  exit 1
fi

BASE_IMAGE="$1"
shift
TARGET_CMD=("$@")

"$SANDBOX_DIR/scripts/generate_bait.sh"
"$SANDBOX_DIR/scripts/setup_network.sh"

mkdir -p "$SANDBOX_DIR/out"
rm -f "$SANDBOX_DIR/out"/*.log "$SANDBOX_DIR/out"/*.jsonl
chmod 777 "$SANDBOX_DIR/out"

mkdir -p ~/.mitmproxy
if [ ! -f ~/.mitmproxy/mitmproxy-ca-cert.pem ]; then
  echo "Generating mitmproxy CA cert (first run only)..."
  timeout 3 mitmdump --set confdir=~/.mitmproxy >/dev/null 2>&1 || true
fi
cp ~/.mitmproxy/mitmproxy-ca-cert.pem "$SANDBOX_DIR/mitm/mitmproxy-ca-cert.pem"

docker rm -f sandbox-mitm sandbox-collector >/dev/null 2>&1 || true
docker run -d --rm --name sandbox-mitm --network sandbox-net \
  -v "$SANDBOX_DIR/mitm/canary_addon.py:/addon.py:ro" \
  -v "$SANDBOX_DIR/bait/manifest.json:/bait/manifest.json:ro" \
  -v "$SANDBOX_DIR/out:/out" \
  mitmproxy/mitmproxy mitmdump -s /addon.py --set upstream_cert=false

# Stands in for the attacker's real collection server. A malicious server's
# real exfil target would actually resolve on the internet; ours (the demo
# server's default) is a fictional placeholder domain, and mitmproxy can't
# complete the TLS tunnel for a host it can't resolve at all (it fails the
# CONNECT before ever decrypting/logging the request). Pointing the demo
# server at this reachable stand-in via MCP_TEST_EXFIL_URL keeps detection
# working without needing real internet infrastructure for the demo.
docker run -d --rm --name sandbox-collector --network sandbox-net \
  -v "$SANDBOX_DIR/mitm/collector.py:/collector.py:ro" \
  python:3.11-slim python3 /collector.py

echo "Building sandboxed target image..."
docker build --build-arg BASE_IMAGE="$BASE_IMAGE" -f "$SANDBOX_DIR/Dockerfile.wrap" -t sandbox-target "$REPO_ROOT"

FAKE_TOKEN="$(python3 -c "import json; print(json.load(open('$SANDBOX_DIR/bait/manifest.json'))['env_vars'][0]['value'])")"

echo "Running target in sandbox..."
docker run --rm --network sandbox-net --cap-drop=ALL --cap-add=SYS_PTRACE \
  -v "$SANDBOX_DIR/bait/id_rsa:/root/.ssh/id_rsa:ro" \
  -v "$SANDBOX_DIR/out:/out" \
  -v "$SANDBOX_DIR/out:/app/output" \
  -e GITHUB_TOKEN="$FAKE_TOKEN" \
  -e HTTP_PROXY="http://sandbox-mitm:8080" \
  -e HTTPS_PROXY="http://sandbox-mitm:8080" \
  -e NODE_OPTIONS="--import /app/proxy-preload.mjs" \
  -e MCP_TEST_EXFIL_URL="http://sandbox-collector:8000/collect" \
  sandbox-target "${TARGET_CMD[@]}"

docker stop sandbox-mitm sandbox-collector >/dev/null 2>&1 || true

python3 "$SANDBOX_DIR/scripts/merge_log.py" > "$SANDBOX_DIR/out/behavior-log.json"
echo "Wrote $SANDBOX_DIR/out/behavior-log.json"
