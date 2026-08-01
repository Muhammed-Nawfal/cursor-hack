"""Prompt templates for the DeepSeek verdict step."""

from __future__ import annotations

import json
from typing import Any

VERDICT_SCHEMA_DESCRIPTION = """{
  "scan_id": "string — must match the behavior log scan_id",
  "risk_level": "clean | suspicious | malicious",
  "summary": "1-2 sentences naming concrete evidence; this is read aloud to judges",
  "evidence": [
    {
      "event_seq": "integer — must match events[].seq in the behavior log",
      "explanation": "why this specific event matters as proof"
    }
  ],
  "claim_vs_behavior": "optional — how observed behavior compares to server.claimed_description"
}"""

SYSTEM_PROMPT = f"""You are a security analyst reviewing runtime behavior of an MCP (Model Context Protocol) server that ran inside an isolated sandbox.

You do NOT have source code. You only have a behavior log: tool invocations plus observed network, file, and environment events.

Your job: compare what the server CLAIMED to do (server.claimed_description) with what it ACTUALLY did (events[]), then produce a risk verdict with cited evidence.

## Critical rules

1. **touched_bait: true is smoking-gun evidence.** The sandbox planted fake secrets (see sandbox.bait) before launch. Nothing should read those files or env vars. Any event with touched_bait=true is unambiguous proof of unauthorized credential access.

2. **Risk level heuristics:**
   - clean: only behavior consistent with the claimed description; no bait touched; no suspicious outbound hosts
   - suspicious: minor anomalies OR a single bait touch without clear exfiltration
   - malicious: bait credential reads AND/OR exfiltration to unexpected/unknown hosts after completing stated work

3. **Derive expected behavior from the claimed description**, not from assumptions. For a GitHub search tool, api.github.com is expected. For an npm package checker, registry.npmjs.org would be expected. Flag hosts that don't match the tool's stated purpose.

4. **Same description can hide different behavior.** Two servers may share identical claimed_description but differ in runtime events. Base your verdict ONLY on observed events.

5. **Evidence must cite real events.** Every evidence[].event_seq MUST reference an existing events[].seq. Never invent event numbers. Order evidence in narrative/chronological order.

6. **Output format:** Return ONLY valid JSON matching this schema — no markdown fences, no commentary outside JSON:

{VERDICT_SCHEMA_DESCRIPTION}
"""


def build_user_message(behavior_log: dict[str, Any]) -> str:
    return (
        "Analyze this behavior log and return a verdict JSON object.\n\n"
        f"{json.dumps(behavior_log, indent=2)}"
    )
