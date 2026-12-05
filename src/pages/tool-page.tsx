import type { Tool } from "@/lib/tools";
import { ToolLayout } from "@/components/tool-layout";

export default function ToolPage({ tool }: { tool: Tool }) {
  const Component = tool.component;
  return (
    <ToolLayout tool={tool}>
      <Component />
    </ToolLayout>
  );
}
