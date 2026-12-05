import { readStore, writeStore } from "@/lib/storage";

const KEY = "recent-tools";
const MAX = 6;

export function getRecentTools(): string[] {
  return readStore<string[]>(KEY, []).slice(0, MAX);
}

export function pushRecentTool(id: string) {
  const next = [id, ...getRecentTools().filter((item) => item !== id)].slice(0, MAX);
  writeStore(KEY, next);
  return next;
}
