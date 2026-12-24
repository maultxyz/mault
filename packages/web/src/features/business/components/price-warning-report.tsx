import { Callout } from "@/components/callout";
import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { ListSearchInput } from "@/components/list-search-input";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobileListSkeleton } from "@/components/mobile-list-skeleton";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { Button } from "@/components/ui/button";
import { priceWarningsQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import {
  useMarkPriceWarningsReviewed,
  usePriceWarningSummary,
} from "@/features/business/api/use-price-warnings";
import { PriceWarningMobileList } from "@/features/business/components/price-warning-mobile-list";
import { PriceWarningTable } from "@/features/business/components/price-warning-table";
import { CollectionCardDetailDrawer } from "@/features/cards/components/collection-card-detail-drawer";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { BUSINESS_TABLE_SKELETON_ROWS, PRICE_WARNINGS_SKELETON_COLUMNS } from "@/lib/constants/business";
import type { PriceWarningReportProps } from "@/lib/interfaces/business";
import type { CollectionCardReference } from "@/lib/interfaces/cards";
import { BUSINESS_LIST_SEARCH_MAX_LENGTH, type PriceWarningsReviewedInput } from "@magic-vault/shared";
import { IconChecks, IconLock } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PriceWarningReport({ onShowAllChanges }: PriceWarningReportProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId, access } = useBusinessAccess();
  const summary = usePriceWarningSummary();
  const { mutate, isPending: isReviewing } = useMarkPriceWarningsReviewed();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [openCard, setOpenCard] = useState<CollectionCardReference | null>(null);
  const trimmedSearch = search.trim();
  const canView = access?.canViewActivity ?? false;
  const { data, isError, refetch } = useQuery({
    ...priceWarningsQueryOptions(orgId, page, trimmedSearch),
    enabled: !!orgId && canView,
  });

  if (access && !canView) {
    return (
      <Callout variant="info" icon={IconLock}>
        {t("reports.staff.noAccess")}
      </Callout>
    );
  }

  const markReviewed = (input: PriceWarningsReviewedInput) =>
    mutate(input, { onSuccess: () => setPage(1) });
  const latestWarnedAt = summary?.latestWarnedAt;
  const pagination = data
    ? {
        page: data.page,
        pageCount: Math.max(Math.ceil(data.total / data.pageSize), 1),
        from: (data.page - 1) * data.pageSize + 1,
        to: (data.page - 1) * data.pageSize + data.entries.length,
        total: data.total,
        setPage,
      }
    : null;
  const List = isMobile ? PriceWarningMobileList : PriceWarningTable;

  return (
    <div className="flex flex-col gap-4 md:gap-2">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-heading text-sm font-semibold">{t("priceWarnings.heading")}</h2>
          <p className="text-xs text-foreground/70">{t("priceWarnings.description")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <ListSearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder={t("reports.pricing.searchPlaceholder")}
            maxLength={BUSINESS_LIST_SEARCH_MAX_LENGTH}
          />
          {onShowAllChanges && (
            <Button variant="outline" onClick={onShowAllChanges}>
              {t("priceWarnings.showAllChanges")}
            </Button>
          )}
          {access?.canManageSettings && latestWarnedAt && (
            <Button disabled={isReviewing} onClick={() => markReviewed({ warnedUpTo: latestWarnedAt })}>
              <IconChecks />
              {t("priceWarnings.markAllReviewed")}
            </Button>
          )}
        </div>
      </div>
      {isError && !data ? (
        <LoadErrorCallout message={t("errors.loadFailed")} onRetry={() => void refetch()} />
      ) : !data ? (
        <SkeletonStatus>
          {isMobile ? (
            <MobileListSkeleton rows={BUSINESS_TABLE_SKELETON_ROWS} leading="none" hasTrailing />
          ) : (
            <TableSkeleton columns={PRICE_WARNINGS_SKELETON_COLUMNS} rows={BUSINESS_TABLE_SKELETON_ROWS} />
          )}
        </SkeletonStatus>
      ) : data.entries.length === 0 ? (
        <EmptyState
          size="compact"
          icon={IconChecks}
          title={trimmedSearch ? t("priceWarnings.noResults") : t("priceWarnings.empty")}
          description={trimmedSearch ? undefined : t("priceWarnings.emptyDescription")}
        />
      ) : (
        <>
          <List
            entries={data.entries}
            isReviewing={isReviewing}
            onOpenCard={setOpenCard}
            onMarkReviewed={
              access?.canManageSettings ? (warning) => markReviewed({ scanIds: [warning.scanId] }) : null
            }
          />
          {pagination && <ListPagination alignsEnd pagination={pagination} />}
        </>
      )}
      <CollectionCardDetailDrawer
        card={openCard}
        missingCardMessage={t("reports.pricing.cardMissing")}
        onClose={() => setOpenCard(null)}
      />
    </div>
  );
}
