import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";

/** 工具运行位置：只在浏览器，还是依赖服务端插件。 */
export type ToolRuntime = "client" | "server";

/** 插件在首页展示的工具卡片元数据。 */
export interface PluginToolManifest {
  name: string;
  tagline: string;
  description: string;
  category: string;
  /** lucide-react 的图标名，例如 `Share2`。 */
  icon: string;
  keywords: string[];
  /** 卡片渐变，例如 `from-amber-500 to-orange-500`。 */
  accent?: string;
  /** 工作区型工具：自行铺满剩余高度并管理内部滚动。 */
  workspace?: boolean;
  /** 前端入口，相对插件目录，例如 `web/index.tsx`。 */
  entry: string;
}

export interface PluginRouteRef {
  /** App Router 路径，例如 `raw/[id]`。 */
  path: string;
  /** 相对插件目录的 route handler 文件。 */
  source: string;
}

export interface PluginServerManifest {
  /** 扫描该目录下所有名为 `route.ts` 的文件，挂载到 `/api/p/<id>/` 下。 */
  routes?: string;
  /** 额外挂到站点根路径的路由，例如短链 `/raw/[id]`。 */
  rootRoutes?: PluginRouteRef[];
  /** 服务端启动钩子模块，需导出 `register()`；由宿主 instrumentation 调用。 */
  init?: string;
}

export interface PluginMcpManifest {
  /** 相对插件目录的 MCP 入口，需导出 `tools` 数组。 */
  entry: string;
}

export interface PluginPageRef {
  /** App Router 页面路径，例如 `s/[id]`。 */
  path: string;
  /** 相对插件目录的页面组件（default export）。 */
  source: string;
}

/** `plugins/<id>/plugin.json` 的结构。 */
export interface PluginManifest {
  id: string;
  name: string;
  version?: string;
  description?: string;
  /**
   * 运行位置。`server` 表示依赖服务端，纯静态构建（GitHub Pages）时整个插件会被剔除。
   */
  runtime: ToolRuntime;
  tool?: PluginToolManifest;
  server?: PluginServerManifest;
  mcp?: PluginMcpManifest;
  pages?: PluginPageRef[];
}

/** codegen 生成的客户端工具条目。 */
export interface PluginTool {
  id: string;
  plugin: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  icon: LucideIcon;
  keywords: string[];
  accent: string;
  workspace?: boolean;
  runtime: ToolRuntime;
  component: ComponentType;
}
