import { MarketingSectionHeader } from "@/components/marketing-section-header";
import {
  MARKETING_CONTAINER_CLASS,
  MARKETING_WIDE_PANEL_CLASS,
} from "@/lib/constants/marketing-pages";
import type { MarketingClosingPanelProps } from "@/lib/interfaces/marketing-page";
import { cn } from "@/lib/utils";

export function MarketingClosingPanel({ heading, subtitle, children }: MarketingClosingPanelProps) {
  return (
    <section
      className={cn(MARKETING_WIDE_PANEL_CLASS, "dark marketing-dark-glow mb-10 text-foreground md:mb-16")}
    >
      <div
        className={cn(
          MARKETING_CONTAINER_CLASS,
          "flex flex-col items-center gap-8 pt-20 pb-44 md:pt-28 md:pb-52",
        )}
      >
        <MarketingSectionHeader heading={heading} subtitle={subtitle} />
        <div className="flex flex-wrap justify-center gap-1.5">{children}</div>
      </div>
    </section>
  );
}
