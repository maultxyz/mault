import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import { PUBLIC_CARD_DETAIL_SKELETON_FIELD_ROWS } from "@/lib/constants/public-cards";

export function PublicCardDetailSkeleton() {
  return (
    <SkeletonStatus className="@container">
      <div className="mx-auto grid max-w-5xl gap-5 @xl:grid-cols-[15rem_minmax(0,1fr)] @4xl:grid-cols-[20rem_minmax(0,1fr)] @4xl:gap-8">
        <Skeleton className="aspect-[2.5/3.5] w-full rounded-xl @max-xl:mx-auto @max-xl:max-w-60" />
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-6 w-56 max-w-full" />
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-7 w-24" />
          </div>
          <Skeleton className="h-24 w-full rounded-card" />
          <div className="flex flex-col gap-2">
            {Array.from({ length: PUBLIC_CARD_DETAIL_SKELETON_FIELD_ROWS }).map((_, index) => (
              <Skeleton key={index} className="h-4 w-64 max-w-full" />
            ))}
          </div>
        </div>
      </div>
    </SkeletonStatus>
  );
}
