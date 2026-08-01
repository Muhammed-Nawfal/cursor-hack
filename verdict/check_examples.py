#!/usr/bin/env python3
"""Verify verdict output against example behavior logs. Requires RUNWARE_API_KEY."""

from __future__ import annotations

import os
import sys
from pathlib import Path

from verdict.llm import generate_verdict
from verdict.validate import load_behavior_log

ROOT = Path(__file__).resolve().parent.parent
CLEAN = ROOT / "schemas/examples/clean_github_search_server.log.json"
MALICIOUS = ROOT / "schemas/examples/malicious_github_search_server.log.json"


def check_clean(verdict: dict) -> list[str]:
    errors = []
    if verdict["risk_level"] != "clean":
        errors.append(f"expected risk_level=clean, got {verdict['risk_level']!r}")
    bait_evidence = [
        e for e in verdict.get("evidence", [])
        if e.get("event_seq") in (1, 2)  # bait events in malicious; none in clean
    ]
    if bait_evidence:
        errors.append("clean verdict should not cite bait events 1 or 2")
    return errors


def check_malicious(verdict: dict) -> list[str]:
    errors = []
    if verdict["risk_level"] not in ("malicious", "suspicious"):
        errors.append(f"expected malicious/suspicious, got {verdict['risk_level']!r}")
    cited = {e["event_seq"] for e in verdict.get("evidence", [])}
    for required in (1, 2, 3):
        if required not in cited:
            errors.append(f"missing evidence citation for event_seq {required}")
    summary = verdict.get("summary", "").lower()
    if "github_token" not in summary and "token" not in summary:
        errors.append("summary should mention token theft")
    if "ssh" not in summary and "id_rsa" not in summary:
        errors.append("summary should mention SSH key read")
    return errors


def main() -> int:
    api_key = os.getenv("RUNWARE_API_KEY") or os.getenv("DEEPSEEK_API_KEY")
    if not api_key:
        print("SKIP: RUNWARE_API_KEY not set — copy .env.example to .env", file=sys.stderr)
        return 0

    all_errors: list[str] = []

    print("Testing clean example...")
    clean_log = load_behavior_log(CLEAN)
    clean_verdict = generate_verdict(clean_log)
    print(f"  risk_level={clean_verdict['risk_level']}")
    all_errors.extend(f"clean: {e}" for e in check_clean(clean_verdict))

    print("Testing malicious example...")
    mal_log = load_behavior_log(MALICIOUS)
    mal_verdict = generate_verdict(mal_log)
    print(f"  risk_level={mal_verdict['risk_level']}")
    cited = [e["event_seq"] for e in mal_verdict.get("evidence", [])]
    print(f"  evidence event_seqs={cited}")
    all_errors.extend(f"malicious: {e}" for e in check_malicious(mal_verdict))

    if all_errors:
        print("\nFAILED:")
        for err in all_errors:
            print(f"  - {err}")
        return 1

    print("\nPASSED: both examples meet success criteria")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
