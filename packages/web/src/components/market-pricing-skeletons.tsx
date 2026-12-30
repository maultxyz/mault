import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import { CARD_CONDITIONS, ORG_PRICE_SOURCES } from "@magic-vault/shared";

export function PriceSourceToggleSkeleton() {
  return (
    <SkeletonStatus className="flex gap-2">
      {ORG_PRICE_SOURCES.map((source) => (
        <Skeleton key={source} className="h-14 w-36 rounded-lg" />
      ))}
    </SkeletonStatus>
  );
}

export function ConditionMultipliersSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      <div className="divide-y rounded-lg border">
        {CARD_CONDITIONS.map((condition) => (
          <div key={condition} className="flex items-center justify-between gap-3 px-3 py-2">
            <Skeleton className="h-3.5 w-28" />
            <span className="flex items-center gap-2">
              <Skeleton className="h-11 w-20 rounded-lg md:h-7" />
              <Skeleton className="h-3 w-3" />
            </span>
          </div>
        ))}
      </div>
      <Skeleton className="h-2.5 w-2/3" />
    </div>
  );
}
