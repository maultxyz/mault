import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobileListSkeleton } from "@/components/mobile-list-skeleton";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { PricingReviewTable } from "@/features/business/components/pricing-review-table";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { BUSINESS_TABLE_SKELETON_ROWS, PRICING_REVIEW_SKELETON_COLUMNS } from "@/lib/constants/business";
import type { PricingReviewListProps } from "@/lib/interfaces/business";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function PricingReviewList({
  heading,
  description,
  toolbar,
  rows,
  isError,
  onRetry,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  pagination,
  children,
  ...table
}: PricingReviewListProps) {
  const { t } = useTranslation("business");
  const headingId = useId();
  const isMobile = useIsMobile();
  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 pb-1">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id={headingId} className="font-heading text-base font-semibold">
            {heading}
          </h2>
          <p className="max-w-prose text-sm text-pretty text-foreground/70">{description}</p>
        </div>
        {toolbar && <div className="flex flex-wrap items-center gap-1.5">{toolbar}</div>}
      </div>
      {children}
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
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        <>
          <PricingReviewTable rows={rows} {...table} />
          {pagination && <ListPagination alignsEnd pagination={pagination} />}
        </>
      )}
    </section>
  );
}
