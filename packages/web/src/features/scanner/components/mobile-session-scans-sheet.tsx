import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { CardImage } from "@/components/card-image";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { MobileListSkeleton } from "@/components/mobile-list-skeleton";
import { collectionCardsPageQueryOptions } from "@/features/collections/api/collection-cards";
import { usePriceSource } from "@/hooks/use-price-source";
import { ALL_CARDS_QUERY } from "@/lib/constants/card-filters";
import { collectionViewPath } from "@/lib/constants/collections";
import {
  MOBILE_LIST_CLASS,
  MOBILE_LIST_ROW_CLASS,
} from "@/lib/constants/nav";
import { collectionCardPath } from "@/lib/constants/scanner";
import type { MobileSessionScansSheetProps } from "@/lib/interfaces/scanner";
import { IconAlbum, IconScan } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { appLocale } from "@/lib/format";

export function MobileSessionScansSheet({
  open,
  onOpenChange,
  collectionGuid,
  count,
}: MobileSessionScansSheetProps) {
  const { t } = useTranslation("scanner");
  const { priceOf, format } = usePriceSource();
  const { data, isPending } = useQuery({
    ...collectionCardsPageQueryOptions(collectionGuid, ALL_CARDS_QUERY, 0),
    enabled: open && !!collectionGuid && count > 0,
  });
  const items = (data?.items ?? []).slice(0, count);

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[85dvh]">
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div>
            <DrawerTitle className="font-heading text-base font-semibold text-foreground">
              {t("mobileScan.session.title")}
            </DrawerTitle>
            <p className="text-sm text-foreground/70">
              {t("mobileScan.session.count", { count })}
            </p>
          </div>
          {count === 0 ? (
            <EmptyState
              size="compact"
              icon={IconScan}
              title={t("mobileScan.session.empty")}
            />
          ) : isPending ? (
            <MobileListSkeleton
              rows={Math.min(count, 5)}
              leading="thumbnail"
              hasTrailing
            />
          ) : (
            <div className={MOBILE_LIST_CLASS}>
              {items.map((entry) => {
                const price = priceOf(
                  entry.card,
                  { isFoil: entry.isFoil, foilType: entry.foilType },
                  entry.condition,
                );
                return (
                  <Link
                    key={entry.scanId}
                    to={collectionCardPath(collectionGuid ?? "", entry.scanId)}
                    className={MOBILE_LIST_ROW_CLASS}
                  >
                    <span className="relative aspect-[2.5/3.5] w-10 shrink-0 overflow-hidden rounded-sm bg-muted">
                      <CardImage
                        src={entry.card.image?.small}
                        alt=""
                        className="absolute inset-0"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {entry.card.name}
                      </span>
                      <span className="block truncate text-xs font-normal text-foreground/70">
                        {[
                          entry.binNumber != null
                            ? t("mobileScan.bin", { number: entry.binNumber })
                            : null,
                          entry.card.setName,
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
