import { getConfig, type ShareConfig } from "./config";
import {
  ShareError,
  deleteShare,
  findShare,
  incrViews,
  insertShare,
  openStore,
  putBlob,
  readBlob,
  type ShareRow,
} from "./db";
import { hashPassword, hashToken, newToken, signUnlock, tokenEqual, verifyPassword, verifyUnlock } from "./auth";
import { newId, validAlias } from "./id";
import { limiter } from "./limiter";
import {
  activeContent,
  contentDisposition,
  defaultExt,
  detectMime,
  inferKind,
  langFromFilename,
  previewable,
  type ShareKind,
} from "./mime";

const UNLOCK_COOKIE_PREFIX = "smn_unlock_";
const UNLOCK_TTL_SECONDS = 2 * 60 * 60;
const LANG_RE = /^[a-z0-9+#._-]{1,24}$/;

const PREVIEW_CSP =
  "sandbox allow-scripts allow-forms allow-modals allow-popups allow-downloads; " +
  "default-src * data: blob: 'unsafe-inline' 'unsafe-eval'; frame-ancestors 'self'";

export interface ShareView {
  id: string;
  kind: ShareKind;
  title: string;
  filename: string;
  mime: string;
  lang: string;
  size: number;
  created_at: number;
  expires_at: number;
  views: number;
  locked: boolean;
  previewable: boolean;
  url: string;
  raw_url: string;
  preview_url: string;
  download_url: string;
  delete_token?: string;
}

function basePath(): string {
  return process.env.SPARROW_BASE_PATH ?? "";
}

/** 生成短链用的对外地址。 */
export function baseUrl(request: Request, config: ShareConfig): string {
  if (config.baseUrl) return config.baseUrl.replace(/\/+$/, "");
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const forwardedHost = request.headers.get("x-forwarded-host");
  const url = new URL(request.url);
  const scheme = forwardedProto?.split(",")[0]?.trim() || url.protocol.replace(":", "") || "http";
  const host = forwardedHost?.split(",")[0]?.trim() || url.host;
  return `${scheme}://${host}${basePath()}`;
}

function view(row: ShareRow, request: Request, config: ShareConfig): ShareView {
  const base = baseUrl(request, config);
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    filename: row.filename,
    mime: row.mime,
    lang: row.lang,
    size: row.size,
    created_at: row.created_at,
    expires_at: row.expires_at,
    views: row.views,
    locked: false,
    previewable: previewable(row.mime),
    url: `${base}/s/${row.id}`,
    raw_url: `${base}/raw/${row.id}`,
    preview_url: `${base}/p/${row.id}`,
    download_url: `${base}/d/${row.id}`,
  };
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

function cookieValue(request: Request, name: string): string {
  const header = request.headers.get("cookie");
  if (!header) return "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return "";
}

function isUnlocked(request: Request, row: ShareRow, config: ShareConfig): boolean {
  if (!row.password_hash) return true;
  const value =
    request.headers.get("x-unlock-token") || cookieValue(request, UNLOCK_COOKIE_PREFIX + row.id);
  if (!value) return false;
  return verifyUnlock(config.secret, value, row.id, row.password_hash);
}

function requireShare(id: string, config: ShareConfig) {
  const store = openStore(config.dataDir);
  const row = findShare(store, id);
  if (!row) throw new ShareError(404, "分享不存在或已过期");
  return { store, row };
}

// ------------------------------------------------------------------ create

export interface ShareCreateInput {
  content: string;
  kind: string;
  title: string;
  filename: string;
  lang: string;
  password: string;
  ttl: number | null;
  alias: string;
  file: File | null;
}

export interface CreateShareOptions {
  skipUploadAuth?: boolean;
}

function authorizedUploader(request: Request, config: ShareConfig): boolean {
  if (!config.uploadToken) return true;
  const token = request.headers.get("x-upload-token") || new URL(request.url).searchParams.get("token") || "";
  return tokenEqual(hashToken(token), hashToken(config.uploadToken));
}

async function parseCreate(request: Request): Promise<ShareCreateInput> {
  const contentType = request.headers.get("content-type") ?? "";
  const mediaType = contentType.split(";")[0].trim().toLowerCase();
  const input: ShareCreateInput = {
    content: "",
    kind: "",
    title: "",
    filename: "",
    lang: "",
    password: "",
    ttl: null,
    alias: "",
    file: null,
  };

  if (mediaType === "multipart/form-data") {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new ShareError(400, "文件过大或表单格式错误");
    }
    input.content = String(form.get("content") ?? "");
    input.kind = String(form.get("kind") ?? "");
    input.title = String(form.get("title") ?? "");
    input.filename = String(form.get("filename") ?? "");
    input.lang = String(form.get("lang") ?? "");
    input.password = String(form.get("password") ?? "");
    input.alias = String(form.get("alias") ?? "");
    const ttl = form.get("ttl");
    if (ttl !== null && ttl !== "") {
      const parsed = Number.parseInt(String(ttl), 10);
      if (!Number.isFinite(parsed)) throw new ShareError(400, "有效期格式错误");
      input.ttl = parsed;
    }
    const file = form.get("file");
    if (file instanceof File && file.size > 0) {
      input.file = file;
      if (file.name) input.filename = file.name;
    }
  } else if (mediaType === "application/json") {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      throw new ShareError(400, "JSON 格式错误");
    }
    input.content = typeof body.content === "string" ? body.content : "";
    input.kind = typeof body.kind === "string" ? body.kind : "";
    input.title = typeof body.title === "string" ? body.title : "";
    input.filename = typeof body.filename === "string" ? body.filename : "";
    input.lang = typeof body.lang === "string" ? body.lang : "";
    input.password = typeof body.password === "string" ? body.password : "";
    input.alias = typeof body.alias === "string" ? body.alias : "";
    if (typeof body.ttl === "number" && Number.isFinite(body.ttl)) input.ttl = Math.trunc(body.ttl);
  } else {
    throw new ShareError(400, "仅支持 multipart/form-data 或 application/json");
  }

  if (!input.file && input.content === "") throw new ShareError(400, "内容不能为空");
  return input;
}

function sanitizeFilename(name: string): string {
  const normalized = name.replace(/\\/g, "/").trim();
  const base = normalized.split("/").pop() ?? "";
  if (base === "." || base === ".." || base === "/") return "";
  return [...base].slice(0, 200).join("");
}

function defaultTitle(filename: string, head: Buffer): string {
  if (filename) return filename;
  for (const line of head.toString("utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const chars = [...trimmed];
    return chars.length > 60 ? `${chars.slice(0, 60).join("")}…` : trimmed;
  }
  return "未命名分享";
}

async function createConfig(request: Request, options: CreateShareOptions): Promise<ShareConfig> {
  const config = await getConfig();
  if (!options.skipUploadAuth && !authorizedUploader(request, config)) {
    throw new ShareError(401, "需要上传令牌");
  }
  return config;
}

async function saveShare(request: Request, config: ShareConfig, input: ShareCreateInput): Promise<ShareView> {
  const filename = sanitizeFilename(input.filename);
  if (input.alias && !validAlias(input.alias)) {
    throw new ShareError(400, "别名只能包含字母、数字、下划线和连字符，长度 3-32");
  }

  let ttl = input.ttl ?? config.defaultTtlSeconds;
  if (ttl < 0 || (ttl > 0 && ttl > config.maxTtlSeconds)) throw new ShareError(400, "有效期超出允许范围");
  if (ttl > 0 && ttl < 60) throw new ShareError(400, "有效期至少 1 分钟");
  if ([...input.password].length > 128) throw new ShareError(400, "访问密码过长");

  let lang = input.lang.trim().toLowerCase();
  if (lang && !LANG_RE.test(lang)) throw new ShareError(400, "语言标识不合法");

  const store = openStore(config.dataDir);
  const source = input.file
    ? input.file.stream()
    : (new Blob([input.content]).stream() as ReadableStream<Uint8Array>);
  const { sha, size, head } = await putBlob(store, source, config.maxUploadBytes);
  if (size === 0) throw new ShareError(400, "内容不能为空");

  const detected = detectMime(head, filename);
  const kind = inferKind(input.kind.trim().toLowerCase(), filename, detected);
  let mime = detected;
  if (kind === "html") mime = "text/html; charset=utf-8";
  else if (kind === "text" || kind === "code" || kind === "markdown") mime = "text/plain; charset=utf-8";
  if (!lang && (kind === "code" || kind === "text")) lang = langFromFilename(filename);

  const passwordHash = input.password ? hashPassword(input.password) : "";
  const { token: deleteToken, hash: deleteTokenHash } = newToken();
  const now = Math.floor(Date.now() / 1000);

  const row: ShareRow = {
    id: "",
    kind,
    title: input.title.trim() || defaultTitle(filename, head),
    filename: kind === "file" && !filename ? "file" : filename,
    mime,
    lang,
    size,
    sha256: sha,
    password_hash: passwordHash,
    expires_at: ttl > 0 ? now + ttl : 0,
    views: 0,
    delete_token_hash: deleteTokenHash,
    created_at: now,
  };

  for (let attempt = 0; attempt < 6; attempt += 1) {
    row.id = input.alias || newId(6);
    try {
      insertShare(store, row);
      return { ...view(row, request, config), delete_token: deleteToken };
    } catch (error) {
      if (error instanceof ShareError && error.status === 409 && !input.alias) continue;
      throw error;
    }
  }
  throw new ShareError(500, "无法分配唯一短链，请重试");
}

export async function createShareFromInput(
  request: Request,
  input: ShareCreateInput,
  options: CreateShareOptions = {},
): Promise<ShareView> {
  const config = await createConfig(request, options);
  return saveShare(request, config, input);
}

export async function createShare(request: Request, options: CreateShareOptions = {}): Promise<ShareView> {
  const config = await createConfig(request, options);
  const input = await parseCreate(request);
  return saveShare(request, config, input);
}

// -------------------------------------------------------------------- read

export async function getShare(request: Request, id: string): Promise<ShareView> {
  const config = await getConfig();
  const { row } = requireShare(id, config);
  const result = view(row, request, config);
  if (!isUnlocked(request, row, config)) {
    return {
      ...result,
      locked: true,
      mime: "",
      lang: "",
      filename: "",
      previewable: false,
    };
  }
  return result;
}

export async function unlockShare(
  request: Request,
  id: string,
  password: string,
): Promise<{ ok: boolean; cookie?: { name: string; value: string; maxAge: number } }> {
  const config = await getConfig();
  const { row } = requireShare(id, config);
  if (!row.password_hash) return { ok: true };

  const key = `${row.id}|${clientIp(request)}`;
  if (!limiter.allow(key)) throw new ShareError(429, "尝试次数过多，请稍后再试");
  if (!verifyPassword(row.password_hash, password)) {
    limiter.fail(key);
    throw new ShareError(401, "密码不正确");
  }
  limiter.reset(key);
  return {
    ok: true,
    cookie: {
      name: UNLOCK_COOKIE_PREFIX + row.id,
      value: signUnlock(config.secret, row.id, row.password_hash, UNLOCK_TTL_SECONDS),
      maxAge: UNLOCK_TTL_SECONDS,
    },
  };
}

export async function removeShare(request: Request, id: string): Promise<{ ok: boolean }> {
  const config = await getConfig();
  const { store, row } = requireShare(id, config);
  const token =
    request.headers.get("x-delete-token") || new URL(request.url).searchParams.get("token") || "";
  if (!token || !tokenEqual(hashToken(token), row.delete_token_hash)) {
    throw new ShareError(403, "删除令牌无效");
  }
  if (!deleteShare(store, row.id)) throw new ShareError(404, "分享不存在或已过期");
  return { ok: true };
}

// ----------------------------------------------------------------- content

export type ContentMode = "raw" | "preview" | "download";

export async function serveShare(request: Request, id: string, mode: ContentMode): Promise<Response> {
  const config = await getConfig();
  const { store, row } = requireShare(id, config);
  if (!isUnlocked(request, row, config)) throw new ShareError(401, "需要访问密码");

  const filename = row.filename || row.id + defaultExt(row.kind, row.lang, row.mime);
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
  });

  if (mode === "raw") {
    headers.set("Content-Type", "text/plain; charset=utf-8");
    headers.set("Content-Disposition", contentDisposition("inline", filename));
  } else if (mode === "preview") {
    headers.set("Content-Type", row.mime || "application/octet-stream");
    headers.set("Content-Disposition", contentDisposition("inline", filename));
    // 第二层隔离：即使直接打开预览地址，载荷也跑在独立的不透明源里。
    if (activeContent(row.mime)) headers.set("Content-Security-Policy", PREVIEW_CSP);
  } else {
    headers.set("Content-Type", row.mime || "application/octet-stream");
    headers.set("Content-Disposition", contentDisposition("attachment", filename));
    if (activeContent(row.mime)) headers.set("Content-Security-Policy", "sandbox");
  }

  incrViews(store, row.id);

  const range = parseRange(request.headers.get("range"), row.size);
  if (range === "invalid") {
    headers.set("Content-Range", `bytes */${row.size}`);
    return new Response(null, { status: 416, headers });
  }

  const head = request.method === "HEAD";
  if (range) {
    const length = range.end - range.start + 1;
    headers.set("Content-Range", `bytes ${range.start}-${range.end}/${row.size}`);
    headers.set("Content-Length", String(length));
    return new Response(head ? null : readBlob(store, row.sha256, range.start, range.end), {
      status: 206,
      headers,
    });
  }

  headers.set("Content-Length", String(row.size));
  return new Response(head ? null : readBlob(store, row.sha256), { status: 200, headers });
}

function parseRange(header: string | null, size: number): { start: number; end: number } | "invalid" | null {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;
  const [, startText, endText] = match;
  if (!startText && !endText) return "invalid";

  let start: number;
  let end: number;
  if (!startText) {
    const suffix = Number.parseInt(endText, 10);
    if (!Number.isFinite(suffix) || suffix <= 0) return "invalid";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number.parseInt(startText, 10);
    end = endText ? Number.parseInt(endText, 10) : size - 1;
    if (!Number.isFinite(start) || !Number.isFinite(end)) return "invalid";
    end = Math.min(end, size - 1);
  }
  if (start > end || start >= size) return "invalid";
  return { start, end };
}
