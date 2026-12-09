import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolPage } from "@/components/tool-page";
import { builtinTools } from "@/lib/tools-meta";
import { pluginManifests } from "@/plugins/manifests.generated";

export function generateStaticParams() {
  return [
    ...builtinTools.map((tool) => ({ id: tool.id })),
    ...pluginManifests.filter((plugin) => plugin.tool).map((plugin) => ({ id: plugin.id })),
  ];
}

// 工具列表在构建期确定；未知 ID 直接 404（静态导出也要求关闭动态参数）。
export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const tool =
    builtinTools.find((item) => item.id === id) ??
    pluginManifests.find((plugin) => plugin.id === id)?.tool;
  return { title: tool?.name ?? "页面未找到" };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const known =
    builtinTools.some((tool) => tool.id === id) ||
    pluginManifests.some((plugin) => plugin.tool && plugin.id === id);
  if (!known) notFound();
  return (
    <main className="mx-auto flex h-full w-full max-w-[1440px] flex-col px-4 py-3 sm:px-6">
      <ToolPage id={id} />
    </main>
  );
}
