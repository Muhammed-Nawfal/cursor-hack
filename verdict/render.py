"""Projector-friendly terminal rendering for verdicts."""

from __future__ import annotations

from typing import Any

from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.text import Text

RISK_STYLES = {
    "clean": ("bold green", "CLEAN"),
    "suspicious": ("bold yellow", "SUSPICIOUS"),
    "malicious": ("bold red", "MALICIOUS"),
}


def _event_snippet(event: dict[str, Any]) -> str:
    if event.get("type") == "network":
        host = event.get("destination_host", "?")
        direction = event.get("direction", "outbound")
        return f"network {direction} → {host}"
    if event.get("type") == "file":
        action = event.get("action", "access")
        path = event.get("path", "?")
        return f"file {action} {path}"
    if event.get("type") == "env":
        action = event.get("action", "read")
        name = event.get("name", "?")
        return f"env {action} {name}"
    return event.get("type", "unknown")


def render_verdict(
    behavior_log: dict[str, Any],
    verdict: dict[str, Any],
    *,
    console: Console | None = None,
    no_color: bool = False,
) -> None:
    console = console or Console(no_color=no_color, force_terminal=not no_color)
    events_by_seq = {e["seq"]: e for e in behavior_log.get("events", [])}

    server = behavior_log.get("server", {})
    risk_level = verdict.get("risk_level", "unknown")
    style, label = RISK_STYLES.get(risk_level, ("bold white", risk_level.upper()))

    console.print()
    console.print(Panel.fit(
        Text(label, style=style),
        title="MCP Sandbox Scanner — Verdict",
        border_style=style.split()[1] if " " in style else "white",
    ))
    console.print()

    console.print(f"[bold]Server:[/bold] {server.get('name', 'unknown')}")
    console.print(f"[bold]Scan ID:[/bold] {verdict.get('scan_id', '')}")
    console.print()
    console.print("[bold]Claimed description:[/bold]")
    console.print(f"  {server.get('claimed_description', '(none)')}")
    console.print()

    console.print("[bold]Summary[/bold]")
    console.print(Panel(verdict.get("summary", ""), border_style="dim"))
    console.print()

    claim_vs = verdict.get("claim_vs_behavior")
    if claim_vs:
        console.print("[bold]Claim vs. observed behavior[/bold]")
        console.print(Panel(claim_vs, border_style="dim"))
        console.print()

    table = Table(title="Evidence trail", show_header=True, header_style="bold")
    table.add_column("#", style="cyan", width=4)
    table.add_column("Event", width=36)
    table.add_column("Why it matters", ratio=2)

    for item in verdict.get("evidence", []):
        seq = item.get("event_seq")
        event = events_by_seq.get(seq, {})
        snippet = _event_snippet(event) if event else "(event not found)"
        explanation = item.get("explanation", "")

        row_style = None
        if event.get("touched_bait"):
            row_style = "bold red"
            snippet = f"[red]{snippet} [BAIT][/red]"

        table.add_row(str(seq), snippet, explanation, style=row_style)

    console.print(table)
    console.print()
