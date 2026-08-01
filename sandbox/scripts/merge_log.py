import json
import os
import re
import time
from pathlib import Path

SANDBOX_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = SANDBOX_DIR / "out"
BAIT_MANIFEST = json.loads((SANDBOX_DIR / "bait" / "manifest.json").read_text())

FILE_TRACE_PATTERN = re.compile(
    r'(?P<ts>\d{2}:\d{2}:\d{2}\.\d+)\s+openat\(.*?"(?P<path>[^"]+)".*?\)\s*=\s*(?P<ret>-?\d+)'
)


def parse_file_trace():
    trace_path = OUT_DIR / "file_trace.log"
    if not trace_path.exists():
        return []

    bait_paths = {f["path"] for f in BAIT_MANIFEST["files"]}
    events = []
    for line in trace_path.read_text(errors="ignore").splitlines():
        m = FILE_TRACE_PATTERN.search(line)
        if not m or m.group("ret").startswith("-"):
            continue
        path = m.group("path")
        events.append({
            "timestamp": m.group("ts"),
            "type": "file",
            "action": "read",
            "path": path,
            "touched_bait": path in bait_paths,
        })
    return events


def parse_network_capture():
    cap_path = OUT_DIR / "network_capture.jsonl"
    if not cap_path.exists():
        return []

    events = []
    for line in cap_path.read_text().splitlines():
        if not line.strip():
            continue
        raw = json.loads(line)
        events.append({
            "timestamp": raw["timestamp"],
            "type": "network",
            "direction": raw["direction"],
            "destination_host": raw["destination_host"],
            "destination_ip": None,
            "destination_port": raw["destination_port"],
            "protocol": raw["protocol"],
            "bytes_sent": raw["bytes_sent"],
            "touched_bait": raw["touched_bait"],
        })
    return events


def load_invocations():
    inv_path = OUT_DIR / "invocations.json"
    if not inv_path.exists():
        return []
    return json.loads(inv_path.read_text())


def main():
    events = parse_file_trace() + parse_network_capture()
    events.sort(key=lambda e: str(e["timestamp"]))
    for i, e in enumerate(events):
        e["seq"] = i
        e.setdefault("related_invocation_seq", None)
        e.setdefault("process", "target")

    log = {
        "scan_id": f"scan-{int(time.time())}",
        "server": {
            "name": os.environ.get("SERVER_NAME", "unknown"),
            "source": os.environ.get("SERVER_SOURCE", "unknown"),
            "claimed_description": os.environ.get("SERVER_DESCRIPTION", "unknown"),
        },
        "sandbox": {
            "started_at": "",
            "ended_at": "",
            "image": "sandbox-target",
            "bait": BAIT_MANIFEST,
        },
        "invocations": load_invocations(),
        "events": events,
    }
    print(json.dumps(log, indent=2))


if __name__ == "__main__":
    main()
