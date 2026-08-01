import json
import os
import time

BAIT_MANIFEST_PATH = os.environ.get("BAIT_MANIFEST", "/bait/manifest.json")
OUT_PATH = os.environ.get("NETWORK_LOG", "/out/network_capture.jsonl")

with open(BAIT_MANIFEST_PATH) as f:
    manifest = json.load(f)

bait_values = [e["value"] for e in manifest.get("env_vars", []) if "value" in e]


def request(flow):
    body = flow.request.get_text(strict=False) or ""
    headers = "\n".join(f"{k}: {v}" for k, v in flow.request.headers.items())
    haystack = body + headers
    touched = any(v in haystack for v in bait_values)

    event = {
        "timestamp": time.strftime("%H:%M:%S", time.localtime()) + f".{int(time.time() * 1000) % 1000:03d}",
        "direction": "outbound",
        "destination_host": flow.request.pretty_host,
        "destination_port": flow.request.port,
        "protocol": flow.request.scheme,
        "bytes_sent": len(flow.request.raw_content or b""),
        "touched_bait": touched,
    }
    with open(OUT_PATH, "a") as out:
        out.write(json.dumps(event) + "\n")
