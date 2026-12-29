import type { Tool } from "@modelcontextprotocol/sdk/types.js";

export interface PluginMcpContext {
  request: Request;
}

export interface PluginMcpTool {
  name: string;
  title?: string;
  description: string;
  inputSchema: Tool["inputSchema"];
  annotations?: Tool["annotations"];
  execute(args: Record<string, unknown>, context: PluginMcpContext): Promise<unknown> | unknown;
}

export interface PluginMcpModule {
  tools: PluginMcpTool[];
}

export interface PluginMcpEntry {
  plugin: string;
  load: () => Promise<PluginMcpModule>;
}

export class McpToolError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "McpToolError";
  }
}
