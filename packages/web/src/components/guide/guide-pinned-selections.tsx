import { Badge } from "@/components/ui/badge";
import { useHasScrolledPast } from "@/hooks/use-has-scrolled-past";
import {
  GUIDE_PAGE_GUTTER_CLASS,
  GUIDE_PINNED_SELECTIONS_TOP_OFFSET_PX,
  GUIDE_SELECTION_BADGE_CLASS,
} from "@/lib/constants/guide";
import type { GuidePinnedSelectionsProps } from "@/lib/interfaces/guide";
import { cn } from "@/lib/utils";
import { IconAdjustmentsHorizontal } from "@tabler/icons-react";

export function GuidePinnedSelections({
  label,
  items,
  changeLabel,
  setupAnchorId,
}: GuidePinnedSelectionsProps) {
  const hasScrolledPastSetup = useHasScrolledPast(
    setupAnchorId,
    GUIDE_PINNED_SELECTIONS_TOP_OFFSET_PX,
  );
  if (!hasScrolledPastSetup) return null;

  return (
    <div
      role="region"
      aria-label={label}
      className="fixed inset-x-0 top-14 z-20 lg:left-[max(17rem,calc(50vw-23rem))] h-10 border-b bg-background/90 backdrop-blur-sm animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none"
    >
      <div className={cn("flex h-full items-center gap-3 text-sm", GUIDE_PAGE_GUTTER_CLASS)}>
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          <span className="shrink-0 text-foreground/70 max-sm:sr-only">{label}</span>
          {items.map((item) => (
            <Badge key={item} className={cn(GUIDE_SELECTION_BADGE_CLASS, "shrink-0")}>
              {item}
            </Badge>
          ))}
        </div>
        <a
          href={`#${setupAnchorId}`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-sm px-1 font-medium text-primary underline-offset-2 hover:underline"
        >
          <IconAdjustmentsHorizontal aria-hidden className="size-4" />
          {changeLabel}
        </a>
      </div>
    </div>
  );
}
