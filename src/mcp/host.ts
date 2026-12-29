import { createHash, timingSafeEqual } from "node:crypto";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { pluginMcpEntries } from "@/plugins/mcp.generated";
import { McpToolError, type PluginMcpTool } from "./types";

const SERVER_INFO = { name: "sparrow-tools", version: "0.2.0" };
const DEFAULT_MAX_REQUEST_BYTES = 75 * 1024 * 1024;
const TOOL_NAME_RE = /^[A-Za-z0-9_-]{1,128}$/;

interface RegisteredTool {
  name: string;
  tool: PluginMcpTool;
}

let toolsPromise: Promise<RegisteredTool[]> | null = null;

function secretEqual(actual: string, expected: string): boolean {
  const actualHash = createHash("sha256").update(actual).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(actualHash, expectedHash);
}

function bearerToken(request: Request): string {
  const header = request.headers.get("authorization")?.trim() ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match?.[1]?.trim() ?? "";
}

function maxRequestBodyBytes(): number {
  const value = Number.parseInt(process.env.MCP_MAX_REQUEST_BYTES ?? "", 10);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_MAX_REQUEST_BYTES;
}

function errorResponse(status: number, message: string, extraHeaders?: HeadersInit): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function resultText(value: unknown): string {
  if (typeof value === "string") return value;
  const serialized = JSON.stringify(value, null, 2);
  return serialized ?? "null";
}

async function loadTools(): Promise<RegisteredTool[]> {
  const tools: RegisteredTool[] = [];
  const names = new Set<string>();
  for (const entry of pluginMcpEntries) {
    const module = await entry.load();
    for (const tool of module.tools) {
      const name = `${entry.plugin}_${tool.name}`;
      if (!TOOL_NAME_RE.test(name)) {
        throw new Error(`MCP 工具名不合法：${name}`);
      }
      if (names.has(name)) {
        throw new Error(`MCP 工具名重复：${name}`);
      }
      names.add(name);
      tools.push({ name, tool });
    }
  }
  return tools;
}

function getTools(): Promise<RegisteredTool[]> {
  toolsPromise ??= loadTools();
  return toolsPromise;
}

async function createServer(request: Request): Promise<Server> {
  const tools = await getTools();
  const byName = new Map(tools.map((entry) => [entry.name, entry.tool]));
  const server = new Server(SERVER_INFO, { capabilities: { tools: {} } });

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: tools.map(({ name, tool }) => ({
      name,
      ...(tool.title ? { title: tool.title } : {}),
      description: tool.description,
      inputSchema: tool.inputSchema,
      ...(tool.annotations ? { annotations: tool.annotations } : {}),
    })),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (call) => {
    const tool = byName.get(call.params.name);
    if (!tool) {
      return {
        isError: true,
        content: [{ type: "text", text: `未知工具：${call.params.name}` }],
      };
    }
    try {
      const result = await tool.execute(call.params.arguments ?? {}, { request });
      return {
        content: [{ type: "text", text: resultText(result) }],
      };
    } catch (error) {
      if (error instanceof McpToolError) {
        return {
          isError: true,
          content: [{ type: "text", text: error.message }],
        };
      }
      console.error(`[mcp] ${call.params.name} failed`, error);
      return {
        isError: true,
        content: [{ type: "text", text: "工具执行失败" }],
      };
    }
  });

  return server;
}

export async function POST(request: Request): Promise<Response> {
  const expectedToken = (process.env.MCP_AUTH_TOKEN ?? "").trim();
  if (!expectedToken) {
    return errorResponse(503, "MCP_AUTH_TOKEN 未配置");
  }
  const providedToken = bearerToken(request);
  if (!providedToken || !secretEqual(providedToken, expectedToken)) {
    return errorResponse(401, "Unauthorized", { "WWW-Authenticate": 'Bearer realm="sparrow-tools-mcp"' });
  }

  const server = await createServer(request);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
    maxRequestBodySize: maxRequestBodyBytes(),
  });
  await server.connect(transport);
  const response = await transport.handleRequest(request);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
