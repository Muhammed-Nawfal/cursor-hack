"""CLI entry point: behavior-log.json → verdict + demo display."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from rich.console import Console

from verdict.llm import generate_verdict
from verdict.render import render_verdict
from verdict.validate import load_behavior_log


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="MCP Sandbox Scanner — generate an LLM verdict from a behavior log."
    )
    parser.add_argument(
        "behavior_log",
        type=Path,
        help="Path to behavior-log.json",
    )
    parser.add_argument(
        "--output", "-o",
        type=Path,
        help="Write verdict.json to this path",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Print raw verdict JSON to stdout (skip rich display)",
    )
    parser.add_argument(
        "--no-color",
        action="store_true",
        help="Disable colored terminal output",
    )
    args = parser.parse_args(argv)

    console = Console(no_color=args.no_color)
    err_console = Console(no_color=args.no_color, stderr=True)

    try:
        behavior_log = load_behavior_log(args.behavior_log)
    except (ValueError, OSError) as exc:
        err_console.print(f"[red]Error loading behavior log:[/red] {exc}")
        return 1

    try:
        verdict = generate_verdict(behavior_log)
    except EnvironmentError as exc:
        err_console.print(f"[red]{exc}[/red]")
        return 1
    except ValueError as exc:
        err_console.print(f"[red]Verdict generation failed:[/red] {exc}")
        return 1

    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        with args.output.open("w", encoding="utf-8") as f:
            json.dump(verdict, f, indent=2)
            f.write("\n")

    if args.json:
        print(json.dumps(verdict, indent=2))
    else:
        render_verdict(behavior_log, verdict, no_color=args.no_color)

    if args.output and not args.json:
        console.print(f"[dim]Wrote {args.output}[/dim]")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
