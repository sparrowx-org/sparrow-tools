# Sparrow Tools

[![Deploy to GitHub Pages](https://github.com/sparrowx-org/sparrow-tools/actions/workflows/deploy.yml/badge.svg)](https://github.com/sparrowx-org/sparrow-tools/actions/workflows/deploy.yml)

在线地址：**https://sparrowx-org.github.io/sparrow-tools/**

轻量、纯客户端运行的开发者工具箱。首页以卡片式瀑布流展示工具，支持 `⌘K` 快速搜索；所有数据只留在浏览器本地，无后端、无账号、无上传。

## 技术栈

- **Vite + React 19 + TypeScript**，纯静态构建
- **Tailwind CSS v4 + shadcn 风格组件**，深色 / 浅色主题
- **CodeMirror 6** 提供类 VS Code 的 JSON 编辑器（语法高亮、括号匹配、折叠、查找、错误提示）
- **cmdk** 实现 `⌘K` / `/` 命令面板
- Hash 路由 + 工具懒加载，适配任意静态托管与子路径部署

## 功能

- 卡片式瀑布流首页，按分类筛选，展示最近使用
- `⌘K` / `Ctrl+K` 或 `/` 打开命令面板，按名称、描述、关键词搜索工具
- 深色 / 浅色主题，跟随系统并记忆选择
- 全部工具按需加载，首页保持轻量
- 输入草稿、最近使用、主题偏好保存在 `localStorage`（统一 `sparrow:` 前缀）
- 响应式布局，兼容移动端

## 工具清单

| 分类 | 工具 |
| --- | --- |
| 数据格式 | **JSON 工具箱**：类 VS Code 编辑器、文档标签页、VS Code 风格查找/替换、格式化 / 压缩、键名排序、校验、树形视图、表格视图、JSONPath 查询、转义 / 反转义、JSON ⇄ YAML、生成 TypeScript 类型 |
| 编码转换 | Base64（文本 / 文件）、URL 编解码与查询参数解析 |
| 生成器 | 密码生成器、UUID v4 / 随机字符串、二维码生成 |
| 文本处理 | 正则测试（高亮 / 分组 / 替换）、文本逐行 Diff |
| 安全与加密 | JWT 解析、MD5 / SHA-1 / SHA-256 / SHA-512 哈希 |
| 时间日期 | Unix 时间戳与日期时间互转 |
| Web 开发 | 颜色转换与 WCAG 对比度、进制转换 |
| 网络 | 本机 IP 检测（WebRTC 局域网 IP / 热点 IP / 公网 IP） |

JSON 工具箱参考了 [fevrax/json-tools](https://github.com/fevrax/json-tools)（现 Datamorph）的思路：文本 / 树形 / 表格多视图、JSONPath 查询、格式转换与类型生成。

## 开发

```bash
pnpm install
pnpm dev        # 本地开发
pnpm typecheck  # 类型检查
pnpm build      # 构建到 dist/
pnpm preview    # 预览生产构建
```

建议使用 Node 20+，依赖通过 pnpm 管理。

## 部署

构建产物在 `dist/`，使用相对路径，可直接放到任意子目录。路由使用 hash（`#/tool/json`），服务器无需 rewrite 配置。

Caddy 示例：

```caddyfile
example.com {
  root * /var/www/sparrow-tools
  file_server
}
```

Nginx 示例：

```nginx
server {
  listen 80;
  root /var/www/sparrow-tools;
  index index.html;
  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

## 目录结构

```
src/
  components/      通用组件、shadcn 风格 UI、JSON 编辑器
  lib/             工具注册表、主题、路由、存储、格式化逻辑
  pages/           首页、工具页、404
  tools/           各工具实现（懒加载）
```

新增工具只需：

1. 在 `src/tools/` 下新增组件；
2. 在 `src/lib/tools.tsx` 中注册名称、描述、分类、图标、关键词与懒加载入口。

首页卡片、分类、搜索和命令面板会自动生效。

## 数据与隐私

- 所有解析、转换、哈希、二维码生成均在浏览器内完成。
- 草稿与偏好写入 `localStorage`，不会上传。
- 「本机 IP 检测」的局域网地址通过 WebRTC 本地获取；公网 IP 需要向 ipify / ipinfo 发起一次查询请求，不会上传本地地址。
- JWT 工具只做解码，**不验证签名**，页面内已明确提示。
- 文件类操作通过 `FileReader` / `ArrayBuffer` 本地读取。

## License

MIT
