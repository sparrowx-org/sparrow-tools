function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function safeKey(key: string) {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
}

function primitiveType(value: unknown): string {
  if (typeof value === "string") return "string";
  if (typeof value === "number") return "number";
  if (typeof value === "boolean") return "boolean";
  if (value === null) return "null";
  return "unknown";
}

function renderType(samples: unknown[], level: number): string {
  const nonNull = samples.filter((value) => value !== null && value !== undefined);
  const hasNull = samples.some((value) => value === null);

  let base: string;

  if (nonNull.length === 0) {
    base = "null";
  } else if (nonNull.every(isPlainObject)) {
    const objects = nonNull as Record<string, unknown>[];
    const keys: string[] = [];
    for (const object of objects) {
      for (const key of Object.keys(object)) {
        if (!keys.includes(key)) keys.push(key);
      }
    }
    const pad = "  ".repeat(level + 1);
    const closePad = "  ".repeat(level);
    const lines = keys.map((key) => {
      const present = objects
        .filter((object) => Object.prototype.hasOwnProperty.call(object, key))
        .map((object) => object[key]);
      const optional = present.length < objects.length ? "?" : "";
      return `${pad}${safeKey(key)}${optional}: ${renderType(present, level + 1)};`;
    });
    base = `{\n${lines.join("\n")}\n${closePad}}`;
  } else if (nonNull.every(Array.isArray)) {
    const items = nonNull.flatMap((value) => value as unknown[]);
    if (items.length === 0) {
      base = "Array<unknown>";
    } else {
      base = `Array<${renderType(items, level)}>`;
    }
  } else {
    const types: string[] = [];
    for (const value of nonNull) {
      const type = primitiveType(value);
      if (!types.includes(type)) types.push(type);
    }
    base = types.join(" | ");
  }

  if (hasNull && base !== "null" && !base.endsWith("| null")) {
    base = `${base} | null`;
  }
  return base;
}

export function generateTypeScript(value: unknown, rootName = "Root"): string {
  const name = rootName.trim() || "Root";
  const safeName = /^[A-Za-z_$][\w$]*$/.test(name) ? name : "Root";
  const body = renderType([value], 0);
  if (isPlainObject(value)) {
    return `export interface ${safeName} ${body}`;
  }
  return `export type ${safeName} = ${body};`;
}
