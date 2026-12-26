import { MARKETING_SECTION_TITLE_CLASS } from "@/lib/constants/marketing-pages";
import type { MarketingSectionHeaderProps } from "@/lib/interfaces/marketing-section-header";

export function MarketingSectionHeader({ heading, subtitle }: MarketingSectionHeaderProps) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-3 text-center">
      <h2 className={MARKETING_SECTION_TITLE_CLASS}>{heading}</h2>
      <p className="max-w-2xl text-base/relaxed text-balance text-foreground/75 md:text-lg/relaxed">
        {subtitle}
      </p>
    </div>
  );
}
