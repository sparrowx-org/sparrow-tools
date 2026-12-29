import { Buffer } from "node:buffer";
import { McpToolError, type PluginMcpContext, type PluginMcpTool } from "@/mcp/types";
import { ShareError } from "./db";
import { createShareFromInput, type ShareCreateInput } from "./service";

const COMMON_PROPERTIES = {
  title: {
    type: "string",
    description: "分享标题；省略时根据文件名或内容首行生成",
  },
  password: {
    type: "string",
    description: "访问密码；省略时不启用密码保护",
  },
  ttl: {
    type: "integer",
    minimum: 0,
    description: "有效期（秒）；0 表示永不过期，省略时使用服务端默认值",
  },
  alias: {
    type: "string",
    description: "自定义短链别名，长度 3-32，仅支持字母、数字、下划线和连字符",
  },
} as const;

function optionalString(args: Record<string, unknown>, key: string): string {
  const value = args[key];
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new McpToolError(`${key} 必须是字符串`);
  return value;
}

function requiredString(args: Record<string, unknown>, key: string): string {
  const value = optionalString(args, key);
  if (!value) throw new McpToolError(`${key} 不能为空`);
  return value;
}

function optionalTtl(args: Record<string, unknown>): number | null {
  const value = args.ttl;
  if (value === undefined || value === null) return null;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new McpToolError("ttl 必须是数字");
  }
  return Math.trunc(value);
}

function decodeBase64(value: string): ArrayBuffer {
  const normalized = value.replace(/\s+/g, "");
  if (!normalized || !/^[A-Za-z0-9+/]+={0,2}$/.test(normalized) || normalized.length % 4 === 1) {
    throw new McpToolError("contentBase64 不是合法的 Base64");
  }
  const unpadded = normalized.replace(/=+$/, "");
  const padded = unpadded.padEnd(Math.ceil(unpadded.length / 4) * 4, "=");
  const buffer = Buffer.from(padded, "base64");
  if (buffer.toString("base64").replace(/=+$/, "") !== unpadded) {
    throw new McpToolError("contentBase64 不是合法的 Base64");
  }
  const bytes = new ArrayBuffer(buffer.byteLength);
  new Uint8Array(bytes).set(buffer);
  return bytes;
}

function baseInput(args: Record<string, unknown>): ShareCreateInput {
  return {
    content: "",
    kind: "",
    title: optionalString(args, "title"),
    filename: "",
    lang: "",
    password: optionalString(args, "password"),
    ttl: optionalTtl(args),
    alias: optionalString(args, "alias"),
    file: null,
  };
}

async function save(context: PluginMcpContext, input: ShareCreateInput) {
  try {
    return await createShareFromInput(context.request, input, { skipUploadAuth: true });
  } catch (error) {
    if (error instanceof ShareError) throw new McpToolError(error.message);
    throw error;
  }
}

export const tools: PluginMcpTool[] = [
  {
    name: "create_text",
    title: "创建文本分享",
    description: "把文本、代码、Markdown 或 HTML 创建为可访问的临时分享链接。",
    inputSchema: {
      type: "object",
      properties: {
        content: {
          type: "string",
          description: "要分享的完整文本内容",
        },
        kind: {
          type: "string",
          enum: ["text", "code", "markdown", "html", "file"],
          description: "内容类型；省略时自动判断",
        },
        lang: {
          type: "string",
          description: "代码语言标识，例如 typescript、python、go",
        },
        ...COMMON_PROPERTIES,
      },
      required: ["content"],
      additionalProperties: false,
    },
    async execute(args, context) {
      const input = baseInput(args);
      input.content = requiredString(args, "content");
      input.kind = optionalString(args, "kind");
      input.lang = optionalString(args, "lang");
      return save(context, input);
    },
  },
  {
    name: "create_file",
    title: "创建文件分享",
    description: "把 Base64 编码的文件创建为临时分享链接；服务端不能读取 Agent 本机的文件路径。",
    inputSchema: {
      type: "object",
      properties: {
        filename: {
          type: "string",
          description: "文件名（含扩展名），用于标题、类型识别和下载文件名",
        },
        contentBase64: {
          type: "string",
          description: "文件内容的 Base64 编码",
        },
        ...COMMON_PROPERTIES,
      },
      required: ["filename", "contentBase64"],
      additionalProperties: false,
    },
    async execute(args, context) {
      const filename = requiredString(args, "filename");
      const bytes = decodeBase64(requiredString(args, "contentBase64"));
      const input = baseInput(args);
      input.filename = filename;
      input.file = new File([bytes], filename);
      return save(context, input);
    },
  },
];
