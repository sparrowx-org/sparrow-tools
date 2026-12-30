// 扫描 plugins/*/plugin.json，生成：
//   src/plugins/manifests.generated.ts   纯数据（服务端 / 客户端都能读）
//   src/plugins/registry.generated.ts    客户端工具注册表（next/dynamic 懒加载）
//   src/plugins/mcp.generated.ts         服务端 MCP 插件入口
//   src/app/api/plugins/route.ts         插件清单接口
//   src/app/api/mcp/route.ts             宿主聚合 MCP 入口
//   src/app/api/p/<id>/**/route.ts       插件服务端路由（re-export）
//   src/app/<path>/page.tsx              插件声明的页面路由
// SPARROW_STATIC=1 时跳过所有需要服务端的插件与路由。
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pluginsDir = path.join(root, "plugins");
const appDir = path.join(root, "src", "app");
const outDir = path.join(root, "src", "plugins");
const statePath = path.join(outDir, ".generated.json");

const isStatic = process.env.SPARROW_STATIC === "1";
const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];
const ID_RE = /^[a-z0-9][a-z0-9-]*$/;
// 插件声明的根路径不能占用宿主自己的命名空间。
const RESERVED_ROOTS = new Set([
  "api",
  "tool",
  "_next",
  "_not-found",
  "assets",
  "static",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);
const BANNER = "// 由 scripts/gen-plugins.mjs 生成，请勿手改。\n";

/** 生成的 import 路径去掉扩展名，交给打包器解析。 */
function modulePath(file) {
  return `@plugins/${file}`.replace(/\.(tsx?|mjs|jsx?)$/, "");
}

function fail(message) {
  console.error(`[gen-plugins] ${message}`);
  process.exit(1);
}

function assertInside(base, target, label) {
  const resolved = path.resolve(base, target);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    fail(`${label} 越出插件目录：${target}`);
  }
  return resolved;
}

async function readManifests() {
  if (!existsSync(pluginsDir)) return [];
  const entries = await readdir(pluginsDir, { withFileTypes: true });
  const manifests = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory()) continue;
    const file = path.join(pluginsDir, entry.name, "plugin.json");
    if (!existsSync(file)) continue;
    let manifest;
    try {
      manifest = JSON.parse(await readFile(file, "utf8"));
    } catch (error) {
      fail(`${file} 不是合法 JSON：${error.message}`);
    }
    if (manifest.id !== entry.name) {
      fail(`${file} 的 id (${manifest.id}) 必须与目录名 (${entry.name}) 一致`);
    }
    if (!ID_RE.test(manifest.id)) fail(`${file} 的 id 只能包含小写字母、数字和连字符`);
    if (manifest.runtime !== "client" && manifest.runtime !== "server") {
      fail(`${file} 的 runtime 必须是 "client" 或 "server"`);
    }
    manifests.push({ manifest, dir: path.join(pluginsDir, entry.name) });
  }
  return manifests;
}

async function walkRoutes(base) {
  const found = [];
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.name === "route.ts" || entry.name === "route.tsx") found.push(full);
    }
  }
  if (existsSync(base)) await walk(base);
  return found.sort();
}

async function exportedMethods(file) {
  const source = await readFile(file, "utf8");
  const methods = HTTP_METHODS.filter((method) =>
    new RegExp(`export\\s+(?:async\\s+)?(?:function|const|let)\\s+${method}\\b`).test(source),
  );
  if (methods.length === 0) fail(`${path.relative(root, file)} 没有导出任何 HTTP 方法`);
  return methods;
}

function routeFile(importPath, methods) {
  const names = methods.join(", ");
  return `${BANNER}export { ${names} } from "${importPath}";\n\nexport const runtime = "nodejs";\n\nexport const dynamic = "force-dynamic";\n`;
}

function pageFile(importPath) {
  return `${BANNER}export { default } from "${importPath}";\n\nexport const dynamic = "force-dynamic";\n`;
}

const generated = new Map(); // 相对仓库根的路径 -> 内容

function emit(relativePath, content) {
  if (generated.has(relativePath)) {
    fail(`多个插件生成了同一路径：${relativePath}`);
  }
  generated.set(relativePath, content);
}

/** 校验插件声明的根路径：首段必须是合法且未被宿主保留的静态段。 */
function assertRootPath(pluginID, declaredPath, label) {
  const clean = declaredPath.replace(/^\/+|\/+$/g, "");
  const [first, ...rest] = clean.split("/");
  if (!first || first.startsWith("[") || !/^[a-z0-9][a-z0-9-]*$/.test(first)) {
    fail(`插件 ${pluginID} 的 ${label} 首段必须是静态小写路径：${declaredPath}`);
  }
  if (RESERVED_ROOTS.has(first)) {
    fail(`插件 ${pluginID} 的 ${label} 使用了宿主保留前缀 "${first}"：${declaredPath}`);
  }
  for (const segment of rest) {
    if (segment && !/^([A-Za-z0-9_.-]+|\[[A-Za-z0-9_.-]+\])$/.test(segment)) {
      fail(`插件 ${pluginID} 的 ${label} 含非法路径段 "${segment}"：${declaredPath}`);
    }
  }
  return clean;
}

async function main() {
  const all = await readManifests();
  const active = all.filter(({ manifest }) => !isStatic || manifest.runtime === "client");
  const skipped = all.filter(({ manifest }) => isStatic && manifest.runtime === "server");

  // 1) 纯数据清单
  const manifestData = active.map(({ manifest }) => {
    const { tool, server, mcp, pages, ...rest } = manifest;
    return {
      ...rest,
      ...(tool ? { tool } : {}),
      ...(server ? { server } : {}),
      ...(pages ? { pages } : {}),
    };
  });
  emit(
    "src/plugins/manifests.generated.ts",
    `${BANNER}import type { PluginManifest } from "@/plugins/types";\n\nexport const pluginManifests: PluginManifest[] = ${JSON.stringify(manifestData, null, 2)};\n`,
  );

  // 2) 客户端工具注册表
  const lucide = await import("lucide-react");
  const iconImports = new Map();
  const toolEntries = [];
  for (const { manifest, dir } of active) {
    const tool = manifest.tool;
    if (!tool) continue;
    if (!(tool.icon in lucide)) fail(`插件 ${manifest.id} 的 icon "${tool.icon}" 不在 lucide-react 中`);
    if (!tool.entry) fail(`插件 ${manifest.id} 的 tool.entry 缺失`);
    assertInside(dir, tool.entry, `插件 ${manifest.id} 的 tool.entry`);
    if (!existsSync(path.join(dir, tool.entry))) fail(`插件 ${manifest.id} 的 tool.entry 不存在：${tool.entry}`);
    const alias = `icon_${manifest.id.replace(/-/g, "_")}`;
    iconImports.set(alias, tool.icon);
    toolEntries.push({
      id: manifest.id,
      plugin: manifest.id,
      name: tool.name,
      tagline: tool.tagline,
      description: tool.description,
      category: tool.category,
      icon: alias,
      keywords: tool.keywords ?? [],
      accent: tool.accent ?? "from-slate-500 to-zinc-500",
      ...(tool.workspace ? { workspace: true } : {}),
      runtime: manifest.runtime,
      entry: tool.entry,
    });
  }
  const importLines = [...iconImports.entries()]
    .map(([alias, name]) => `  ${name} as ${alias},`)
    .join("\n");
  const entryLines = toolEntries
    .map((entry) => {
      const { entry: file, icon, ...rest } = entry;
      return `  {\n${Object.entries(rest)
        .map(([key, value]) => `    ${key}: ${JSON.stringify(value)},`)
        .join("\n")}\n    icon: ${icon},\n    component: dynamic(() => import("${modulePath(`${rest.plugin}/${file}`)}"), { ssr: false, loading: ToolLoading }),\n  },`;
    })
    .join("\n");
  const iconImport = importLines ? `import {\n${importLines}\n} from "lucide-react";\n` : "";
  emit(
    "src/plugins/registry.generated.ts",
    `${BANNER}"use client";\n\nimport dynamic from "next/dynamic";\n${iconImport}import { ToolLoading } from "@/components/tool-loading";\nimport type { PluginTool } from "@/plugins/types";\n\nexport const pluginTools: PluginTool[] = ${entryLines ? `[\n${entryLines}\n]` : "[]"};\n`,
  );

  const mcpEntries = [];

  // 3) 服务端路由与页面（仅非静态模式）
  if (!isStatic) {
    const initModules = [];
    emit(
      "src/app/api/health/route.ts",
      `${BANNER}import { NextResponse } from "next/server";\n\nexport const runtime = "nodejs";\n\nexport const dynamic = "force-dynamic";\n\nexport function GET() {\n  return NextResponse.json({ status: "ok" });\n}\n`,
    );
    emit(
      "src/app/api/plugins/route.ts",
      `${BANNER}import { NextResponse } from "next/server";\nimport { pluginManifests } from "@/plugins/manifests.generated";\n\nexport const runtime = "nodejs";\n\nexport const dynamic = "force-dynamic";\n\nexport function GET() {\n  return NextResponse.json({\n    plugins: pluginManifests.map(({ id, name, version, description, runtime }) => ({\n      id,\n      name,\n      version: version ?? "0.0.0",\n      description: description ?? "",\n      runtime,\n    })),\n  });\n}\n`,
    );

    for (const { manifest, dir } of active) {
      const server = manifest.server;
      if (server?.init) {
        const file = assertInside(dir, server.init, `插件 ${manifest.id} 的 server.init`);
        if (!existsSync(file)) fail(`插件 ${manifest.id} 的 server.init 不存在：${server.init}`);
        initModules.push(
          `    import("${modulePath(`${manifest.id}/${server.init}`)}").then((mod) => mod.register?.()),`,
        );
      }
      if (manifest.mcp) {
        if (manifest.runtime !== "server") {
          fail(`插件 ${manifest.id} 的 mcp 仅支持 runtime "server"`);
        }
        const file = assertInside(dir, manifest.mcp.entry, `插件 ${manifest.id} 的 mcp.entry`);
        if (!existsSync(file)) fail(`插件 ${manifest.id} 的 mcp.entry 不存在：${manifest.mcp.entry}`);
        mcpEntries.push(
          `  { plugin: ${JSON.stringify(manifest.id)}, load: () => import("${modulePath(
            `${manifest.id}/${manifest.mcp.entry}`,
          )}") },`,
        );
      }
      if (server?.routes) {
        const base = assertInside(dir, server.routes, `插件 ${manifest.id} 的 server.routes`);
        for (const file of await walkRoutes(base)) {
          const relative = path.relative(base, file).replace(/\/route\.tsx?$/, "");
          const methods = await exportedMethods(file);
          emit(
            `src/app/api/p/${manifest.id}/${relative}/route.ts`,
          routeFile(
            modulePath(`${manifest.id}/${path.relative(dir, file).split(path.sep).join("/")}`),
            methods,
          ),
          );
        }
      }
      for (const route of server?.rootRoutes ?? []) {
        const file = assertInside(dir, route.source, `插件 ${manifest.id} 的 rootRoutes.source`);
        if (!existsSync(file)) fail(`插件 ${manifest.id} 的 rootRoutes.source 不存在：${route.source}`);
        const methods = await exportedMethods(file);
        const target = assertRootPath(manifest.id, route.path, "rootRoutes.path");
        emit(
          `src/app/${target}/route.ts`,
          routeFile(modulePath(`${manifest.id}/${route.source}`), methods),
        );
      }
      for (const page of manifest.pages ?? []) {
        const file = assertInside(dir, page.source, `插件 ${manifest.id} 的 pages.source`);
        if (!existsSync(file)) fail(`插件 ${manifest.id} 的 pages.source 不存在：${page.source}`);
        const target = assertRootPath(manifest.id, page.path, "pages.path");
        emit(
          `src/app/${target}/page.tsx`,
          pageFile(modulePath(`${manifest.id}/${page.source}`)),
        );
      }
    }

    emit(
      "src/plugins/init.generated.ts",
      `${BANNER}export async function initPlugins(): Promise<void> {\n  await Promise.all([\n${initModules
        .map((line) => line)
        .join("\n")}\n  ]);\n}\n`,
    );
    emit(
      "src/app/api/mcp/route.ts",
      `${BANNER}export { POST } from "@/mcp/route";\n\nexport const runtime = "nodejs";\n\nexport const dynamic = "force-dynamic";\n`,
    );
    emit(
      "src/instrumentation.ts",
      `${BANNER}export async function register(): Promise<void> {\n  if (process.env.NEXT_RUNTIME !== "nodejs") return;\n  const { initPlugins } = await import("@/plugins/init.generated");\n  await initPlugins();\n}\n`,
    );
  }

  emit(
    "src/plugins/mcp.generated.ts",
    `${BANNER}import type { PluginMcpEntry } from "@/mcp/types";\n\nexport const pluginMcpEntries: PluginMcpEntry[] = ${mcpEntries.length ? `[\n${mcpEntries.join("\n")}\n]` : "[]"};\n`,
  );

  // 4) 写盘，并清理上一次生成但这次不存在的文件
  let previous = [];
  if (existsSync(statePath)) {
    try {
      previous = JSON.parse(await readFile(statePath, "utf8")).files ?? [];
    } catch {
      previous = [];
    }
  }
  const current = [...generated.keys()];
  for (const stale of previous.filter((file) => !generated.has(file))) {
    const full = path.join(root, stale);
    await rm(full, { force: true });
    // 逐级向上删除空目录，但保底停在 src/app 内。
    let dir = path.dirname(full);
    while (dir.startsWith(appDir) && dir !== appDir && existsSync(dir)) {
      const entries = await readdir(dir);
      if (entries.length > 0) break;
      await rm(dir, { recursive: true, force: true });
      dir = path.dirname(dir);
    }
  }
  for (const [relativePath, content] of generated) {
    const full = path.join(root, relativePath);
    await mkdir(path.dirname(full), { recursive: true });
    const existing = existsSync(full) ? await readFile(full, "utf8") : null;
    if (existing !== content) await writeFile(full, content);
  }
  await pruneEmptyDirs(appDir);
  await writeFile(
    statePath,
    `${JSON.stringify({ hash: createHash("sha1").update(current.join("\n")).digest("hex"), files: current }, null, 2)}\n`,
  );

  console.log(
    `[gen-plugins] ${active.length} 个插件${skipped.length ? `，静态模式跳过 ${skipped.map(({ manifest }) => manifest.id).join(", ")}` : ""}，生成 ${current.length} 个文件`,
  );
}

/** 递归删除 src/app 下的空目录（构建产物目录），保留 src/app 本身。 */
async function pruneEmptyDirs(dir) {
  if (!existsSync(dir)) return;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) await pruneEmptyDirs(path.join(dir, entry.name));
  }
  if (dir === appDir) return;
  if ((await readdir(dir)).length === 0) await rm(dir, { recursive: true, force: true });
}

await main();
