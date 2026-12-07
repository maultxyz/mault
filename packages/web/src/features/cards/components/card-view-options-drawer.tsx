import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { CardDisplayOptions } from "@/features/cards/components/card-display-options";
import { CardFilterFields } from "@/features/cards/components/card-filter-fields";
import { CardSortOptions } from "@/features/cards/components/card-sort-options";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { CardViewOptionsDrawerProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { IconAdjustmentsHorizontal } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function CardViewOptionsDrawer({
  sortKey,
  onSortChange,
  sortableFields,
  defaultSortLabel,
  activeFilters,
  onFiltersChange,
  activeFilterCount,
  availableRarities,
  availableColors,
  availableFoilTypes,
  filterFacets,
  binCount,
  openBuyGuid,
  unmatchedCount,
  onShowUnmatched,
  viewMode,
  onViewModeChange,
  density,
  onDensityChange,
  groupDuplicates,
  onGroupDuplicatesChange,
  scanTimeline,
  onScanTimelineChange,
  triggerClassName,
}: CardViewOptionsDrawerProps) {
  const { t } = useTranslation("cards");
  const isMobile = useIsMobile();
  const isSorted =
    (scanTimeline ?? "off") === "off" && !!sortKey && sortKey !== "scan-desc";
  const hasDisplayOptions = !!onViewModeChange || !!onGroupDuplicatesChange;
  const label = t("cardToolbar.viewOptions");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Drawer
      direction={isMobile ? "bottom" : "right"}
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <DrawerTrigger asChild>
        <Button
          variant={
            isSorted || activeFilterCount > 0 ? "outline-selected" : "outline"
          }
          size={isMobile ? "icon" : "default"}
          className={cn("shrink-0", triggerClassName)}
          data-tour="card-view-options"
          aria-label={isMobile ? label : undefined}
          title={label}
        >
          <IconAdjustmentsHorizontal />
          {!isMobile && label}
          {!isMobile && activeFilterCount > 0 && (
            <span className="tabular-nums text-foreground/70">
              {activeFilterCount}
            </span>
          )}
        </Button>
      </DrawerTrigger>
      <DrawerContent className="min-h-0">
        <DrawerHeader>
          <DrawerTitle>{label}</DrawerTitle>
        </DrawerHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-6 md:gap-2 overflow-y-auto px-4 pb-2">
          {hasDisplayOptions && (
            <section className="flex flex-col gap-2">
              <h3 className="font-heading text-sm font-semibold">
                {t("cardToolbar.displayHeading")}
              </h3>
              <CardDisplayOptions
                viewMode={viewMode}
                onViewModeChange={onViewModeChange}
                density={density}
                onDensityChange={onDensityChange}
                groupDuplicates={groupDuplicates}
                onGroupDuplicatesChange={onGroupDuplicatesChange}
                scanTimeline={scanTimeline}
                onScanTimelineChange={onScanTimelineChange}
              />
            </section>
          )}
          <section className="flex flex-col gap-2">
            <h3 className="font-heading text-sm font-semibold">
              {t("cardToolbar.sortHeading")}
            </h3>
            {scanTimeline && scanTimeline !== "off" ? (
              <p className="text-xs text-foreground/70">
                {t("cardToolbar.scanTimelineSortNote")}
              </p>
            ) : (
              <CardSortOptions
                sortKey={sortKey}
                onSortChange={onSortChange}
                sortableFields={sortableFields}
                defaultSortLabel={defaultSortLabel}
              />
            )}
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="font-heading text-sm font-semibold">
              {t("cardToolbar.filterHeading")}
            </h3>
            <CardFilterFields
              activeFilters={activeFilters}
              onFiltersChange={onFiltersChange}
              activeFilterCount={activeFilterCount}
              availableRarities={availableRarities}
              availableColors={availableColors}
              availableFoilTypes={availableFoilTypes}
              filterFacets={filterFacets}
              binCount={binCount}
              openBuyGuid={openBuyGuid}
              unmatchedCount={unmatchedCount}
              onShowUnmatched={
                onShowUnmatched &&
                (() => {
                  setIsOpen(false);
                  onShowUnmatched();
                })
              }
            />
          </section>
        </div>
        <DrawerFooter className="pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <DrawerClose asChild>
            <Button>{t("cardToolbar.done")}</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
