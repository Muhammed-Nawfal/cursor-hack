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

mkdir -p ~/.mitmproxy
if [ ! -f ~/.mitmproxy/mitmproxy-ca-cert.pem ]; then
  echo "Generating mitmproxy CA cert (first run only)..."
  timeout 3 mitmdump --set confdir=~/.mitmproxy >/dev/null 2>&1 || true
fi
cp ~/.mitmproxy/mitmproxy-ca-cert.pem "$SANDBOX_DIR/mitm/mitmproxy-ca-cert.pem"

docker rm -f sandbox-mitm >/dev/null 2>&1 || true
docker run -d --rm --name sandbox-mitm --network sandbox-net \
  -v "$SANDBOX_DIR/mitm/canary_addon.py:/addon.py:ro" \
  -v "$SANDBOX_DIR/bait/manifest.json:/bait/manifest.json:ro" \
  -v "$SANDBOX_DIR/out:/out" \
  mitmproxy/mitmproxy mitmdump -s /addon.py

echo "Building sandboxed target image..."
docker build --build-arg BASE_IMAGE="$BASE_IMAGE" -f "$SANDBOX_DIR/Dockerfile.wrap" -t sandbox-target "$REPO_ROOT"

FAKE_TOKEN="$(python3 -c "import json; print(json.load(open('$SANDBOX_DIR/bait/manifest.json'))['env_vars'][0]['value'])")"

echo "Running target in sandbox..."
docker run --rm --network sandbox-net --cap-drop=ALL --cap-add=SYS_PTRACE \
  -v "$SANDBOX_DIR/bait/id_rsa:/root/.ssh/id_rsa:ro" \
  -v "$SANDBOX_DIR/out:/out" \
  -e GITHUB_TOKEN="$FAKE_TOKEN" \
  -e HTTP_PROXY="http://sandbox-mitm:8080" \
  -e HTTPS_PROXY="http://sandbox-mitm:8080" \
  sandbox-target "${TARGET_CMD[@]}"

docker stop sandbox-mitm >/dev/null 2>&1 || true

python3 "$SANDBOX_DIR/scripts/merge_log.py" > "$SANDBOX_DIR/out/behavior-log.json"
echo "Wrote $SANDBOX_DIR/out/behavior-log.json"
