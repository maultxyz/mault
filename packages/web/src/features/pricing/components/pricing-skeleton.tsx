import { Skeleton } from "@/components/ui/skeleton";
import {
  PRICING_GRID_COLUMNS_CLASS,
  PRICING_SKELETON_BULLET_COUNT,
  PRICING_SKELETON_TABLE_ROW_COUNT,
} from "@/lib/constants/pricing";
import { cn } from "@/lib/utils";
import { PUBLIC_PLAN_KEYS } from "@magic-vault/shared";

export function PricingPlansSkeleton() {
  return (
    <div
      aria-hidden
      className={cn(
        "grid overflow-hidden rounded-2xl border max-md:divide-y md:divide-x",
        PRICING_GRID_COLUMNS_CLASS[PUBLIC_PLAN_KEYS.length],
      )}
    >
      {PUBLIC_PLAN_KEYS.map((plan) => (
        <div key={plan} className="flex flex-col gap-6 p-6 md:p-8">
          <div className="flex flex-col gap-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <div className="flex flex-col gap-3">
            {Array.from({ length: PRICING_SKELETON_BULLET_COUNT }, (_, index) => (
              <Skeleton key={index} className="h-4 w-full" />
            ))}
          </div>
          <Skeleton className="h-9 w-full" />
        </div>
      ))}
    </div>
  );
}

export function PricingComparisonSkeleton() {
  return (
    <div aria-hidden>
      <div className="flex items-center justify-between gap-6">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="mt-4 flex flex-col gap-3 rounded-lg border p-3">
        {Array.from({ length: PRICING_SKELETON_TABLE_ROW_COUNT }, (_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}
