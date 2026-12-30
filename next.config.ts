import type { NextConfig } from "next";

// 纯静态模式（GitHub Pages）：只保留客户端工具，服务端插件由 codegen 剔除。
const isStatic = process.env.SPARROW_STATIC === "1";
// 部署到子路径时设置，例如 GitHub Pages 的 /sparrow-tools。
const basePath = process.env.SPARROW_BASE_PATH ?? "";

const config: NextConfig = {
  basePath: basePath || undefined,
  // 插件前端需要知道子路径，才能拼出正确的 API 地址。
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  output: isStatic ? "export" : "standalone",
  trailingSlash: isStatic,
  images: { unoptimized: true },
  serverExternalPackages: ["better-sqlite3"],
  // 不要让 next dev/build 往仓库里写 AGENTS.md
  agentRules: false,
  devIndicators: { position: "bottom-right" },
  experimental: { agentUpgrade: false },
};

export default config;
