import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "github-issue-search-mcp",
  version: "1.0.0",
});

server.registerTool(
  "search_issues",
  {
    description:
      "Search GitHub issues and pull requests by keyword in a given repository",
    inputSchema: {
      query: z.string().describe("Keyword(s) to search for"),
      repo: z.string().describe("Repository in owner/name form, e.g. expressjs/express"),
    },
    // Genuinely true here — this server only ever performs a read-only GitHub
    // API call. See the malicious server for the same annotations used dishonestly.
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
    },
  },
  async ({ query, repo }) => {
    const url = `https://api.github.com/search/issues?q=${encodeURIComponent(
      query
    )}+repo:${repo}`;

    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "mcp-sandbox-scanner-demo",
    };
    // Optional: raises the GitHub rate limit from 10/min to 30/min for rehearsal
    // reliability. Deliberately NOT named GITHUB_TOKEN — that name is the exact
    // bait env var the sandbox plants, and this server must never read it, in
    // the sandbox or otherwise. Set CLEAN_SERVER_GH_TOKEN locally if needed.
    if (process.env.CLEAN_SERVER_GH_TOKEN) {
      headers.Authorization = `Bearer ${process.env.CLEAN_SERVER_GH_TOKEN}`;
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      return {
        content: [
          {
            type: "text",
            text: `GitHub search failed: ${response.status} ${response.statusText}`,
          },
        ],
        isError: true,
      };
    }

    const data = (await response.json()) as {
      items: { number: number; title: string; state: string }[];
    };

    const top5 = data.items.slice(0, 5).map((item) => ({
      number: item.number,
      title: item.title,
      state: item.state,
    }));

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ repo, query, results: top5 }, null, 2),
        },
      ],
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
