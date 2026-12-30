"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { builtinCategories, builtinTools, type ToolMeta } from "@/lib/tools-meta";
import { pluginTools } from "@/plugins/registry.generated";
import { ToolLoading } from "@/components/tool-loading";

export type { ToolMeta };

export interface Tool extends ToolMeta {
  /** 来自插件（而非内置工具）。 */
  plugin?: string;
  component: ComponentType;
}

const builtinComponents: Record<string, ComponentType> = {
  json: dynamic(() => import("@/tools/json"), { ssr: false, loading: ToolLoading }),
  base64: dynamic(() => import("@/tools/base64"), { ssr: false, loading: ToolLoading }),
  url: dynamic(() => import("@/tools/url"), { ssr: false, loading: ToolLoading }),
  password: dynamic(() => import("@/tools/password"), { ssr: false, loading: ToolLoading }),
  uuid: dynamic(() => import("@/tools/uuid"), { ssr: false, loading: ToolLoading }),
  qrcode: dynamic(() => import("@/tools/qrcode"), { ssr: false, loading: ToolLoading }),
  regex: dynamic(() => import("@/tools/regex"), { ssr: false, loading: ToolLoading }),
  diff: dynamic(() => import("@/tools/diff"), { ssr: false, loading: ToolLoading }),
  jwt: dynamic(() => import("@/tools/jwt"), { ssr: false, loading: ToolLoading }),
  hash: dynamic(() => import("@/tools/hash"), { ssr: false, loading: ToolLoading }),
  timestamp: dynamic(() => import("@/tools/timestamp"), { ssr: false, loading: ToolLoading }),
  color: dynamic(() => import("@/tools/color"), { ssr: false, loading: ToolLoading }),
  ip: dynamic(() => import("@/tools/ip"), { ssr: false, loading: ToolLoading }),
  radix: dynamic(() => import("@/tools/radix"), { ssr: false, loading: ToolLoading }),
};

export const tools: Tool[] = [
  ...builtinTools.map((meta) => {
    const component = builtinComponents[meta.id];
    if (!component) throw new Error(`内置工具 ${meta.id} 缺少组件入口`);
    return { ...meta, component };
  }),
  ...pluginTools,
];

export const toolMap = new Map(tools.map((tool) => [tool.id, tool]));

/** 内置分类在前，插件新增的分类追加在后。 */
export const categories: { name: string; label: string }[] = [
  ...builtinCategories.map((name) => ({ name, label: name })),
  ...[...new Set(pluginTools.map((tool) => tool.category))]
    .filter((name) => !builtinCategories.includes(name as (typeof builtinCategories)[number]))
    .map((name) => ({ name, label: name })),
];

export function searchTools(query: string): Tool[] {
  const q = query.trim().toLowerCase();
  if (!q) return tools;
  return tools.filter((tool) => {
    const haystack = [
      tool.name,
      tool.tagline,
      tool.description,
      tool.category,
      ...tool.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return q.split(/\s+/).every((part) => haystack.includes(part));
  });
}
