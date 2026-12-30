# Sparrow Tools

[![Deploy to GitHub Pages](https://github.com/sparrowx-org/sparrow-tools/actions/workflows/deploy.yml/badge.svg)](https://github.com/sparrowx-org/sparrow-tools/actions/workflows/deploy.yml)

在线地址（纯客户端版）：**https://sparrowx-org.github.io/sparrow-tools/**

开发者工具箱：内置工具全部在浏览器本地运行；需要后端的工具以**插件**形式接入，同一套前端可以在「纯静态」和「带服务端」两种模式下运行。

## 两种模式

| 模式 | 构建 | 能力 |
| --- | --- | --- |
| 纯静态 | `pnpm build:static` | 仅客户端工具，产物是 `out/`，可直接放 GitHub Pages / 任意静态托管 |
| 服务端 | `pnpm build` | 客户端工具 + 服务端插件，Next.js standalone（Node 单进程），一个容器 + 一个数据卷 |

`GET /api/plugins` 会返回服务端可用插件；每个工具都带 `runtime`（`client` / `server`）。纯静态构建里，`runtime: "server"` 的插件会被 codegen 整体剔除，不会出现在首页和 bundle 中。

## 快速开始

```bash
pnpm install
pnpm dev          # http://localhost:3000（会先执行插件 codegen）
```

带服务端插件运行（开发态）：

```bash
DATA_DIR=./data pnpm dev
```

Docker：

```bash
cp .env.example .env   # 可选
docker compose up -d --build
open http://localhost:8080
./scripts/smoke.sh     # 冒烟测试
```

`docker compose` 会自动读取根目录 `.env`，并把其中的 `MCP_AUTH_TOKEN` 注入容器。修改 Token 后执行：

```bash
docker compose up -d --force-recreate
```

## 内置工具

| 分类 | 工具 |
| --- | --- |
| 数据格式 | **JSON 工具箱**：类 VS Code 编辑器、文档标签页、查找/替换、格式化 / 压缩、键名排序、校验、树形 / 表格视图、JSONPath 查询、转义、JSON ⇄ YAML、生成 TypeScript 类型 |
| 编码转换 | Base64（文本 / 文件）、URL 编解码与查询参数解析 |
| 生成器 | 密码生成器、UUID v4 / 随机字符串、二维码生成 |
| 文本处理 | 正则测试（高亮 / 分组 / 替换）、文本逐行 Diff |
| 安全与加密 | JWT 解析、MD5 / SHA-1 / SHA-256 / SHA-512 哈希 |
| 时间日期 | Unix 时间戳与日期时间互转 |
| Web 开发 | 颜色转换与 WCAG 对比度、进制转换 |
| 网络 | 本机 IP 检测（WebRTC 局域网 IP / 热点 IP / 公网 IP） |

插件自带的工具会出现在同一套首页卡片、分类和 `⌘K` 搜索里，例如 `share` 插件提供的「临时分享」。

## 插件机制

插件是仓库里 `plugins/<id>/` 目录，构建前由 `scripts/gen-plugins.mjs` 扫描并生成注册表与路由：

> 完整的 manifest 契约、前端/服务端约定和新增插件清单见 **[docs/plugins.md](docs/plugins.md)**。

宿主模型：插件由 Sparrow Tools 统一托管，构建期被编进同一个 Next.js 应用，运行时只有一个 Node 进程、一个端口，插件路由进程内直接调用；隔离仅限模块与路径命名空间，不支持独立部署。

```
plugins/share/
  plugin.json          # 元数据 + 前端入口 + 服务端路由声明
  web/                 # React 前端（tool 入口与页面）
  server/              # Next Route Handlers（可选）
  server/routes/**     # 自动挂到 /api/p/share/**
  server/root/**       # 声明为 rootRoutes 的短链，例如 /raw/[id]
  server/mcp.ts        # 聚合到 /api/mcp 的 MCP 工具
```

`plugin.json` 示例：

```json
{
  "id": "share",
  "name": "Show Me Now",
  "runtime": "server",
  "tool": {
    "name": "临时分享",
    "tagline": "贴内容 · 传文件 · 生成短链",
    "description": "……",
    "category": "网络",
    "icon": "Share2",
    "keywords": ["分享", "短链"],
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

codegen 会生成（已在 `.gitignore` 中，构建前自动重建）：

- `src/plugins/manifests.generated.ts`：纯数据清单
- `src/plugins/registry.generated.ts`：`next/dynamic` 懒加载的前端工具注册表
- `src/plugins/mcp.generated.ts`：服务端 MCP 插件注册表
- `src/app/api/mcp/route.ts`：宿主聚合 MCP 入口
- `src/app/api/p/<id>/**/route.ts`：服务端路由 re-export
- `src/app/<path>/page.tsx`：插件声明的页面（如 `/s/[id]`）
- `src/plugins/init.generated.ts` + `src/instrumentation.ts`：服务端启动钩子

约束：

- 插件目录名必须等于 `id`，只能用小写字母、数字和连字符。
- 服务端 route handler 需导出标准 HTTP 方法（`GET` / `POST` / `DELETE` …），宿主按 Node runtime 包装。
- 插件前端可以直接使用宿主的 `@/components/ui/*`、`@/lib/*`；共享 `sparrow:` 前缀的 `localStorage` 约定。
- `runtime` 必填：`client` 表示纯浏览器工具，`server` 表示依赖服务端插件（纯静态构建时跳过）。首页卡片、工具页和 `⌘K` 搜索都会标注「客户端 / 服务端」。

## share 插件（Show Me Now）

贴代码 / 文本、Markdown、HTML 或上传任意文件，生成短链：

- 代码自动识别语言并高亮，Markdown 渲染，HTML 走沙箱 iframe
- 图片 / 音视频 / PDF 内联预览（服务端支持 Range）
- 过期时间（默认 1 天）、访问密码、自定义别名、创建时返回删除令牌
- 内容按 sha256 去重落盘，元数据存 SQLite；过期内容由后台任务清理
- 通过 MCP 暴露 `share_create_text` / `share_create_file`，Agent 可直接创建分享

接口（`BASE_URL` 默认取请求 Host）：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/p/share/shares` | 创建，支持 JSON 或 `multipart/form-data`（`file` / `content` / `title` / `kind` / `lang` / `password` / `ttl` / `alias`） |
| GET | `/api/p/share/shares/{id}` | 元信息；带密码且未解锁时返回 `locked: true` |
| POST | `/api/p/share/shares/{id}/unlock` | 提交访问密码，成功后写解锁 Cookie |
| DELETE | `/api/p/share/shares/{id}` | 凭 `X-Delete-Token` 删除 |
| GET | `/raw/{id}` | 原始文本（`text/plain`） |
| GET | `/p/{id}` | 内联预览（原始 MIME） |
| GET | `/d/{id}` | 下载 |
| GET | `/api/p/share/config` | 上传上限 / TTL 配置 |

```bash
curl -X POST localhost:8080/api/p/share/shares \
  -H 'Content-Type: application/json' \
  -d '{"content":"package main","kind":"code","lang":"go","ttl":3600}'
```

### MCP

所有服务端插件聚合在一个 Streamable HTTP MCP 入口：`/api/mcp`。请求需携带 `Authorization: Bearer <MCP_AUTH_TOKEN>`；未设置 `MCP_AUTH_TOKEN` 时入口返回 `503`。

- `share_create_text`：传入 `content`、可选的 `title` / `kind` / `lang` / `ttl` / `password` / `alias`
- `share_create_file`：传入 `filename`、`contentBase64`（文件内容做 Base64 编码）及相同的可选参数
- 两个工具都返回分享短链、原始 / 预览 / 下载地址以及删除令牌
- MCP 创建分享走 `MCP_AUTH_TOKEN`，不要求额外传 `UPLOAD_TOKEN`

在各 Agent 中按客户端自己的 HTTP MCP 配置方式填写地址和 Authorization 请求头即可。文件经 Base64 传输，单次请求体受 `MCP_MAX_REQUEST_BYTES` 限制。

## 环境变量

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `PORT` | `3000`（dev）/ `8080`（容器） | 监听端口 |
| `DATA_DIR` | `data` | SQLite、blob 与密钥目录 |
| `BASE_URL` | 空 | 生成短链用的对外地址，留空取请求 Host |
| `UPLOAD_TOKEN` | 空 | 非空时创建分享必须带 `X-Upload-Token` |
| `MCP_AUTH_TOKEN` | 空 | `/api/mcp` 的 Bearer Token；留空时 MCP 入口禁用 |
| `MCP_MAX_REQUEST_BYTES` | `78643200` | MCP 单次请求体上限（默认 75 MiB） |
| `MAX_UPLOAD_BYTES` | `52428800` | 单个内容上限 |
| `DEFAULT_TTL_SECONDS` | `86400` | 默认有效期，`0` 表示永不过期 |
| `MAX_TTL_DAYS` | `365` | 客户端可指定的最长有效期 |
| `CLEANUP_INTERVAL_SECONDS` | `600` | 过期清理间隔 |
| `SECRET` | 自动生成 | 解锁 Cookie 的 HMAC 密钥 |
| `SPARROW_BASE_PATH` | 空 | 部署在子路径时设置，例如 `/sparrow-tools` |

## 目录结构

```
src/
  app/                 Next App Router：首页、工具页、API、插件页面
  components/          通用组件、HeroUI 封装、LeiBox 特效、JSON 编辑器
  lib/                 工具元数据、注册表、主题、存储
  mcp/                 宿主 MCP 协议适配与插件契约
  tools/               内置客户端工具（懒加载）
  plugins/             codegen 生成的注册表 / 清单 / 启动钩子
plugins/
  share/               第一个服务端插件（原 show-me-now）
scripts/
  gen-plugins.mjs      插件扫描与代码生成
```

## 开发命令

```bash
pnpm dev          # 生成插件产物 + 开发服务器
pnpm typecheck    # 类型检查
pnpm build        # 服务端模式构建（standalone）
pnpm build:static # 纯静态构建（out/，仅客户端工具）
pnpm plugins      # 只跑插件 codegen
```

Node 20+（推荐 24），依赖用 pnpm 管理；也可以用 `mise install` 安装 `mise.toml` 里的版本。

## 部署

**GitHub Pages（纯静态）**：workflow 使用 `pnpm build:static`，`SPARROW_BASE_PATH=/sparrow-tools`，上传 `out/`。

**自建服务（Docker）**：

```bash
docker compose up -d --build
```

数据在命名卷 `sparrow-data`（容器内 `/data`）。需要 HTTPS 时在前面加反向代理并设置 `BASE_URL`。

## 数据与隐私

- 内置客户端工具的解析、转换、哈希、二维码生成全部在浏览器内完成，不上传。
- share 插件只把用户主动提交的内容写到服务端 `DATA_DIR`；访问密码用 scrypt 存储，删除令牌只存 sha256。
- HTML / SVG 预览带 `Content-Security-Policy: sandbox`，iframe 不授予 `allow-same-origin`。
- JWT 工具只解码，**不验证签名**。

## License

MIT
