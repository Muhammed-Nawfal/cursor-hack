"""JSON schema validation for behavior logs and verdicts."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from jsonschema import Draft7Validator, ValidationError

SCHEMAS_DIR = Path(__file__).resolve().parent.parent / "schemas"


def _load_schema(name: str) -> dict[str, Any]:
    path = SCHEMAS_DIR / name
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def _format_errors(errors: list[ValidationError]) -> str:
    lines = []
    for err in errors:
        path = ".".join(str(p) for p in err.absolute_path) or "(root)"
        lines.append(f"  - {path}: {err.message}")
    return "\n".join(lines)


def validate_behavior_log(data: dict[str, Any]) -> None:
    schema = _load_schema("behavior-log.schema.json")
    validator = Draft7Validator(schema)
    errors = sorted(validator.iter_errors(data), key=lambda e: list(e.absolute_path))
    if errors:
        raise ValueError(
            "Behavior log failed schema validation:\n" + _format_errors(errors)
        )


def validate_verdict(data: dict[str, Any]) -> None:
    schema = _load_schema("verdict.schema.json")
    validator = Draft7Validator(schema)
    errors = sorted(validator.iter_errors(data), key=lambda e: list(e.absolute_path))
    if errors:
        raise ValueError(
            "Verdict failed schema validation:\n" + _format_errors(errors)
        )


def validate_evidence_references(
    behavior_log: dict[str, Any], verdict: dict[str, Any]
) -> None:
    """Ensure every cited event_seq exists in the source log."""
    valid_seqs = {event["seq"] for event in behavior_log.get("events", [])}
    bad = []
    for item in verdict.get("evidence", []):
        seq = item.get("event_seq")
        if seq not in valid_seqs:
            bad.append(seq)
    if bad:
        raise ValueError(
            f"Verdict cites event_seq values not in behavior log: {sorted(bad)}"
        )


def load_behavior_log(path: Path) -> dict[str, Any]:
    try:
        with path.open(encoding="utf-8") as f:
            data = json.load(f)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Invalid JSON in {path}: {exc}") from exc
    validate_behavior_log(data)
    return data
