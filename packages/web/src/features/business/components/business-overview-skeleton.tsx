import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BUSINESS_OVERVIEW_FLOW_GRID_CLASS,
  BUSINESS_OVERVIEW_LIST_CLASS,
  BUSINESS_OVERVIEW_PANEL_GRID_CLASS,
  BUSINESS_OVERVIEW_SKELETON_TILES,
  BUSINESS_OVERVIEW_STAT_GRID_CLASS,
  BUSINESS_OVERVIEW_TODO_SKELETON_ROWS,
} from "@/lib/constants/business";
import { STAT_TILE_CLASS, STAT_TILE_GRID_CLASS } from "@/lib/constants/ui";
import { cn } from "@/lib/utils";
import { BUSINESS_STAGES } from "@magic-vault/shared";

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-2 md:gap-1.5">
      <Skeleton className="h-5 w-20 md:h-4" />
      <div className={BUSINESS_OVERVIEW_LIST_CLASS}>
        {Array.from({ length: BUSINESS_OVERVIEW_TODO_SKELETON_ROWS }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 px-3 py-3 md:gap-2 md:px-2.5 md:py-2">
            <Skeleton className="size-4 shrink-0" />
            <Skeleton className="h-3.5 w-48 max-w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function FiguresSkeleton() {
  return (
    <div className="flex flex-col gap-3 md:gap-2">
      <Skeleton className="h-5 w-28 md:h-4" />
      <div
        className={cn(
          STAT_TILE_GRID_CLASS,
          BUSINESS_OVERVIEW_STAT_GRID_CLASS[BUSINESS_OVERVIEW_SKELETON_TILES],
        )}
      >
        {Array.from({ length: BUSINESS_OVERVIEW_SKELETON_TILES }).map((_, index) => (
          <div key={index} className={cn(STAT_TILE_CLASS, "gap-2 md:gap-1.5")}>
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-7 w-24 md:h-6" />
            <Skeleton className="h-2.5 w-20" />
          </div>
        ))}
      </div>
      <div className={cn("grid gap-3 md:gap-2", BUSINESS_OVERVIEW_PANEL_GRID_CLASS[2])}>
        {["chart", "list"].map((panel) => (
          <div key={panel} className="flex flex-col gap-4 rounded-card border bg-card p-5 md:gap-2 md:p-2.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-44 w-full rounded-md md:h-36" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function BusinessOverviewSkeleton() {
  return (
    <SkeletonStatus className="flex flex-col gap-8 md:gap-5">
      <div
        className={cn(
          "grid rounded-card border bg-card p-1.5 md:p-1",
          BUSINESS_OVERVIEW_FLOW_GRID_CLASS[BUSINESS_STAGES.length],
        )}
      >
        {BUSINESS_STAGES.map((stage) => (
          <div key={stage} className="flex items-center gap-3 px-2 py-2 md:flex-col md:items-start md:gap-2">
            <Skeleton className="size-8 shrink-0 rounded-full md:size-7" />
            <div className="flex flex-1 items-center justify-between gap-3 md:flex-col md:items-start md:gap-1.5 md:py-0.5">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-6 md:gap-3 lg:grid-cols-2">
        <ListSkeleton />
        <ListSkeleton />
      </div>
      <FiguresSkeleton />
      <FiguresSkeleton />
    </SkeletonStatus>
  );
}
