import { StatGroup } from "@/components/stat-group";
import { Skeleton } from "@/components/ui/skeleton";
import { REPORT_FIGURES_GRID_CLASS, REPORT_FIGURES_UNCOMPACTED_TILE_COUNT } from "@/lib/constants/business";
import { STAT_TILE_CLASS, STAT_TILE_COMPACT_PHONE_GRID_CLASS, STAT_TILE_GRID_CLASS } from "@/lib/constants/ui";
import type { ReportFiguresProps, ReportFiguresSkeletonProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";

export function ReportFigures({ heading, tiles, dataTour }: ReportFiguresProps) {
  return (
    <StatGroup
      heading={heading}
      isHeadingHidden
      dataTour={dataTour}
      gridClassName={
        REPORT_FIGURES_GRID_CLASS[tiles.length as keyof typeof REPORT_FIGURES_GRID_CLASS]
      }
      tiles={tiles}
      isCompactOnPhones={tiles.length !== REPORT_FIGURES_UNCOMPACTED_TILE_COUNT}
    />
  );
}

export function ReportFiguresSkeleton({ tiles }: ReportFiguresSkeletonProps) {
  return (
    <div className={cn(
        STAT_TILE_GRID_CLASS,
        REPORT_FIGURES_GRID_CLASS[tiles],
        tiles !== REPORT_FIGURES_UNCOMPACTED_TILE_COUNT && STAT_TILE_COMPACT_PHONE_GRID_CLASS,
      )}>
      {Array.from({ length: tiles }).map((_, index) => (
        <div key={index} className={cn(STAT_TILE_CLASS, "gap-2 md:gap-1.5")}>
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-5 w-20 md:h-4" />
        </div>
      ))}
    </div>
  );
}
