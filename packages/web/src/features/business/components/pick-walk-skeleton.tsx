import { Skeleton } from "@/components/ui/skeleton";
import { PickRowsSkeleton } from "@/features/business/components/pick-rows-skeleton";

export function PickWalkSkeleton() {
  return (
    <div className="flex flex-col gap-4 md:gap-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3 md:max-w-sm">
          <Skeleton className="h-3.5 w-32 shrink-0" />
          <Skeleton className="h-1 min-w-12 flex-1 rounded-sm" />
        </div>
        <Skeleton className="h-7 w-28 rounded-lg max-md:h-10" />
      </div>
      <div className="flex flex-col gap-3 rounded-card border bg-card p-4 md:flex-row md:items-center md:p-3">
        <div className="flex min-w-0 flex-1 items-center gap-4 md:gap-3">
          <Skeleton className="aspect-[2.5/3.5] w-20 shrink-0 rounded-sm" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <div className="flex gap-1.5">
          <Skeleton className="h-8 w-28 rounded-lg max-md:h-11 max-md:flex-1" />
          <Skeleton className="h-8 w-36 rounded-lg max-md:h-11 max-md:flex-2" />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <Skeleton className="size-4 shrink-0 rounded-full" />
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="ml-auto h-3 w-10" />
        </div>
        <PickRowsSkeleton hasSpotLine />
      </div>
    </div>
  );
}
