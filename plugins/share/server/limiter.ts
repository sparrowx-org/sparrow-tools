const MAX_ATTEMPTS = 10;
const WINDOW_MS = 5 * 60 * 1000;
const MAX_KEYS = 4096;

/** 按「分享 ID + 来源 IP」限制密码尝试次数。 */
class AttemptLimiter {
  private attempts = new Map<string, number[]>();

  allow(key: string): boolean {
    const now = Date.now();
    const kept = (this.attempts.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
    this.attempts.set(key, kept);
    return kept.length < MAX_ATTEMPTS;
  }

  fail(key: string): void {
    const now = Date.now();
    const kept = (this.attempts.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
    kept.push(now);
    this.attempts.set(key, kept);
    if (this.attempts.size > MAX_KEYS) this.attempts.clear();
  }

  reset(key: string): void {
    this.attempts.delete(key);
  }
}

const globalLimiter = globalThis as typeof globalThis & {
  __sparrowShareLimiter?: AttemptLimiter;
};

export const limiter = (globalLimiter.__sparrowShareLimiter ??= new AttemptLimiter());
