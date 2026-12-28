import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import { PickWalkSkeleton } from "@/features/business/components/pick-walk-skeleton";
import { ReportFiguresSkeleton } from "@/features/business/components/report-figures";
import { useIsMobile } from "@/hooks/use-is-mobile";

export function OrderDetailSkeleton() {
  const isMobile = useIsMobile();
  return (
    <SkeletonStatus className="flex flex-1 flex-col gap-4 md:gap-3">
      <div className="-mx-4 -mt-4 flex flex-wrap items-start justify-between gap-2 border-b px-4 py-2 md:-mx-3 md:-mt-2 md:px-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-5 w-14 rounded-sm" />
          </div>
          <Skeleton className="h-3 w-56 max-w-full" />
        </div>
        <div className="flex items-center gap-1.5">
          <Skeleton className="size-7 rounded-lg max-md:size-10" />
          <Skeleton className="h-7 w-28 rounded-lg max-md:h-10" />
        </div>
      </div>
      <ReportFiguresSkeleton tiles={isMobile ? 3 : 4} />
      <PickWalkSkeleton />
    </SkeletonStatus>
  );
}
