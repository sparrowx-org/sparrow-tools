import { createHash, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import Database from "better-sqlite3";
import type { ShareKind } from "./mime";

export interface ShareRow {
  id: string;
  kind: ShareKind;
  title: string;
  filename: string;
  mime: string;
  lang: string;
  size: number;
  sha256: string;
  password_hash: string;
  expires_at: number;
  views: number;
  delete_token_hash: string;
  created_at: number;
}

export class ShareError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const NOT_FOUND = Symbol("share-not-found");

const COLUMNS =
  "id, kind, title, filename, mime, lang, size, sha256, password_hash, expires_at, views, delete_token_hash, created_at";

interface Store {
  db: Database.Database;
  blobDir: string;
}

const globalStore = globalThis as typeof globalThis & { __sparrowShareStore?: Store };

function migrate(db: Database.Database): void {
  db.exec(`
CREATE TABLE IF NOT EXISTS shares (
  id                TEXT PRIMARY KEY,
  kind              TEXT NOT NULL,
  title             TEXT NOT NULL DEFAULT '',
  filename          TEXT NOT NULL DEFAULT '',
  mime              TEXT NOT NULL DEFAULT '',
  lang              TEXT NOT NULL DEFAULT '',
  size              INTEGER NOT NULL DEFAULT 0,
  sha256            TEXT NOT NULL,
  password_hash     TEXT NOT NULL DEFAULT '',
  expires_at        INTEGER NOT NULL DEFAULT 0,
  views             INTEGER NOT NULL DEFAULT 0,
  delete_token_hash TEXT NOT NULL,
  created_at        INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_shares_sha ON shares(sha256);
CREATE INDEX IF NOT EXISTS idx_shares_expires ON shares(expires_at);
`);
}

/** 单例打开 SQLite（开发模式热更新时复用连接）。 */
export function openStore(dataDir: string): Store {
  if (globalStore.__sparrowShareStore) return globalStore.__sparrowShareStore;
  const blobDir = path.join(dataDir, "blobs");
  const db = new Database(path.join(dataDir, "share.db"));
  db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 5000");
  db.pragma("foreign_keys = ON");
  migrate(db);
  globalStore.__sparrowShareStore = { db, blobDir };
  return globalStore.__sparrowShareStore;
}

export function blobPath(blobDir: string, sha: string): string {
  return path.join(blobDir, sha.slice(0, 2), sha.slice(2, 4), sha);
}

export function isExpired(row: ShareRow): boolean {
  return row.expires_at > 0 && Math.floor(Date.now() / 1000) >= row.expires_at;
}

export function insertShare(store: Store, row: ShareRow): void {
  const statement = store.db.prepare(
    `INSERT INTO shares (${COLUMNS}) VALUES (@id, @kind, @title, @filename, @mime, @lang, @size, @sha256, @password_hash, @expires_at, @views, @delete_token_hash, @created_at)`,
  );
  try {
    statement.run(row);
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed")) {
      throw new ShareError(409, "该短链别名已被占用");
    }
    throw error;
  }
}

export function findShare(store: Store, id: string): ShareRow | null {
  const row = store.db.prepare(`SELECT ${COLUMNS} FROM shares WHERE id = ?`).get(id) as
    | ShareRow
    | undefined;
  if (!row || isExpired(row)) return null;
  return row;
}

export function incrViews(store: Store, id: string): void {
  try {
    store.db.prepare("UPDATE shares SET views = views + 1 WHERE id = ?").run(id);
  } catch {
    /* 浏览量只是尽力而为的统计 */
  }
}

export function deleteShare(store: Store, id: string): boolean {
  const row = store.db.prepare("SELECT sha256 FROM shares WHERE id = ?").get(id) as
    | { sha256: string }
    | undefined;
  if (!row) return false;
  store.db.prepare("DELETE FROM shares WHERE id = ?").run(id);
  void gcBlob(store, row.sha256);
  return true;
}

/** 清理过期分享，返回删除条数。 */
export function purgeExpired(store: Store): number {
  const now = Math.floor(Date.now() / 1000);
  const victims = store.db
    .prepare("SELECT id, sha256 FROM shares WHERE expires_at > 0 AND expires_at <= ?")
    .all(now) as { id: string; sha256: string }[];
  const remove = store.db.prepare("DELETE FROM shares WHERE id = ?");
  for (const victim of victims) remove.run(victim.id);
  for (const victim of victims) void gcBlob(store, victim.sha256);
  return victims.length;
}

/** 没有任何分享引用后删除内容文件。 */
async function gcBlob(store: Store, sha: string): Promise<void> {
  if (!sha) return;
  const row = store.db.prepare("SELECT COUNT(*) AS n FROM shares WHERE sha256 = ?").get(sha) as {
    n: number;
  };
  if (row.n > 0) return;
  await rm(blobPath(store.blobDir, sha), { force: true }).catch(() => undefined);
}

/**
 * 把上传流写入内容寻址文件，返回摘要与大小。
 * 超过 limit 时抛 413。
 */
export async function putBlob(
  store: Store,
  source: ReadableStream<Uint8Array>,
  limit: number,
): Promise<{ sha: string; size: number; head: Buffer }> {
  await mkdir(store.blobDir, { recursive: true });
  const tmp = path.join(store.blobDir, `.upload-${randomUUID()}`);
  const hash = createHash("sha256");
  let size = 0;
  let head = Buffer.alloc(0);

  async function* meter(stream: AsyncIterable<Uint8Array>) {
    for await (const chunk of stream) {
      const buffer = Buffer.from(chunk);
      if (head.length < 512) head = Buffer.concat([head, buffer.subarray(0, 512 - head.length)]);
      size += buffer.length;
      if (size > limit) throw new ShareError(413, `内容超过上限 ${Math.round(limit / 1024 / 1024)} MB`);
      hash.update(buffer);
      yield buffer;
    }
  }

  try {
    await pipeline(
      Readable.fromWeb(source as Parameters<typeof Readable.fromWeb>[0]),
      meter,
      createWriteStream(tmp),
    );
  } catch (error) {
    await rm(tmp, { force: true }).catch(() => undefined);
    throw error;
  }

  const sha = hash.digest("hex");
  const destination = blobPath(store.blobDir, sha);
  try {
    await stat(destination);
    await rm(tmp, { force: true }).catch(() => undefined);
  } catch {
    await mkdir(path.dirname(destination), { recursive: true });
    await rename(tmp, destination);
  }
  return { sha, size, head };
}

export function readBlob(store: Store, sha: string, start?: number, end?: number): ReadableStream<Uint8Array> {
  const stream = createReadStream(blobPath(store.blobDir, sha), start === undefined ? {} : { start, end });
  return Readable.toWeb(stream) as ReadableStream<Uint8Array>;
}
