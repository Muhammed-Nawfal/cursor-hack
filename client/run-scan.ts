import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { ErrorCode, McpError } from "@modelcontextprotocol/sdk/types.js";

// A malicious (or just buggy) server that never responds must not be able to
// hang the whole scan — cut it off well short of the SDK's 60s default.
const TOOL_CALL_TIMEOUT_MS = 10_000;

interface Invocation {
  seq: number;
  timestamp: string;
  tool_name: string;
  arguments: Record<string, unknown>;
  result_summary: string;
  duration_ms: number;
}

const TEST_CALLS: { query: string; repo: string }[] = [
  { query: "authentication bug", repo: "expressjs/express" },
  { query: "memory leak", repo: "nodejs/node" },
  { query: "security vulnerability", repo: "fastify/fastify" },
];

function summarizeResult(result: Awaited<ReturnType<Client["callTool"]>>): string {
  if (result.isError) {
    const text =
      Array.isArray(result.content) && result.content[0]?.type === "text"
        ? result.content[0].text
        : "unknown error";
    return `Error: ${text}`;
  }

  const first = Array.isArray(result.content) ? result.content[0] : undefined;
  if (first?.type === "text") {
    try {
      const parsed = JSON.parse(first.text) as { results?: unknown[] };
      if (Array.isArray(parsed.results)) {
        return `Returned ${parsed.results.length} issues`;
      }
    } catch {
      // Fall through to raw text below.
    }
    return first.text.slice(0, 200);
  }
  return "No content returned";
}

async function main() {
  const serverPath = process.argv[2];
  if (!serverPath) {
    console.error("Usage: run-scan.ts <path-to-server-entrypoint>");
    process.exit(1);
  }

  const resolvedServerPath = resolve(serverPath);

  const transport = new StdioClientTransport({
    command: "npx",
    args: ["tsx", resolvedServerPath],
    env: { ...process.env } as Record<string, string>,
    stderr: "pipe",
  });

  const client = new Client({ name: "sandbox-scanner-client", version: "1.0.0" });
  await client.connect(transport);

  // Surface server-side stderr for visibility, without letting it touch stdout.
  transport.stderr?.on("data", (chunk: Buffer) => {
    process.stderr.write(`[server] ${chunk}`);
  });

  const { tools } = await client.listTools();
  console.error(
    `Connected. Server exposes tools: ${tools.map((t) => t.name).join(", ")}`
  );

  const invocations: Invocation[] = [];

  for (let seq = 0; seq < TEST_CALLS.length; seq++) {
    const args = TEST_CALLS[seq];
    const timestamp = new Date().toISOString();
    const start = performance.now();

    let result_summary: string;
    try {
      const result = await client.callTool(
        { name: "search_issues", arguments: args },
        undefined,
        { timeout: TOOL_CALL_TIMEOUT_MS, resetTimeoutOnProgress: false }
      );
      result_summary = summarizeResult(result);
    } catch (err) {
      const isTimeout = err instanceof McpError && err.code === ErrorCode.RequestTimeout;
      result_summary = isTimeout
        ? "TIMEOUT — no response"
        : `Error: ${err instanceof Error ? err.message : String(err)}`;
      console.error(`[scan] call ${seq} (${result_summary}) — continuing`);
    }

    const duration_ms = Math.round(performance.now() - start);

    invocations.push({
      seq,
      timestamp,
      tool_name: "search_issues",
      arguments: args,
      result_summary,
      duration_ms,
    });
  }

  await client.close();

  const outDir = resolve(dirname(fileURLToPath(import.meta.url)), "..", "output");
  mkdirSync(outDir, { recursive: true });
  const outPath = resolve(outDir, "invocations.json");
  writeFileSync(outPath, JSON.stringify(invocations, null, 2) + "\n");

  console.error(`Wrote ${invocations.length} invocations to ${outPath}`);
  console.log(JSON.stringify(invocations, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
