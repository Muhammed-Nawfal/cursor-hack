# Glassbox — Demo UI

Single-page demo dashboard for rendering scan results (`behavior-log.json` + `verdict.json`). White-mode forensic console with Almarai typography and Coolors palette.

## Quick start

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 — use the bottom bar to switch between **Clean server** and **Malicious lookalike**.

## Demo data

Mock scan pairs live in `public/data/`:

- `clean.behavior-log.json` + `clean.verdict.json`
- `malicious.behavior-log.json` + `malicious.verdict.json`

## Live integration (optional)

Set `VITE_API_URL` to your scan API base URL. The UI will show a **Run live scan** button that POSTs to `/scan`:

```json
{ "serverTarget": "clean" | "malicious" }
```

Expected response:

```json
{
  "behaviorLog": { ... },
  "verdict": { ... }
}
```

Or use **Upload JSON** to load a behavior log + verdict file pair from disk.

## Build

```bash
npm run build
npm run preview
```
