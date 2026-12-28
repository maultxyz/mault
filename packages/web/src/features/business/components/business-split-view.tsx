import type { BusinessSplitViewProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";

export function BusinessSplitView({ list, children, detailClassName }: BusinessSplitViewProps) {
  return (
    <div className="grid min-h-0 flex-1 grid-cols-12 overflow-hidden">
      <section className="col-span-4 flex h-full flex-col gap-2 overflow-hidden border-r bg-muted/50 p-2 lg:col-span-3">
        {list}
      </section>
      <section
        className={cn(
          "col-span-8 flex max-h-full min-h-0 flex-col gap-3 overflow-y-auto px-3 py-2 lg:col-span-9",
          detailClassName,
        )}
      >
        {children}
      </section>
    </div>
  );
}
