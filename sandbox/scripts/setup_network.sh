#!/usr/bin/env bash
set -euo pipefail

docker network inspect sandbox-net >/dev/null 2>&1 || docker network create sandbox-net
