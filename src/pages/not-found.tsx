import { ArrowLeft, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <SearchX className="size-7" />
      </div>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">页面不存在</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          你访问的工具可能已被移动或删除。
        </p>
      </div>
      <Button asChild variant="outline">
        <a href="#/">
          <ArrowLeft />
          返回首页
        </a>
      </Button>
    </div>
  );
}
