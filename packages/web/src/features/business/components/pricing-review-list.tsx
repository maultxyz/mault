import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { ListSearchInput } from "@/components/list-search-input";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobileListSkeleton } from "@/components/mobile-list-skeleton";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { Badge } from "@/components/ui/badge";
import { PricingReviewTable } from "@/features/business/components/pricing-review-table";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { BUSINESS_TABLE_SKELETON_ROWS, PRICING_REVIEW_SKELETON_COLUMNS } from "@/lib/constants/business";
import type { PricingReviewListProps } from "@/lib/interfaces/business";
import { BUSINESS_LIST_SEARCH_MAX_LENGTH, formatCompactNumber } from "@magic-vault/shared";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function PricingReviewList({
  heading,
  description,
  count,
  search,
  onSearch,
  isFiltered = false,
  filter,
  actions,
  rows,
  isError,
  onRetry,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  pagination,
  notice,
  children,
  ...table
}: PricingReviewListProps) {
  const { t, i18n } = useTranslation("business");
  const headingId = useId();
  const isMobile = useIsMobile();
  const isNarrowed = isFiltered || search.trim() !== "";
  const showsControls = isNarrowed || !!rows?.length;
  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">
          <div className="flex items-center gap-1.5 max-md:sr-only">
            <h2 id={headingId} className="font-heading text-base font-semibold">
              {heading}
            </h2>
            {!!count && (
              <Badge variant="secondary" className="tabular-nums">
                <span aria-hidden="true">{formatCompactNumber(count, i18n.language)}</span>
                <span className="sr-only">{t("pricingWorkspace.rail.cardCount", { count })}</span>
              </Badge>
            )}
          </div>
          <p className="text-xs text-pretty text-foreground/70">{description}</p>
        </div>
        {(showsControls || actions) && (
          <div className="flex flex-wrap items-center gap-1.5 max-md:w-full">
            {showsControls && (
              <>
                <div className="flex max-md:w-full">
                  <ListSearchInput
                    value={search}
                    onChange={onSearch}
                    placeholder={t("reports.pricing.searchPlaceholder")}
                    maxLength={BUSINESS_LIST_SEARCH_MAX_LENGTH}
                  />
                </div>
                {filter}
              </>
            )}
            {actions}
          </div>
        )}
      </div>
      {notice}
      {isError && !rows ? (
        <LoadErrorCallout message={t("errors.loadFailed")} onRetry={onRetry} />
      ) : !rows ? (
        <SkeletonStatus>
          {isMobile ? (
            <MobileListSkeleton rows={BUSINESS_TABLE_SKELETON_ROWS} leading="none" />
          ) : (
            <TableSkeleton columns={PRICING_REVIEW_SKELETON_COLUMNS} rows={BUSINESS_TABLE_SKELETON_ROWS} />
          )}
        </SkeletonStatus>
      ) : rows.length === 0 ? (
        <EmptyState
          className="rounded-card border bg-card"
          icon={emptyIcon}
          title={isNarrowed ? t("priceWarnings.noResults") : emptyTitle}
          description={isNarrowed ? undefined : emptyDescription}
        />
      ) : (
        <>
          <PricingReviewTable rows={rows} {...table} />
          {pagination && <ListPagination alignsEnd pagination={pagination} />}
        </>
      )}
      {children}
    </section>
  );
}
