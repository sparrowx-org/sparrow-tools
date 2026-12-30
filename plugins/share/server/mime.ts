import path from "node:path";

const EXT_LANG: Record<string, string> = {
  ".go": "go",
  ".mod": "go",
  ".rs": "rust",
  ".py": "python",
  ".pyi": "python",
  ".js": "javascript",
  ".mjs": "javascript",
  ".cjs": "javascript",
  ".jsx": "jsx",
  ".ts": "typescript",
  ".mts": "typescript",
  ".cts": "typescript",
  ".tsx": "tsx",
  ".java": "java",
  ".kt": "kotlin",
  ".kts": "kotlin",
  ".swift": "swift",
  ".c": "c",
  ".h": "c",
  ".cc": "cpp",
  ".cpp": "cpp",
  ".cxx": "cpp",
  ".hpp": "cpp",
  ".cs": "csharp",
  ".php": "php",
  ".rb": "ruby",
  ".pl": "perl",
  ".lua": "lua",
  ".sh": "bash",
  ".bash": "bash",
  ".zsh": "bash",
  ".fish": "fish",
  ".ps1": "powershell",
  ".sql": "sql",
  ".json": "json",
  ".jsonc": "json",
  ".yaml": "yaml",
  ".yml": "yaml",
  ".toml": "toml",
  ".ini": "ini",
  ".cfg": "ini",
  ".conf": "ini",
  ".xml": "xml",
  ".css": "css",
  ".scss": "scss",
  ".less": "less",
  ".vue": "vue",
  ".svelte": "svelte",
  ".dockerfile": "dockerfile",
  ".graphql": "graphql",
  ".proto": "protobuf",
  ".diff": "diff",
  ".patch": "diff",
  ".csv": "csv",
  ".log": "log",
  ".txt": "text",
  ".md": "markdown",
  ".markdown": "markdown",
  ".html": "html",
  ".htm": "html",
  ".svg": "xml",
  ".r": "r",
  ".scala": "scala",
  ".dart": "dart",
  ".ex": "elixir",
  ".exs": "elixir",
  ".erl": "erlang",
  ".hs": "haskell",
  ".zig": "zig",
  ".nim": "nim",
};

const LANG_EXT: Record<string, string> = {
  go: ".go",
  rust: ".rs",
  python: ".py",
  javascript: ".js",
  typescript: ".ts",
  java: ".java",
  kotlin: ".kt",
  swift: ".swift",
  c: ".c",
  cpp: ".cpp",
  csharp: ".cs",
  php: ".php",
  ruby: ".rb",
  bash: ".sh",
  sql: ".sql",
  json: ".json",
  yaml: ".yaml",
  toml: ".toml",
  xml: ".xml",
  css: ".css",
  html: ".html",
  markdown: ".md",
  diff: ".diff",
  text: ".txt",
};

const MIME_EXT: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "application/pdf": ".pdf",
  "application/zip": ".zip",
  "application/gzip": ".gz",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "audio/mpeg": ".mp3",
  "audio/wav": ".wav",
  "audio/ogg": ".ogg",
  "application/wasm": ".wasm",
};

const TEXT_MIME = new Set([
  "application/json",
  "application/xml",
  "application/javascript",
  "application/x-sh",
  "application/x-yaml",
  "application/yaml",
  "application/sql",
  "application/toml",
  "application/x-httpd-php",
]);

function startsWith(head: Buffer, signature: number[], offset = 0): boolean {
  if (head.length < offset + signature.length) return false;
  return signature.every((byte, index) => head[offset + index] === byte);
}

function ascii(head: Buffer, start: number, end: number): string {
  return head.subarray(start, end).toString("latin1");
}

function looksTextual(head: Buffer): boolean {
  for (const byte of head) {
    if (byte === 0) return false;
    if (byte < 9) return false;
    if (byte > 13 && byte < 32) return false;
  }
  return true;
}

/**
 * 根据文件头（必要时结合扩展名）推断 MIME。
 * 没有引入第三方嗅探库：常见二进制格式走魔数，其余按是否像文本兜底。
 */
export function detectMime(head: Buffer, filename: string): string {
  if (startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(head, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (ascii(head, 0, 6) === "GIF87a" || ascii(head, 0, 6) === "GIF89a") return "image/gif";
  if (ascii(head, 0, 4) === "RIFF" && ascii(head, 8, 12) === "WEBP") return "image/webp";
  if (ascii(head, 0, 4) === "RIFF" && ascii(head, 8, 12) === "WAVE") return "audio/wav";
  if (startsWith(head, [0x42, 0x4d])) return "image/bmp";
  if (startsWith(head, [0x00, 0x00, 0x01, 0x00])) return "image/x-icon";
  if (ascii(head, 0, 5) === "%PDF-") return "application/pdf";
  if (startsWith(head, [0x50, 0x4b, 0x03, 0x04])) return "application/zip";
  if (startsWith(head, [0x1f, 0x8b])) return "application/gzip";
  if (startsWith(head, [0x52, 0x61, 0x72, 0x21])) return "application/vnd.rar";
  if (startsWith(head, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) return "application/x-7z-compressed";
  if (startsWith(head, [0x1a, 0x45, 0xdf, 0xa3])) return "video/webm";
  if (ascii(head, 4, 8) === "ftyp") return "video/mp4";
  if (ascii(head, 0, 4) === "OggS") return "audio/ogg";
  if (ascii(head, 0, 3) === "ID3" || startsWith(head, [0xff, 0xfb]) || startsWith(head, [0xff, 0xf3])) {
    return "audio/mpeg";
  }
  if (startsWith(head, [0x00, 0x61, 0x73, 0x6d])) return "application/wasm";
  if (startsWith(head, [0x7f, 0x45, 0x4c, 0x46])) return "application/x-executable";

  const ext = path.extname(filename).toLowerCase();
  const byExt: Record<string, string> = {
    ".svg": "image/svg+xml",
    ".md": "text/markdown",
    ".markdown": "text/markdown",
    ".html": "text/html",
    ".htm": "text/html",
    ".css": "text/css",
    ".csv": "text/csv",
    ".json": "application/json",
    ".xml": "application/xml",
    ".js": "application/javascript",
    ".mjs": "application/javascript",
    ".yaml": "application/yaml",
    ".yml": "application/yaml",
    ".toml": "application/toml",
    ".sql": "application/sql",
    ".wasm": "application/wasm",
  };
  if (byExt[ext]) return byExt[ext];

  if (looksTextual(head)) return "text/plain; charset=utf-8";
  return "application/octet-stream";
}

/** 根据文件名推断前端高亮语言。 */
export function langFromFilename(name: string): string {
  const base = path.basename(name).toLowerCase();
  if (base === "dockerfile" || base.startsWith("dockerfile.")) return "dockerfile";
  if (base === "makefile") return "makefile";
  return EXT_LANG[path.extname(base)] ?? "";
}

export function isTextMime(mime: string): boolean {
  const value = mime.toLowerCase();
  if (value.startsWith("text/")) return true;
  const base = value.split(";")[0].trim();
  if (TEXT_MIME.has(base)) return true;
  return base.endsWith("+json") || base.endsWith("+xml");
}

export type ShareKind = "text" | "code" | "html" | "markdown" | "file";

/** 客户端没指定类型时推断分享类型。 */
export function inferKind(kind: string, filename: string, mime: string): ShareKind {
  if (["text", "code", "html", "markdown", "file"].includes(kind)) return kind as ShareKind;
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".html" || ext === ".htm") return "html";
  if (ext === ".md" || ext === ".markdown") return "markdown";
  if (isTextMime(mime)) {
    const lang = langFromFilename(filename);
    return lang && lang !== "text" ? "code" : "text";
  }
  return "file";
}

/** 前端能否内联预览。 */
export function previewable(mime: string): boolean {
  const value = mime.toLowerCase();
  if (value.startsWith("image/") || value.startsWith("video/") || value.startsWith("audio/")) return true;
  if (value.startsWith("application/pdf")) return true;
  return isTextMime(value);
}

/** 可能执行脚本的内容类型，预览时需要额外隔离。 */
export function activeContent(mime: string): boolean {
  const base = mime.toLowerCase().split(";")[0].trim();
  return ["text/html", "image/svg+xml", "application/xhtml+xml", "text/xml", "application/xml"].includes(base);
}

/** 没有文件名时给下载补一个合理的扩展名。 */
export function defaultExt(kind: ShareKind, lang: string, mime: string): string {
  if (LANG_EXT[lang]) return LANG_EXT[lang];
  if (kind === "html") return ".html";
  if (kind === "markdown") return ".md";
  if (kind === "text" || kind === "code") return ".txt";
  const base = mime.toLowerCase().split(";")[0].trim();
  return MIME_EXT[base] ?? ".txt";
}

/** 生成 Content-Disposition，非 ASCII 文件名走 RFC 5987。 */
export function contentDisposition(type: "inline" | "attachment", filename: string): string {
  const fallback = filename.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(filename);
  return `${type}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}
