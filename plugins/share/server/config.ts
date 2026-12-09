import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface ShareConfig {
  dataDir: string;
  baseUrl: string;
  uploadToken: string;
  maxUploadBytes: number;
  secret: string;
  cleanupIntervalSeconds: number;
  maxTtlSeconds: number;
  defaultTtlSeconds: number;
}

const DEFAULT_MAX_UPLOAD = 50 * 1024 * 1024; // 50 MiB

function env(key: string, fallback = ""): string {
  return process.env[key] ?? fallback;
}

function envInt(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) ? value : fallback;
}

/** 读取环境变量配置；全部可留空。 */
export function loadConfig(): ShareConfig {
  const maxUploadBytes = envInt("MAX_UPLOAD_BYTES", DEFAULT_MAX_UPLOAD);
  return {
    dataDir: env("DATA_DIR", "data"),
    baseUrl: env("BASE_URL"),
    uploadToken: env("UPLOAD_TOKEN"),
    maxUploadBytes: maxUploadBytes > 0 ? maxUploadBytes : DEFAULT_MAX_UPLOAD,
    secret: env("SECRET"),
    cleanupIntervalSeconds: envInt("CLEANUP_INTERVAL_SECONDS", 600),
    maxTtlSeconds: envInt("MAX_TTL_DAYS", 365) * 24 * 3600,
    defaultTtlSeconds: envInt("DEFAULT_TTL_SECONDS", 86400),
  };
}

let cached: ShareConfig | null = null;

/** 进程内缓存配置，并保证 HMAC 密钥已落盘。 */
export async function getConfig(): Promise<ShareConfig> {
  if (cached) return cached;
  const config = loadConfig();
  await mkdir(config.dataDir, { recursive: true });
  if (!config.secret) {
    const file = path.join(config.dataDir, "secret");
    try {
      const existing = await readFile(file, "utf8");
      if (existing.length >= 32) config.secret = existing;
    } catch {
      /* 首次启动，下面生成 */
    }
    if (!config.secret) {
      config.secret = randomBytes(32).toString("hex");
      await writeFile(file, config.secret, { mode: 0o600 });
    }
  }
  cached = config;
  return config;
}
