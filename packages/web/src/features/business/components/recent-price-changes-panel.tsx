import { LoadErrorCallout } from "@/components/load-error-callout";
import { SettingsSection } from "@/components/settings-section";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { priceChangesQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import {
  PriceChangeAmount,
  PriceChangePrice,
} from "@/features/business/components/price-change-cells";
import { formatDateTime } from "@/features/business/lib/format";
import { CollectionCardDetailDrawer } from "@/features/cards/components/collection-card-detail-drawer";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  OVERVIEW_PRICE_CHANGES_LIMIT,
  PRICING_CHANGES_PATH,
} from "@/lib/constants/business";
import type { CollectionCardReference } from "@/lib/interfaces/cards";
import { IconChevronRight } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function RecentPriceChangesPanel() {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const isPriceChangeHistoryEnabled = useFeatureFlag("priceChangeHistory");
  const { orgId, access } = useBusinessAccess();
  const canView = !isMobile && isPriceChangeHistoryEnabled && (access?.canViewActivity ?? false);
  const [openCard, setOpenCard] = useState<CollectionCardReference | null>(null);
  const changes = useQuery({
    ...priceChangesQueryOptions(orgId, 1, null),
    enabled: !!orgId && canView,
  });

  if (!canView) return null;

  const entries = changes.data?.entries.slice(0, OVERVIEW_PRICE_CHANGES_LIMIT) ?? [];

  return (
    <SettingsSection
      heading={t("overview.priceChanges.heading")}
      description={t("overview.priceChanges.description")}
      action={
        <Button variant="outline" render={<Link to={PRICING_CHANGES_PATH} />} nativeButton={false}>
          {t("overview.priceChanges.link")}
          <IconChevronRight />
        </Button>
      }
    >
      {changes.isPending ? (
        <SkeletonStatus>
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        </SkeletonStatus>
      ) : changes.isError ? (
        <LoadErrorCallout
          message={t("errors.loadFailed")}
          onRetry={() => void changes.refetch()}
        />
      ) : entries.length === 0 ? (
        <p className="text-sm text-foreground/70">{t("overview.priceChanges.empty")}</p>
      ) : (
        <div className="flex flex-col gap-2">
          <ul className="-mx-2 flex flex-col">
            {entries.map((change) => {
              const card =
                change.scanId && change.collectionGuid
                  ? { collectionGuid: change.collectionGuid, scanId: change.scanId }
                  : null;
              const content = (
                <>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">{change.cardName}</span>
                    <span className="text-xs text-foreground/70">
                      {formatDateTime(change.changedAt)}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end text-sm tabular-nums">
                    <span className="flex items-center gap-1">
                      <span className="text-foreground/70">
                        <PriceChangePrice price={change.previousPrice} currency={change.currency} />
                      </span>
                      <span aria-hidden className="text-foreground/70">→</span>
                      <span className="sr-only">{t("overview.priceChanges.to")}</span>
                      <span className="font-medium">
                        <PriceChangePrice price={change.nextPrice} currency={change.currency} />
                      </span>
                    </span>
                    <span className="text-xs">
                      <PriceChangeAmount change={change} />
                    </span>
                  </span>
                </>
              );
              return (
                <li key={change.id}>
                  {card ? (
                    <button
                      type="button"
                      onClick={() => setOpenCard(card)}
                      className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-foreground/6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:gap-2"
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="flex items-center gap-3 px-2 py-1.5 md:gap-2">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-foreground/70">{t("overview.priceChanges.tcgplayerHint")}</p>
        </div>
      )}
      <CollectionCardDetailDrawer
        card={openCard}
        missingCardMessage={t("reports.pricing.cardMissing")}
        onClose={() => setOpenCard(null)}
      />
    </SettingsSection>
  );
}
