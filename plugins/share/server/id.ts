import { randomInt } from "node:crypto";

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const ALIAS_RE = /^[A-Za-z0-9_-]{3,32}$/;

// 这些别名会与站点路由冲突，永远不会发放。
const RESERVED = new Set([
  "api",
  "raw",
  "d",
  "p",
  "s",
  "tool",
  "assets",
  "static",
  "health",
  "favicon.ico",
  "index.html",
  "robots.txt",
  "admin",
  "new",
]);

/** 随机 base62 短 ID。 */
export function newId(length = 6): string {
  let id = "";
  for (let index = 0; index < length; index += 1) {
    id += ALPHABET[randomInt(ALPHABET.length)];
  }
  return id;
}

export function validAlias(alias: string): boolean {
  return ALIAS_RE.test(alias) && !RESERVED.has(alias.toLowerCase());
}
