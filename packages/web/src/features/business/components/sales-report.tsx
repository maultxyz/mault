import { Callout } from "@/components/callout";
import { CompactPrice } from "@/components/compact-value";
import { DeferredSearchInput } from "@/components/deferred-search-input";
import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobileListSkeleton } from "@/components/mobile-list-skeleton";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { Button } from "@/components/ui/button";
import {
  downloadSalesReportCsv,
  salesReportQueryOptions,
} from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { BusinessMobileSectionTabs } from "@/features/business/components/business-mobile-section-tabs";
import { BusinessNextStep } from "@/features/business/components/business-next-step";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { BusinessTour } from "@/features/business/components/business-tour";
import { BusinessUpgradeCallout } from "@/features/business/components/business-upgrade-callout";
import { ReportFigures, ReportFiguresSkeleton } from "@/features/business/components/report-figures";
import { ReportRangeControl } from "@/features/business/components/report-range-control";
import { ReportToolbar } from "@/features/business/components/report-toolbar";
import { SalesChart } from "@/features/business/components/sales-chart";
import { SalesBuyFilter, SalesDateRangeFields } from "@/features/business/components/sales-filters";
import { SalesMobileList, SalesTable } from "@/features/business/components/sales-list";
import { BUSINESS_SALES_TOUR } from "@/features/business/lib/business-tours";
import {
  salesHistoryFor,
  salesPresetRange,
  salesRangeOf,
  salesReportFiltersFrom,
  toLocalIsoDay,
} from "@/features/business/lib/sales-report";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  BUSINESS_SALES_VIEW,
  INTAKE_PATH,
  intakeLotPath,
  PICKS_PATH,
  REPORT_PAGE_STACK_CLASS,
  SALES_CUSTOM_RANGE,
  SALES_DEFAULT_RANGE,
  SALES_RANGES,
  SALES_SKELETON_COLUMNS,
  SALES_TABLE_SKELETON_ROWS,
} from "@/lib/constants/business";
import { MOBILE_CIRCLE_BUTTON_CLASS, MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import { downloadBlob } from "@/lib/download";
import type { SalesRange, SalesReportBodyProps, SalesReportFilters } from "@/lib/interfaces/business";
import { toServerPagination } from "@/lib/pagination";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  BUSINESS_LIST_SEARCH_MAX_LENGTH,
  BUSINESS_LIST_SEARCH_PARAM,
  SALES_REPORT_BUY_PARAM,
  SALES_REPORT_FROM_PARAM,
  SALES_REPORT_TO_PARAM,
} from "@magic-vault/shared";
import {
  IconCards,
  IconCoins,
  IconDownload,
  IconLoader2,
  IconLock,
  IconPercentage,
  IconReceipt,
  IconReportMoney,
  IconTrendingUp,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";

function SalesReportBody({ filters }: SalesReportBodyProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId, access } = useBusinessAccess();
  const [page, setPage] = useState(1);
  const showsCosts = access?.canViewCosts ?? false;
  const report = useQuery(salesReportQueryOptions(orgId, filters, page, !!access));

  if (report.isPending) {
    return (
      <SkeletonStatus className={REPORT_PAGE_STACK_CLASS}>
        <ReportFiguresSkeleton tiles={showsCosts ? 5 : 2} />
        {isMobile ? (
          <MobileListSkeleton
            rows={SALES_TABLE_SKELETON_ROWS}
            leading="thumbnail"
            hasTrailing
            rowClassName="py-3"
          />
        ) : (
          <TableSkeleton columns={SALES_SKELETON_COLUMNS} rows={SALES_TABLE_SKELETON_ROWS} />
        )}
      </SkeletonStatus>
    );
  }
  if (report.isError || !report.data) {
    return (
      <LoadErrorCallout message={t("errors.loadFailed")} onRetry={() => void report.refetch()} />
    );
  }
  const data = report.data;
  const { totals } = data;
  const uncostedCount = totals.saleCount - totals.costedCount;
  const hidesFigures = isMobile && data.items.length === 0 && !filters.search;
  const history = salesHistoryFor({
    filters,
    salesByDay: data.salesByDay ?? [],
    today: toLocalIsoDay(new Date()),
  });

  return (
    <>
      {!hidesFigures && (
        <ReportFigures
          heading={t("sales.totals")}
          dataTour="sales-totals"
          tiles={[
            {
              key: "count",
              icon: IconCards,
              label: t("overview.tiles.soldCards"),
              value: totals.saleCount,
            },
            {
              key: "revenue",
              icon: IconCoins,
              label: t("overview.tiles.revenue"),
              value: <CompactPrice value={totals.revenue} />,
            },
            ...(showsCosts
              ? [
                  {
                    key: "cost",
                    icon: IconReceipt,
                    label: t("sales.costOfSold"),
                    value: totals.cost == null ? null : <CompactPrice value={totals.cost} />,
                  },
                  {
                    key: "profit",
                    icon: IconTrendingUp,
                    label: t("sales.profit"),
                    value: totals.profit == null ? null : <CompactPrice value={totals.profit} />,
                  },
                  {
                    key: "margin",
                    icon: IconPercentage,
                    label: t("sales.margin"),
                    value:
                      totals.marginPercent == null
                        ? null
                        : t("intake.performance.percent", { value: totals.marginPercent }),
                  },
                ]
              : []),
          ]}
        />
      )}
      {showsCosts && uncostedCount > 0 && (
        <BusinessNextStep
          icon={IconReportMoney}
          title={t("sales.uncosted.title", { count: uncostedCount })}
          description={t("sales.uncosted.description")}
          to={filters.buyGuid ? intakeLotPath(filters.buyGuid) : INTAKE_PATH}
          actionLabel={t("sales.uncosted.action")}
        />
      )}
      {history && !hidesFigures && <SalesChart history={history} currency={data.currency} />}
      {data.items.length === 0 ? (
        <EmptyState
          icon={IconReceipt}
          title={t(filters.search ? "search.noResultsTitle" : "sales.emptyTitle")}
          description={
            filters.search
              ? t("search.noResultsDescription", { query: filters.search })
              : t("sales.emptyDescription")
          }
          action={
            !filters.search && (
              <Button variant="outline" nativeButton={false} render={<Link to={PICKS_PATH} />}>
                {t("sales.emptyAction")}
              </Button>
            )
          }
        />
      ) : (
        <div data-tour="sales-table" className="flex flex-col gap-2">
          {isMobile ? (
            <SalesMobileList report={data} showsCosts={showsCosts} />
          ) : (
            <SalesTable report={data} showsCosts={showsCosts} />
          )}
          <ListPagination
            alignsEnd
            pagination={toServerPagination(data, setPage)}
            compact={isMobile}
          />
        </div>
      )}
    </>
  );
}

export function SalesReportPage() {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId, access } = useBusinessAccess();
  const [params, setParams] = useSearchParams();
  const filters = salesReportFiltersFrom(params);
  const [isExporting, setIsExporting] = useState(false);
  const [isCustomRange, setIsCustomRange] = useState(false);
  const range = isCustomRange ? SALES_CUSTOM_RANGE : salesRangeOf(filters);
  const canSeeSales = !!access?.canViewSales;

  const setParamValues = (values: Record<string, string | null>) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(values)) {
          if (value === null) next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { replace: true },
    );

  const setDates = ({ from, to }: Pick<SalesReportFilters, "from" | "to">) =>
    setParamValues({ [SALES_REPORT_FROM_PARAM]: from, [SALES_REPORT_TO_PARAM]: to });

  const chooseRange = (next: SalesRange) => {
    setIsCustomRange(next === SALES_CUSTOM_RANGE);
    if (next !== SALES_CUSTOM_RANGE) setDates(salesPresetRange(next));
    else setDates(filters.from || filters.to ? filters : salesPresetRange(SALES_DEFAULT_RANGE));
  };

  const exportCsv = async () => {
    setIsExporting(true);
    try {
      downloadBlob(await downloadSalesReportCsv(filters), "sales.csv");
    } catch (error) {
      console.error("Couldn't export sales", error);
      toast.error(t("sales.exportFailed"));
    } finally {
      setIsExporting(false);
    }
  };

  const description = t("sales.description");
  const firstPage = useQuery(salesReportQueryOptions(orgId, filters, 1, isMobile && canSeeSales));
  const hidesSearch = isMobile && !filters.search && firstPage.data?.items.length === 0;

  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      {isMobile ? (
        <MobilePageHeader
          title={t("views.sales")}
          actions={
            <BusinessTour tour={BUSINESS_SALES_TOUR} className={MOBILE_CIRCLE_BUTTON_CLASS} />
          }
        >
          <BusinessMobileSectionTabs view={BUSINESS_SALES_VIEW} />
        </MobilePageHeader>
      ) : (
        <BusinessPageHeader
          view={BUSINESS_SALES_VIEW}
          description={description}
          actions={<BusinessTour tour={BUSINESS_SALES_TOUR} />}
        />
      )}
      <div className={cn("w-full p-4 md:px-3 md:py-2", REPORT_PAGE_STACK_CLASS)}>
        {access?.isLocked ? (
          <BusinessUpgradeCallout />
        ) : access && !canSeeSales ? (
          <Callout icon={IconLock}>{t("sales.noAccess")}</Callout>
        ) : (
          <>
            <ReportToolbar
              dataTour="sales-filters"
              leading={hidesSearch ? undefined : (
                <DeferredSearchInput
                  value={filters.search}
                  onValueChange={(value) =>
                    setParamValues({ [BUSINESS_LIST_SEARCH_PARAM]: value.trim() || null })
                  }
                  placeholder={t("search.salesPlaceholder")}
                  maxLength={BUSINESS_LIST_SEARCH_MAX_LENGTH}
                  variant={isMobile ? "mobile" : "desktop"}
                  className={isMobile ? undefined : "w-64 flex-none"}
                />
              )}
              filters={
                <>
                  <ReportRangeControl ranges={SALES_RANGES} value={range} onChange={chooseRange} />
                  {range === SALES_CUSTOM_RANGE && (
                    <SalesDateRangeFields
                      from={filters.from}
                      to={filters.to}
                      onChange={(dates) => {
                        setIsCustomRange(true);
                        setDates(dates);
                      }}
                    />
                  )}
                  {filters.buyGuid && (
                    <SalesBuyFilter
                      buyGuid={filters.buyGuid}
                      onRemove={() => setParamValues({ [SALES_REPORT_BUY_PARAM]: null })}
                    />
                  )}
                </>
              }
              action={
                <Button
                  variant="outline"
                  size={isMobile ? "icon" : "default"}
                  className={isMobile ? MOBILE_CIRCLE_BUTTON_CLASS : undefined}
                  data-tour="sales-export"
                  aria-label={isMobile ? t("sales.export") : undefined}
                  disabled={!canSeeSales || isExporting}
                  onClick={() => void exportCsv()}
                >
                  {isExporting ? (
                    <IconLoader2 className="animate-spin motion-reduce:animate-none" />
                  ) : (
                    <IconDownload />
                  )}
                  {!isMobile && t("sales.export")}
                </Button>
              }
            />
            <SalesReportBody key={JSON.stringify(filters)} filters={filters} />
          </>
        )}
      </div>
    </div>
  );
}
