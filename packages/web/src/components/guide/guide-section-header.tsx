import { AnchorLinkButton } from "@/components/guide/anchor-link-button";
import { GUIDE_SECTION_TITLE_CLASS } from "@/lib/constants/guide";
import type { GuideSectionHeaderProps } from "@/lib/interfaces/guide";
import { cn } from "@/lib/utils";

export function GuideSectionHeader({
  id,
  step,
  heading,
  aside,
  children,
}: GuideSectionHeaderProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="group/anchor flex items-baseline justify-between gap-4">
        <h2 className={cn(GUIDE_SECTION_TITLE_CLASS, "min-w-0")}>
          <span className="text-primary tabular-nums">{step}.</span> {heading}
        </h2>
        <div className="flex shrink-0 items-center gap-2 font-heading text-sm text-foreground/70">
          {aside}
          <AnchorLinkButton id={id} className="-my-2" />
        </div>
      </div>
      {children}
    </div>
  );
}
