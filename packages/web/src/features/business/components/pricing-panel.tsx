import type { PricingPanelProps, PricingPanelStageProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { useId } from "react";

export function PricingPanel({ heading, badge, description, action, isBoxed = true, children }: PricingPanelProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-4 max-md:rounded-card max-md:border max-md:bg-card max-md:p-5 md:gap-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <h2
              id={headingId}
              className="min-w-0 truncate font-heading text-sm font-semibold md:text-base"
            >
              {heading}
            </h2>
            {badge}
          </div>
          {description && <p className="text-xs text-pretty text-foreground/70">{description}</p>}
        </div>
        {action}
      </div>
      <div
        className={cn(
          "flex min-w-0 flex-col gap-4",
          isBoxed && "md:rounded-card md:border md:bg-card md:p-3",
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function PricingPanelStage({ heading, description, children }: PricingPanelStageProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="grid gap-x-6 gap-y-3 border-t pt-4 md:first:border-t-0 md:first:pt-0 lg:grid-cols-[9rem_minmax(0,1fr)]"
    >
      <div className="flex flex-col gap-0.5">
        <h3 id={headingId} className="text-sm font-semibold">
          {heading}
        </h3>
        {description && <p className="text-xs text-pretty text-foreground/70">{description}</p>}
      </div>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}
