import { Skeleton } from "@/components/ui/skeleton";
import { STORAGE_LABEL_LOCATION_SKELETON_ROWS } from "@/lib/constants/skeletons";

export function StorageLabelSelectionSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <div className="flex h-5 items-center">
          <Skeleton className="h-3.5 w-24" />
        </div>
        <Skeleton className="h-11 w-full rounded-lg md:h-7 md:w-56" />
      </div>
      <div className="flex flex-col gap-1 rounded-card border bg-card p-2">
        <div className="flex items-center justify-between gap-1.5 pl-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-10 w-20 rounded-lg md:h-7" />
        </div>
        {Array.from({ length: STORAGE_LABEL_LOCATION_SKELETON_ROWS }).map((_, index) => (
          <div key={index} className="flex h-8 items-center gap-2 px-2">
            <Skeleton className="size-4 shrink-0 rounded-sm" />
            <Skeleton className="h-3.5 w-2/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
