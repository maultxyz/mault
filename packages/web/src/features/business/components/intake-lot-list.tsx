import { CompactPrice } from "@/components/compact-value";
import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SidebarListSkeleton } from "@/components/sidebar-list-skeleton";
import { IntakeStatusBadge } from "@/features/business/components/intake-status-badge";
import { formatDay } from "@/features/business/lib/format";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { BUSINESS_LIST_SKELETON_COUNT } from "@/lib/constants/business";
import type { IntakeLotListProps } from "@/lib/interfaces/business";
import { bulkJobLabel, bulkJobPercent } from "@magic-vault/shared";
import { IconCash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function IntakeLotList({
  lots,
  pagination,
  selectedGuid,
  isLoading,
  onSelect,
  search = "",
  isFiltered = false,
  emptyAction,
}: IntakeLotListProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();

  if (isLoading) {
    return <SidebarListSkeleton rows={BUSINESS_LIST_SKELETON_COUNT} />;
  }

  if (lots.length === 0) {
    return search || isFiltered ? (
      <EmptyState
        size="compact"
        icon={IconCash}
        title={t("search.noResultsTitle")}
        description={
          search
            ? t("search.noResultsDescription", { query: search })
            : t("filters.noMatchesDescription")
        }
      />
    ) : (
      <EmptyState
        size="compact"
        icon={IconCash}
        title={t("intake.emptyTitle")}
        description={emptyAction ? t("intake.emptyDescription") : undefined}
        action={emptyAction}
      />
    );
  }

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
        {lots.map((lot) => {
          const total =
            lot.status === "accepted"
              ? lot.paidTotal
              : lot.sourceType === "opened"
                ? null
                : lot.cashOffer;
          return (
            <Button
              key={lot.guid}
              variant={lot.guid === selectedGuid ? "selected" : "ghost"}
              aria-current={lot.guid === selectedGuid || undefined}
              className="h-auto w-full flex-col items-start justify-start gap-0.5 p-2 text-start max-md:h-auto max-md:gap-1 max-md:p-3"
              onClick={() => onSelect(lot.guid)}
            >
              <span className="flex w-full items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {lot.customerName}
                </span>
                {lot.bulkJob?.hasFailed ? (
                  <Badge variant="destructive">{t("common:bulkJobs.stopped")}</Badge>
                ) : lot.bulkJob ? (
                  <Badge variant="info">
                    {t(`common:bulkJobs.status.${bulkJobLabel(lot.bulkJob)}`, {
                      percent: bulkJobPercent(lot.bulkJob),
                    })}
                  </Badge>
                ) : isMobile && lot.status === "accepted" ? null : (
                  <IntakeStatusBadge status={lot.status} />
                )}
              </span>
              <span className="flex w-full items-center justify-between gap-2 text-xs tabular-nums text-foreground/70">
                <span className="min-w-0 truncate">
                  {t("intake.cardCount", { count: lot.cardCount })} ·{" "}
                  {formatDay(lot.createdAt)}
                </span>
                {total != null && <CompactPrice value={total} />}
              </span>
            </Button>
          );
        })}
      </div>
      <ListPagination pagination={pagination} compact />
    </>
  );
}
