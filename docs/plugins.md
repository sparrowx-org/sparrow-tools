# 插件开发指南

Sparrow Tools 的插件是**编译进宿主**的模块，由宿主统一部署，不支持独立部署。一个插件可以同时提供：

- 一个工具入口（首页卡片、`⌘K` 搜索）
- 若干前端页面（例如分享短链页）
- 若干服务端 Route Handler（API、内容下载等）
- 若干 MCP 工具（通过宿主统一的 `/api/mcp` 暴露）
- 一个服务端启动钩子（定时清理等）

## 宿主模型

- 构建期由 `scripts/gen-plugins.mjs` 扫描 `plugins/*/plugin.json`，生成注册表与路由。
- 运行时只有**一个 Node 进程、一个端口**；插件路由与宿主在同一个 Next.js 应用内，进程内直接调用，没有 HTTP/RPC 转发。
- 插件共享宿主的 `process.env`、内存和 `DATA_DIR`；隔离仅是模块与路径命名空间级别，不是进程/容器隔离。
- 纯静态构建（`SPARROW_STATIC=1`）会剔除所有 `runtime: "server"` 的插件，只保留客户端工具。
- 插件代码在构建期静态打包，**不支持运行时从目录动态加载**。

## 目录结构

```
plugins/<id>/
  plugin.json          # 必填：插件声明
  web/
    index.tsx          # 可选：工具入口，default export
    ViewPage.tsx       # 可选：插件页面，default export
    components/ lib/   # 插件自己的前端代码
  server/
    routes/**/route.ts # 可选：挂到 /api/p/<id>/**
    root/**/route.ts   # 可选：声明为 rootRoutes 的根路径（如短链）
    init.ts            # 可选：导出 register()，服务端启动时调用
    mcp.ts             # 可选：导出 tools，接入宿主聚合 MCP 入口
```

目录名必须等于 `id`，只能使用小写字母、数字和连字符，例如 `share`、`image-optimizer`。

## plugin.json 字段

```json
{
  "id": "share",
  "name": "Show Me Now",
  "version": "0.1.0",
  "description": "内网轻量分享",
  "runtime": "server",
  "tool": {
    "name": "临时分享",
    "tagline": "贴内容 · 传文件 · 生成短链",
    "description": "首页卡片上的完整描述",
    "category": "网络",
    "icon": "Share2",
    "keywords": ["分享", "短链"],
    "accent": "from-amber-500 to-orange-500",
    "workspace": false,
    "entry": "web/index.tsx"
  },
  "server": {
    "routes": "server/routes",
    "rootRoutes": [{ "path": "raw/[id]", "source": "server/root/raw/[id]/route.ts" }],
    "init": "server/init.ts"
  },
  "mcp": { "entry": "server/mcp.ts" },
  "pages": [{ "path": "s/[id]", "source": "web/ViewPage.tsx" }]
}
```

### 顶层

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | 是 | 与目录名一致；小写字母、数字、连字符 |
| `name` | 是 | 插件名称，展示在 `/api/plugins` |
| `version` | 否 | 默认 `0.0.0` |
| `description` | 否 | 插件描述 |
| `runtime` | 是 | `client` 或 `server`。`server` 插件在纯静态构建中被整体剔除 |

### `tool`（工具入口）

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `name` / `tagline` / `description` | 是 | 首页卡片与搜索文案 |
| `category` | 是 | 分类；可以是内置分类，也可以是插件自定义分类 |
| `icon` | 是 | `lucide-react` 的图标名，必须是具名导出（如 `Share2`） |
| `keywords` | 否 | 搜索关键词 |
| `accent` | 否 | 卡片渐变色，Tailwind 类名片段 |
| `workspace` | 否 | 工作区型工具：铺满剩余高度并自己管理滚动 |
| `entry` | 是 | 前端入口，`default export` 一个 React 组件；推荐加 `"use client"` |

### `server`

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `routes` | 否 | 扫描该目录下所有 `route.ts`，按相对路径挂到 `/api/p/<id>/` |
| `rootRoutes` | 否 | 额外挂到站点根路径的路由，每项 `{ path, source }` |
| `init` | 否 | 启动钩子模块，需导出 `register()`（可 async）；由 `src/instrumentation.ts` 调用 |

### `mcp`

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `entry` | 是 | MCP 入口模块，需导出 `tools: PluginMcpTool[]`；仅支持 `runtime: "server"` |

插件内的工具名只写局部名（如 `create_text`），宿主统一加上插件前缀，最终暴露为 `share_create_text`。工具实现从 `@/mcp/types` 引入类型，参数采用 JSON Schema，返回普通对象即可。

所有插件共享宿主聚合入口 `/api/mcp`，使用 `Authorization: Bearer <MCP_AUTH_TOKEN>` 鉴权；未配置 `MCP_AUTH_TOKEN` 时入口禁用。

### `pages`

数组，每项 `{ path, source }`：`source` 是 `default export` 的页面组件，生成的 App Router 页面路径为 `path`。

## 路由生成规则

| 声明 | 生成结果 |
| --- | --- |
| `server.routes` 下的 `store/route.ts` | `/api/p/<id>/store`，文件 `src/app/api/p/<id>/store/route.ts` |
| `rootRoutes: { path: "raw/[id]", ... }` | `/raw/[id]`，文件 `src/app/raw/[id]/route.ts` |
| `pages: { path: "s/[id]", ... }` | `/s/[id]`，文件 `src/app/s/[id]/page.tsx` |
| 插件声明 `mcp.entry` | 聚合到 `/api/mcp`，工具名自动加 `<id>_` 前缀 |

约束与校验（不满足会**构建失败**）：

- 根路径首段必须是静态小写段（`s`、`raw` 可以，`[id]` 不行）。
- 根路径首段不能占用宿主保留名：`api`、`tool`、`_next`、`_not-found`、`assets`、`static`、`favicon.ico`、`robots.txt`、`sitemap.xml`。
- 不同插件（或同一插件重复声明）生成同一路径时报错，不会静默覆盖。
- 服务端 route 文件必须至少导出一个标准 HTTP 方法（`GET` / `POST` / `DELETE` …）。

## 前端约定

- 工具入口和页面组件都是客户端组件：文件顶部加 `"use client"`；需要访问 `window` / `localStorage` 时注意 SSR 分支。
- 可以直接复用宿主：`@/components/ui/*`、`@/lib/*`、`@/tools/*`。
- API 地址请用 `process.env.NEXT_PUBLIC_BASE_PATH` 拼接，兼容子路径部署：

```ts
const BASE = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/p/share`;
```

- 本地存储统一使用 `@/lib/storage` 的 `readStore` / `writeStore`（自动加 `sparrow:` 前缀）。
- 页面组件由宿主 `AppShell` 包裹，内容区高度固定；需要滚动的页面自行包一层 `h-full overflow-y-auto`。

## 服务端约定

- 使用标准 `Request` / `Response`（或 `NextResponse`），签名为 `(request, context)`，动态参数从 `await context.params` 取。
- 生成的路由统一为 Node runtime + `force-dynamic`；不要在插件里改用 edge。
- 数据持久化建议放在 `DATA_DIR` 下的插件子目录，避免和其他插件抢文件。
- 访问密码、令牌等敏感数据不要明文落库；参考 `plugins/share/server/auth.ts`。
- 插件自身的环境变量请加插件前缀，例如 `SHARE_MAX_UPLOAD_BYTES`，避免和宿主冲突。
- 长耗时任务放到 `init.ts` 的后台定时器里，不要阻塞请求。
- MCP 工具预期内的业务错误请抛出 `McpToolError`，宿主会作为工具错误返回；其他异常会被隐藏并记录服务端日志。
- MCP 文件内容需由 Agent 编码后随工具参数传入；服务端不能读取 Agent 本机的文件路径。

## 打包产物与调试

`pnpm plugins` 只跑 codegen；`pnpm dev` / `pnpm build` / `pnpm build:static` 都会先跑。

生成文件（已 gitignore，构建前自动重建）：

```
src/plugins/manifests.generated.ts
src/plugins/registry.generated.ts
src/plugins/init.generated.ts
src/plugins/mcp.generated.ts
src/plugins/.generated.json
src/instrumentation.ts
src/app/api/mcp/route.ts
src/app/api/p/<id>/**
src/app/<root path>/**
```

调试建议：

- 纯前端逻辑直接在 `/tool/<id>` 调试。
- 服务端接口用 `curl` 打 `/api/p/<id>/...`；宿主模式还提供 `/api/health`、`/api/plugins` 和 `/api/mcp`。
- 静态模式验证：`pnpm build:static`，确认首页不再出现 `runtime: "server"` 的插件、`out/` 里没有对应路由。

## 新增插件清单

1. 建目录 `plugins/<id>/`，写 `plugin.json`。
2. 写 `web/index.tsx`（工具入口）和需要的页面。
3. 写 `server/routes/**/route.ts`；需要启动任务就加 `server/init.ts`。
4. 需要给 Agent 使用就写 `server/mcp.ts`，并在 manifest 的 `mcp.entry` 中声明。
5. 跑 `pnpm dev` 或 `pnpm typecheck`，确认 codegen 无路径/图标/入口报错。
6. 在 README 的工具清单里补一行（可选）。

## 参考实现

- `plugins/share/`：完整的服务端插件示例（SQLite、内容去重、密码、短链、定时清理、MCP 工具）。
