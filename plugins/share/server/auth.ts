import {
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 32;

/** 访问密码哈希：scrypt + 随机盐，格式 `scrypt$salt$hash`。 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `scrypt$${salt.toString("base64url")}$${derived.toString("base64url")}`;
}

export function verifyPassword(hash: string, password: string): boolean {
  if (!hash) return true;
  const [scheme, saltPart, hashPart] = hash.split("$");
  if (scheme !== "scrypt" || !saltPart || !hashPart) return false;
  const expected = Buffer.from(hashPart, "base64url");
  const derived = scryptSync(password, Buffer.from(saltPart, "base64url"), expected.length, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return timingSafeEqual(expected, derived);
}

/** 生成不透明令牌，只持久化它的 sha256。 */
export function newToken(): { token: string; hash: string } {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function tokenEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/** 解锁 Cookie 的签名：`<过期时间戳>.<mac>`。 */
export function signUnlock(secret: string, id: string, passwordHash: string, ttlSeconds: number): string {
  const exp = String(Math.floor(Date.now() / 1000) + ttlSeconds);
  return `${exp}.${mac(secret, id, passwordHash, exp)}`;
}

export function verifyUnlock(
  secret: string,
  value: string,
  id: string,
  passwordHash: string,
): boolean {
  const separator = value.indexOf(".");
  if (separator < 0) return false;
  const exp = value.slice(0, separator);
  const given = value.slice(separator + 1);
  const ts = Number.parseInt(exp, 10);
  if (!Number.isFinite(ts) || Math.floor(Date.now() / 1000) > ts) return false;
  return tokenEqual(given, mac(secret, id, passwordHash, exp));
}

function mac(secret: string, id: string, passwordHash: string, exp: string): string {
  return createHmac("sha256", secret)
    .update(`${id}|${passwordHash}|${exp}`)
    .digest("base64url");
}
