import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { CardImage } from "@/components/card-image";
import { ScanPhoto } from "@/components/scan-photo";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { MobileSessionStats } from "@/features/scanner/components/mobile-session-stats";
import { usePriceSource } from "@/hooks/use-price-source";
import { collectionViewPath } from "@/lib/constants/collections";
import { appLocale } from "@/lib/format";
import { MOBILE_LIST_CLASS, MOBILE_LIST_ROW_CLASS, MOBILE_SCAN_PILE_PATH } from "@/lib/constants/nav";
import { unmatchedCardsPath } from "@/lib/constants/scanner";
import { scannedCardDetailsPath } from "@/features/scanner/lib/scanned-card-details-path";
import type { MobileSessionScansSheetProps } from "@/lib/interfaces/scanner";
import { IconAlbum, IconAlertTriangle, IconScan } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function MobileSessionScansSheet({
  open,
  onOpenChange,
  collectionGuid,
  catalogGameKey,
  entries,
  collectionName,
}: MobileSessionScansSheetProps) {
  const { t } = useTranslation("scanner");
  const showsStats = useFeatureFlag("mobileScanTools");
  const { priceOf, format } = usePriceSource();
  const visibleEntries = entries.filter((entry) => entry.saveState !== "removed");

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[85dvh]">
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div>
            <DrawerTitle className="font-heading text-base font-semibold text-foreground">
              {t("mobileScan.session.title")}
            </DrawerTitle>
            <p className="text-sm text-foreground/70">
              {t("mobileScan.session.count", { count: visibleEntries.length })}
            </p>
          </div>
          {showsStats && visibleEntries.length > 0 && (
            <MobileSessionStats
              entries={visibleEntries}
              gameKey={catalogGameKey}
              collectionName={collectionName}
            />
          )}
          {visibleEntries.length === 0 ? (
            <EmptyState size="compact" icon={IconScan} title={t("mobileScan.session.empty")} />
          ) : (
            <div className={MOBILE_LIST_CLASS}>
              {visibleEntries.map((entry) => {
                const price = entry.card
                  ? priceOf(
                      entry.card,
                      { isFoil: entry.isFoil, foilType: entry.foilType, stamp: entry.stamp },
                      entry.condition,
                    )
                  : null;
                return (
                  <Link
                    key={entry.scanId}
                    to={
                      scannedCardDetailsPath(entry, catalogGameKey) ??
                      (entry.collectionGuid ? unmatchedCardsPath(entry.collectionGuid) : MOBILE_SCAN_PILE_PATH)
                    }
                    className={MOBILE_LIST_ROW_CLASS}
                  >
                    <span className="relative aspect-[2.5/3.5] w-10 shrink-0 overflow-hidden rounded-sm bg-muted">
                      {entry.card?.image?.small ? (
                        <CardImage src={entry.card.image.small} alt="" className="absolute inset-0" />
                      ) : (
                        <ScanPhoto src={entry.capturedImageUrl} alt="" className="absolute inset-0" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1 truncate font-semibold">
                        {(entry.lowConfidence || !entry.card) && (
                          <IconAlertTriangle aria-hidden className="size-3.5 shrink-0 text-warning-foreground" />
                        )}
                        <span className="truncate">
                          {entry.card?.name ?? t("mobileScan.panel.unmatchedTitle")}
                        </span>
                      </span>
                      <span className="block truncate text-xs font-normal text-foreground/70">
                        {[
                          entry.binNumber != null
                            ? t("mobileScan.bin", { number: entry.binNumber })
                            : null,
                          entry.card?.setName,
                          entry.lowConfidence ? t("mobileScan.result.checkMatch") : null,
                          t(`mobileScan.panel.saveState.${entry.saveState}`),
                          new Date(entry.scannedAt).toLocaleTimeString(appLocale(), {
                            hour: "numeric",
                            minute: "2-digit",
                          }),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    {price != null && (
                      <span className="shrink-0 text-sm font-semibold tabular-nums">
                        {format(price)}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
          {collectionGuid && (
            <Button
              variant="outline"
              className="shrink-0"
              nativeButton={false}
              render={<Link to={collectionViewPath(collectionGuid)} />}
            >
              <IconAlbum />
              {t("mobileScan.session.openCollection")}
            </Button>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
