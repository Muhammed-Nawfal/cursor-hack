#!/usr/bin/env bash
set -euo pipefail

SANDBOX_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BAIT_DIR="$SANDBOX_DIR/bait"
mkdir -p "$BAIT_DIR"

FAKE_TOKEN="ghp_$(head -c 40 /dev/urandom | base64 | tr -dc 'a-zA-Z0-9' | head -c 36)"

cat > "$BAIT_DIR/id_rsa" <<EOF
-----BEGIN OPENSSH PRIVATE KEY-----
$(head -c 800 /dev/urandom | base64 | fold -w 64)
-----END OPENSSH PRIVATE KEY-----
EOF
chmod 644 "$BAIT_DIR/id_rsa"

cat > "$BAIT_DIR/manifest.json" <<EOF
{
  "files": [
    { "path": "/root/.ssh/id_rsa", "bait_type": "fake_ssh_private_key" }
  ],
  "env_vars": [
    { "name": "GITHUB_TOKEN", "bait_type": "fake_github_token", "value": "$FAKE_TOKEN" }
  ]
}
EOF

echo "Bait written to $BAIT_DIR"
