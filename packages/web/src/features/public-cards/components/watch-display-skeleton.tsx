import { Skeleton } from "@/components/ui/skeleton";
import {
  WATCH_DISPLAY_ART_BOX_CLASS,
  WATCH_DISPLAY_ART_CLASS,
  WATCH_DISPLAY_BOTTOM_CLASS,
  WATCH_DISPLAY_DETAILS_CLASS,
  WATCH_DISPLAY_LAYOUT_CLASS,
  WATCH_DISPLAY_QR_CLASS,
  WATCH_DISPLAY_RECENT_CARD_COUNT,
  WATCH_DISPLAY_RECENT_FILL_CLASS,
  WATCH_DISPLAY_RECENT_GRID_CLASS,
  WATCH_DISPLAY_RECENT_SECTION_CLASS,
} from "@/lib/constants/public-cards";
import { cn } from "@/lib/utils";

export function WatchDisplaySkeleton() {
  return (
    <div aria-hidden className={WATCH_DISPLAY_LAYOUT_CLASS}>
      <div className={WATCH_DISPLAY_ART_BOX_CLASS}>
        <Skeleton className={WATCH_DISPLAY_ART_CLASS} />
      </div>
      <div className={WATCH_DISPLAY_DETAILS_CLASS}>
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-(--display-title) w-3/4" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-(--display-title) w-1/3" />
      </div>
      <Skeleton className={cn(WATCH_DISPLAY_QR_CLASS, "aspect-square rounded-lg display-fit:block")} />
      <div className={cn(WATCH_DISPLAY_BOTTOM_CLASS, WATCH_DISPLAY_RECENT_SECTION_CLASS)}>
        <Skeleton className="h-4 w-28" />
        <div className={WATCH_DISPLAY_RECENT_FILL_CLASS}>
          <div className={WATCH_DISPLAY_RECENT_GRID_CLASS}>
            {Array.from({ length: WATCH_DISPLAY_RECENT_CARD_COUNT }, (_, index) => (
              <Skeleton key={index} className="aspect-[5/7] w-full rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
