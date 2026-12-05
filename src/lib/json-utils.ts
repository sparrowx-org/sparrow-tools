/** 将字符串按 JSON 规则转义（不含首尾引号） */
export function escapeJsonString(value: string): string {
  return JSON.stringify(value).slice(1, -1);
}

/** 在 JSON 转义基础上，把非 ASCII 字符转成 \\uXXXX */
export function escapeJsonUnicode(value: string): string {
  return escapeJsonString(value).replace(
    /[\u007f-\uffff]/g,
    (char) => "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0"),
  );
}

/** 还原常见转义序列，兼容 JSON / JS 风格 */
export function unescapeString(value: string): string {
  return value.replace(
    /\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|.)/g,
    (match, group: string) => {
      if (group.startsWith("u{")) {
        const code = Number.parseInt(group.slice(2, -1), 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      if (group.startsWith("u") && group.length === 5) {
        return String.fromCharCode(Number.parseInt(group.slice(1), 16));
      }
      if (group.startsWith("x") && group.length === 3) {
        return String.fromCharCode(Number.parseInt(group.slice(1), 16));
      }
      switch (group) {
        case "n":
          return "\n";
        case "r":
          return "\r";
        case "t":
          return "\t";
        case "b":
          return "\b";
        case "f":
          return "\f";
        case "v":
          return "\v";
        case "0":
          return "\0";
        case "'":
          return "'";
        case '"':
          return '"';
        case "\\":
          return "\\";
        case "/":
          return "/";
        default:
          return group;
      }
    },
  );
}

export function sortJsonKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJsonKeys);
  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort((a, b) => a.localeCompare(b))
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = sortJsonKeys((value as Record<string, unknown>)[key]);
        return acc;
      }, {});
  }
  return value;
}
