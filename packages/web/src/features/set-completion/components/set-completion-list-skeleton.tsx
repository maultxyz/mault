import { MobileListSkeleton } from "@/components/mobile-list-skeleton";
import { SkeletonStatus } from "@/components/skeleton-status";
import { StatGroupSkeleton } from "@/components/stat-group-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { COLLECTIONS_GRID_CLASS } from "@/lib/constants/collections";
import { SET_COMPLETION_SKELETON_ROWS } from "@/lib/constants/set-completion";

export function SetCompletionListSkeleton() {
  const isMobile = useIsMobile();
  return (
    <SkeletonStatus className="flex flex-col gap-4 md:gap-2">
      <Skeleton className="h-11 w-full rounded-lg md:h-7" />
      <StatGroupSkeleton tiles={3} gridClassName="grid-cols-3" />
      {isMobile ? (
        <MobileListSkeleton rows={SET_COMPLETION_SKELETON_ROWS} hasTrailing rowClassName="min-h-16" />
      ) : (
        <div className={COLLECTIONS_GRID_CLASS}>
          {Array.from({ length: SET_COMPLETION_SKELETON_ROWS }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-card border bg-card">
              <Skeleton className="h-32 rounded-none" />
              <div className="flex flex-col gap-2 border-t px-3 py-2">
                <Skeleton className="h-4 w-40 max-w-full" />
                <Skeleton className="h-1.5 w-full rounded-full" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </div>
      )}
    </SkeletonStatus>
  );
}
