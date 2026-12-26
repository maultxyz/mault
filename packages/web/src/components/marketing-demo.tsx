import { MARKETING_CONTAINER_CLASS } from "@/lib/constants/marketing-pages";
import type { MarketingDemoProps } from "@/lib/interfaces/marketing-page";
import { useId } from "react";

export function MarketingDemo({ title, children }: MarketingDemoProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={MARKETING_CONTAINER_CLASS}>
      <h2 id={headingId} className="sr-only">
        {title}
      </h2>
      <div className="rounded-2xl border bg-foreground/3 p-1.5">
        <div className="rounded-xl border bg-card p-4 md:p-6">{children}</div>
      </div>
    </section>
  );
}
