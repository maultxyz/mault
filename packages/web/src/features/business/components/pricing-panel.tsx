import type { PricingPanelProps, PricingPanelStageProps } from "@/lib/interfaces/business";
import { useId } from "react";

export function PricingPanel({ heading, description, action, children }: PricingPanelProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-4 rounded-card border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id={headingId} className="font-heading text-base font-semibold">
            {heading}
          </h2>
          {description && (
            <p className="max-w-prose text-sm text-pretty text-foreground/70">{description}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function PricingPanelStage({ heading, description, children }: PricingPanelStageProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="grid gap-x-6 gap-y-3 border-t pt-4 lg:grid-cols-[9rem_minmax(0,1fr)]"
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
