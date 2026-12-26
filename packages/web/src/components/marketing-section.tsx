import { MarketingSectionHeader } from "@/components/marketing-section-header";
import { MARKETING_CONTAINER_CLASS } from "@/lib/constants/marketing-pages";
import type { MarketingSectionProps } from "@/lib/interfaces/marketing-page";
import { cn } from "@/lib/utils";

export function MarketingSection({ id, heading, subtitle, children }: MarketingSectionProps) {
  return (
    <section id={id} className={cn(MARKETING_CONTAINER_CLASS, "scroll-mt-14 py-16 md:py-24")}>
      <MarketingSectionHeader heading={heading} subtitle={subtitle} />
      <div className="mt-10 md:mt-14">{children}</div>
    </section>
  );
}
