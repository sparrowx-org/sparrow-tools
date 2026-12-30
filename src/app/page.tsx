import { Suspense } from "react";
import { Home } from "@/components/home";

export default function HomePage() {
  return (
    <div className="h-full overflow-y-auto">
      <main className="mx-auto w-full max-w-[1600px] px-3 py-4 sm:px-5 sm:py-5 lg:px-6">
        <Suspense
          fallback={
            <div className="h-72 animate-pulse rounded-2xl border border-border/60 bg-default/30" />
          }
        >
          <Home />
        </Suspense>
      </main>
    </div>
  );
}
