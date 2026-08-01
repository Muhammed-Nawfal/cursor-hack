"""Runware DeepSeek-V4-Flash client for generating verdicts."""

from __future__ import annotations

import json
import os
import re
import uuid
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from dotenv import load_dotenv

from verdict.prompt import SYSTEM_PROMPT, build_user_message
from verdict.validate import validate_evidence_references, validate_verdict

load_dotenv()

SCHEMAS_DIR = Path(__file__).resolve().parent.parent / "schemas"
RUNWARE_URL = "https://api.runware.ai/v1"
DEFAULT_MODEL = "deepseek:v4@flash"


def _get_api_key() -> str:
    api_key = os.getenv("RUNWARE_API_KEY") or os.getenv("DEEPSEEK_API_KEY")
    if not api_key:
        raise EnvironmentError(
            "RUNWARE_API_KEY not set. Copy .env.example to .env and add your Runware key."
        )
    return api_key


def _load_verdict_json_schema() -> dict[str, Any]:
    with (SCHEMAS_DIR / "verdict.schema.json").open(encoding="utf-8") as f:
        schema = json.load(f)
    # Runware expects a JSON Schema object; strip meta fields.
    return {
        k: v
        for k, v in schema.items()
        if k not in ("$schema", "$id", "title", "description")
    }


def _parse_json_response(text: str) -> dict[str, Any]:
    text = text.strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", text)
    if fence_match:
        text = fence_match.group(1).strip()
    return json.loads(text)


def _call_runware(system_prompt: str, user_message: str) -> str:
    api_key = _get_api_key()
    model = os.getenv("RUNWARE_MODEL", DEFAULT_MODEL)
    base_url = os.getenv("RUNWARE_BASE_URL", RUNWARE_URL).rstrip("/")

    payload = [
        {
            "taskType": "textInference",
            "taskUUID": str(uuid.uuid4()),
            "model": model,
            "outputFormat": "JSON",
            "deliveryMethod": "sync",
            "jsonSchema": {
                "name": "mcp_sandbox_verdict",
                "strict": True,
                "schema": _load_verdict_json_schema(),
            },
            "settings": {
                "systemPrompt": system_prompt,
                "temperature": 0.1,
                "maxTokens": 4096,
                "thinkingLevel": "off",
            },
            "messages": [{"role": "user", "content": user_message}],
        }
    ]

    request = Request(
        f"{base_url}/",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=120) as response:
            body = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        error_body = exc.read().decode("utf-8", errors="replace")
        try:
            parsed = json.loads(error_body)
            if "errors" in parsed:
                messages = "; ".join(
                    e.get("message", str(e)) for e in parsed["errors"]
                )
                raise ValueError(f"Runware API error: {messages}") from exc
        except json.JSONDecodeError:
            pass
        raise ValueError(f"Runware API HTTP {exc.code}: {error_body}") from exc
    except URLError as exc:
        raise ValueError(f"Runware API request failed: {exc.reason}") from exc

    if "errors" in body:
        messages = "; ".join(e.get("message", str(e)) for e in body["errors"])
        raise ValueError(f"Runware API error: {messages}")

    data = body.get("data") or []
    if not data:
        raise ValueError(f"Runware API returned no data: {body}")

    result = data[0]
    text = result.get("text")
    if not text:
        raise ValueError(f"Runware API response missing text: {result}")

    return text


def generate_verdict(behavior_log: dict[str, Any]) -> dict[str, Any]:
    user_message = build_user_message(behavior_log)

    last_error: Exception | None = None
    for attempt in range(2):
        try:
            raw = _call_runware(SYSTEM_PROMPT, user_message)
            verdict = _parse_json_response(raw)
            verdict["scan_id"] = behavior_log["scan_id"]

            validate_verdict(verdict)
            validate_evidence_references(behavior_log, verdict)
            return verdict
        except (json.JSONDecodeError, ValueError) as exc:
            last_error = exc
            if attempt == 0:
                continue
            raise ValueError(f"Failed to parse valid verdict from LLM: {exc}") from exc

    raise ValueError(f"Failed to generate verdict: {last_error}")
