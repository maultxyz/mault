import { MobileListSkeleton } from "@/components/mobile-list-skeleton";
import { SkeletonStatus } from "@/components/skeleton-status";
import { StatGroupSkeleton } from "@/components/stat-group-skeleton";
import { TableSkeleton } from "@/components/table-skeleton";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  LISTINGS_COLLECTIONS_SKELETON_COLUMNS,
  LISTINGS_COLLECTIONS_SKELETON_ROWS,
  LISTINGS_FIGURES_GRID_CLASSES,
  LISTINGS_FIGURES_SKELETON_TILES,
  LISTINGS_MARKETPLACES_SKELETON_COLUMNS,
  LISTINGS_MARKETPLACES_SKELETON_ROWS,
} from "@/lib/constants/listings";

export function ListingsSkeleton() {
  const isMobile = useIsMobile();
  const figures = (
    <StatGroupSkeleton
      tiles={LISTINGS_FIGURES_SKELETON_TILES}
      gridClassName={LISTINGS_FIGURES_GRID_CLASSES[LISTINGS_FIGURES_SKELETON_TILES]}
      hasDetails
      prominent
    />
  );
  if (isMobile) {
    return (
      <>
        {figures}
        <MobileListSkeleton rows={LISTINGS_MARKETPLACES_SKELETON_ROWS} hasTrailing rowClassName="py-3" />
      </>
    );
  }
  return (
    <SkeletonStatus className="flex flex-col gap-3">
      {figures}
      <TableSkeleton
        columns={LISTINGS_MARKETPLACES_SKELETON_COLUMNS}
        rows={LISTINGS_MARKETPLACES_SKELETON_ROWS}
        rowClassName="min-h-12"
      />
      <TableSkeleton columns={LISTINGS_COLLECTIONS_SKELETON_COLUMNS} rows={LISTINGS_COLLECTIONS_SKELETON_ROWS} />
    </SkeletonStatus>
  );
}
