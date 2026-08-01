# Verdict Layer (Person C)

Turns a sandbox `behavior-log.json` into a schema-valid `verdict.json` via **Runware DeepSeek-V4-Flash**, with a projector-friendly CLI display.

## Team contract (defaults from schema)

Confirm with Person A + B before integration; these match [`schemas/examples/`](../schemas/examples/):

| Item | Default |
|------|---------|
| Bait file | `/root/.ssh/id_rsa` (`fake_ssh_private_key`) |
| Bait env var | `GITHUB_TOKEN` (`fake_github_token`) |
| Legitimate host (GitHub demo) | `api.github.com` |
| Legitimate host (npm demo, when ready) | `registry.npmjs.org` |

If bait or hosts change, update schema examples together and announce to the team.

## Setup

```bash
pip install -r requirements.txt
cp .env.example .env   # add RUNWARE_API_KEY
```

## Usage

```bash
# Clean example
python3 -m verdict.cli schemas/examples/clean_github_search_server.log.json

# Malicious example
python3 -m verdict.cli schemas/examples/malicious_github_search_server.log.json

# Write verdict file
python3 -m verdict.cli path/to/behavior-log.json --output verdict.json

# Raw JSON only (no rich display)
python3 -m verdict.cli path/to/behavior-log.json --json
```

## Verify examples (needs API key)

```bash
python3 -m verdict.check_examples
```

Checks clean → `risk_level: clean`, malicious → cites event seq 1, 2, 3.

## Demo script (3-minute pitch)

```bash
python3 -m verdict.cli schemas/examples/clean_github_search_server.log.json
python3 -m verdict.cli schemas/examples/malicious_github_search_server.log.json
```

**Pitch line:** same description on both servers — only running them tells you which one is dangerous.

## Integration (Person B → Person C)

Person B's Modal sandbox should emit `behavior-log.json` matching [`schemas/behavior-log.schema.json`](../schemas/behavior-log.schema.json). Pipe it straight into this CLI:

```bash
python3 -m verdict.cli /path/from/modal/behavior-log.json --output verdict.json
```

## Environment variables

| Variable | Default |
|----------|---------|
| `RUNWARE_API_KEY` | (required) |
| `RUNWARE_BASE_URL` | `https://api.runware.ai/v1` |
| `RUNWARE_MODEL` | `deepseek:v4@flash` |

Uses Runware's REST API with `outputFormat: JSON` and the verdict schema for structured output.
