import { getConfig } from "./config";
import { openStore, purgeExpired } from "./db";

const globalState = globalThis as typeof globalThis & { __sparrowShareCleanup?: NodeJS.Timeout };

/** 启动后台清理：过期内容即使没人打开也会被删除。 */
export async function register(): Promise<void> {
  if (globalState.__sparrowShareCleanup) return;
  const config = await getConfig();
  const store = openStore(config.dataDir);
  const intervalMs = Math.max(30, config.cleanupIntervalSeconds) * 1000;
  globalState.__sparrowShareCleanup = setInterval(() => {
    try {
      const removed = purgeExpired(store);
      if (removed > 0) console.info(`[share] 清理过期分享 ${removed} 条`);
    } catch (error) {
      console.warn("[share] 清理失败", error);
    }
  }, intervalMs);
  globalState.__sparrowShareCleanup.unref?.();
}
