import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import { ReportFiguresSkeleton } from "@/features/business/components/report-figures";
import { REPORT_PAGE_STACK_CLASS } from "@/lib/constants/business";

export function SpotCheckSkeleton() {
  return (
    <SkeletonStatus className={REPORT_PAGE_STACK_CLASS}>
      <Skeleton className="h-7 w-28 rounded-lg max-md:h-10" />
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-7 w-20 rounded-lg max-md:h-10" />
      </div>
      <ReportFiguresSkeleton tiles={4} />
      <div className="flex flex-col gap-3 rounded-card border bg-card p-4 md:gap-2 md:p-2.5">
        <div className="flex items-center justify-between gap-1.5">
          <Skeleton className="size-7 rounded-lg max-md:size-10" />
          <Skeleton className="h-3 w-16" />
          <Skeleton className="size-7 rounded-lg max-md:size-10" />
        </div>
        <div className="grid grid-cols-2 gap-4 md:w-lg">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-1">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="aspect-[2.5/3.5] w-full rounded-md" />
            </div>
          ))}
        </div>
        <Skeleton className="h-3.5 w-2/3" />
        <div className="flex gap-1.5 md:max-w-80">
          <Skeleton className="h-7 flex-1 rounded-lg max-md:h-10" />
          <Skeleton className="h-7 flex-1 rounded-lg max-md:h-10" />
        </div>
      </div>
    </SkeletonStatus>
  );
}
