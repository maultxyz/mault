import { CompactPrice } from "@/components/compact-value";
import { IconBadge } from "@/components/icon-badge";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { StatGroup } from "@/components/stat-group";
import { Skeleton } from "@/components/ui/skeleton";
import {
  businessOverviewQueryOptions,
  inventoryMarginQueryOptions,
  marketplacePriceUpdatesQueryOptions,
} from "@/features/business/api/business";
import { useMarketplacePriceUpdatesEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useDataSectionOn } from "@/features/data-sections/api/use-data-section-on";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { AccuracyReportView } from "@/features/business/components/accuracy-report";
import {
  BusinessInventoryValueChart,
  BusinessSalesChart,
} from "@/features/business/components/business-overview-charts";
import { BusinessSalesChannelMix } from "@/features/business/components/business-sales-channel-mix";
import { BusinessOverviewOpenWork } from "@/features/business/components/business-overview-open-work";
import { BusinessOverviewRow } from "@/features/business/components/business-overview-row";
import { BusinessOverviewSetup } from "@/features/business/components/business-overview-setup";
import { BusinessOverviewSkeleton } from "@/features/business/components/business-overview-skeleton";
import { BusinessMobileSectionTabs } from "@/features/business/components/business-mobile-section-tabs";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { BusinessTour } from "@/features/business/components/business-tour";
import { BusinessUpgradeCallout } from "@/features/business/components/business-upgrade-callout";
import { StaffReportView } from "@/features/business/components/staff-report";
import { BUSINESS_OVERVIEW_TOUR } from "@/features/business/lib/business-tours";
import { statsReportQueryOptions } from "@/features/stats/api/stats";
import { ManapoolListingCheckButton } from "@/features/integrations/components/manapool-listing-check-button";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  BUSINESS_ATTENTION_ICONS,
  BUSINESS_OVERVIEW_ACCURACY_VIEW,
  BUSINESS_OVERVIEW_CHECK_PARAM,
  BUSINESS_OVERVIEW_COLLECTION_PARAM,
  BUSINESS_OVERVIEW_MAIN_VIEW,
  BUSINESS_OVERVIEW_RANGE_PARAM,
  BUSINESS_OVERVIEW_SECTION_HEADING_CLASS,
  BUSINESS_OVERVIEW_VIEW_PARAM,
  BUSINESS_OVERVIEW_VIEWS,
  BUSINESS_SECTION_PATHS,
  READY_PICKS_PATH,
  SALES_PATH,
} from "@/lib/constants/business";
import { COLLECTIONS_PATH } from "@/lib/constants/collections";
import {
  MOBILE_CIRCLE_BUTTON_CLASS,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
} from "@/lib/constants/nav";
import { STATS_PATH } from "@/lib/constants/stats";
import type {
  BusinessOverviewBodyProps,
  BusinessOverviewView,
} from "@/lib/interfaces/business";
import type { StatGroupTile } from "@/lib/interfaces/stat-group";
import { cn } from "@/lib/utils";
import {
  BUSINESS_OVERVIEW_SALES_DAYS,
  MANAPOOL_MARKETPLACE_KEY,
  MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
  marketplaceByKey,
  businessOverviewAttentionItems,
  salesMarginPercent,
  STATS_DEFAULT_RANGE,
  STATS_RANGES,
} from "@magic-vault/shared";
import { IconCircleCheck } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

function BusinessOverviewBody({ overview }: BusinessOverviewBodyProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId, access } = useBusinessAccess();
  const canViewCosts = access?.canViewCosts ?? false;
  const costReport = useQuery(
    statsReportQueryOptions(canViewCosts ? orgId : undefined, STATS_DEFAULT_RANGE, null),
  );
  const inventoryMargin = useQuery(inventoryMarginQueryOptions(orgId, canViewCosts));
  const { sales } = overview;
  const isPriceUpdatesEnabled =
    useMarketplacePriceUpdatesEnabled() && !!access?.canManageSettings;
  const priceUpdates = useQuery(marketplacePriceUpdatesQueryOptions(orgId, isPriceUpdatesEnabled));
  const attention = businessOverviewAttentionItems(
    overview,
    priceUpdates.data?.totalUpdateCount ?? 0,
  );
  const inventoryReport =
    costReport.data?.costsVisible && costReport.data.totals.cardCount > 0
      ? costReport.data
      : null;
  const isInventoryLoading = canViewCosts && costReport.isPending;
  const margin = inventoryMargin.data?.costedCount ? inventoryMargin.data : null;

  const salesTiles: StatGroupTile[] = [
    sales.total != null
      ? {
          key: "revenue",
          to: SALES_PATH,
          label: t("overview.tiles.revenue"),
          value: <CompactPrice value={sales.total} />,
          detail: t("overview.tiles.soldCount", {
            cards: t("overview.cards", { count: sales.cardCount }),
          }),
        }
      : {
          key: "soldCards",
          to: SALES_PATH,
          label: t("overview.tiles.soldCards"),
          value: sales.cardCount,
        },
    ...(sales.profit != null
      ? [
          {
            key: "profit",
            to: SALES_PATH,
            label: t("overview.tiles.profit"),
            value: <CompactPrice value={sales.profit} />,
            detail:
              sales.costedCount > 0 && sales.costOfSold != null
                ? t("overview.tiles.profitMargin", {
                    percent: salesMarginPercent(sales.profit, sales.costOfSold),
                  })
                : t("overview.tiles.profitNoCosts"),
          },
        ]
      : []),
  ];

  const stockTiles: StatGroupTile[] = [
    ...(isInventoryLoading || inventoryReport
      ? [
          {
            key: "stockValue",
            to: STATS_PATH,
            label: t("overview.stock.value"),
            value: inventoryReport ? (
              <CompactPrice value={inventoryReport.totals.totalValue} />
            ) : (
              <Skeleton className="my-1 h-5 w-20" />
            ),
            detail: inventoryReport
              ? t("overview.cards", { count: inventoryReport.totals.cardCount })
              : null,
          },
          {
            key: "profitIfSold",
            label: t("overview.stock.profitIfSold"),
            value: margin ? (
              <CompactPrice value={margin.unrealizedProfit} />
            ) : isInventoryLoading || inventoryMargin.isPending ? (
              <Skeleton className="my-1 h-5 w-20" />
            ) : (
              "-"
            ),
            detail:
              margin?.marginPercent != null
                ? t("overview.stock.profitIfSoldMargin", { percent: margin.marginPercent })
                : margin || isInventoryLoading
                  ? null
                  : t("overview.tiles.profitNoCosts"),
          },
        ]
      : []),
    ...(overview.listingReadiness
      ? [
          {
            key: "readyToList",
            to: COLLECTIONS_PATH,
            label: t("overview.tiles.readyToList"),
            value: overview.listingReadiness.readyCardCount,
            detail: t("overview.tiles.notReadyToList", {
              count: overview.listingReadiness.notReadyCardCount,
            }),
          },
        ]
      : []),
    ...(overview.marketplaceListings ?? [])
      .filter((listings) => listings.listedCardCount > 0)
      .map((listings) => ({
        key: `listedOn-${listings.marketplace}`,
        label: t("overview.tiles.marketplaceListed", {
          marketplace: marketplaceByKey(listings.marketplace)?.name ?? listings.marketplace,
        }),
        value: listings.listedCardCount,
        detail: t("overview.tiles.marketplaceRecentlyListed", {
          count: listings.recentlyListedCardCount,
          hours: MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
        }),
        action:
          listings.marketplace === MANAPOOL_MARKETPLACE_KEY ? <ManapoolListingCheckButton /> : undefined,
      })),
  ];

  return (
    <div className="flex flex-col gap-10 md:gap-4">
      <div className="flex flex-col gap-6 md:gap-4">
        <section
          data-tour="business-todo"
          aria-labelledby="business-todo-heading"
          className="flex flex-col gap-2"
        >
          <h2 id="business-todo-heading" className={BUSINESS_OVERVIEW_SECTION_HEADING_CLASS}>
            {t("overview.todo.heading")}
          </h2>
          <div className="rounded-card bg-card p-3 md:p-2">
            {attention.length > 0 ? (
              <ul className="flex flex-col">
                {attention.map((item) => (
                  <BusinessOverviewRow
                    key={item.key}
                    to={
                      item.key === "readyToComplete"
                        ? READY_PICKS_PATH
                        : BUSINESS_SECTION_PATHS[item.section]
                    }
                    icon={BUSINESS_ATTENTION_ICONS[item.key]}
                    tone="warning"
                    title={t(`overview.attention.${item.key}.title`, { count: item.count })}
                    description={t(`overview.attention.${item.key}.detail`, { count: item.count })}
                  />
                ))}
              </ul>
            ) : (
              <div role="status" className="flex items-center gap-3 px-2 py-1.5 md:gap-2">
                <IconBadge aria-hidden size="compact" tone="success">
                  <IconCircleCheck className="size-4" />
                </IconBadge>
                <span className="flex flex-col">
                  <span className="text-sm font-medium">{t("overview.attention.allClear.title")}</span>
                  <span className="text-xs text-foreground/70">
                    {t("overview.attention.allClear.detail")}
                  </span>
                </span>
              </div>
            )}
          </div>
        </section>
        {isMobile && <BusinessOverviewOpenWork overview={overview} />}
      </div>

      <div className="flex flex-col gap-6 md:gap-4">
        <div data-tour="business-sales" className="flex flex-col gap-2">
          <StatGroup
            heading={t("overview.tiles.lastDays", { days: BUSINESS_OVERVIEW_SALES_DAYS })}
            description={t("overview.salesSection.description")}
            prominent
            gridClassName="grid-cols-2 lg:grid-cols-4"
            tiles={salesTiles}
          />
          <BusinessSalesChart sales={sales} />
          {overview.salesChannels && <BusinessSalesChannelMix channels={overview.salesChannels} />}
        </div>

        {stockTiles.length > 0 && (
          <div data-tour="business-stock" className="flex flex-col gap-2">
            <StatGroup
              heading={t("overview.stock.heading")}
              description={t("overview.stock.description")}
              prominent
              gridClassName="grid-cols-2 lg:grid-cols-4"
              tiles={stockTiles}
            />
            {inventoryReport && <BusinessInventoryValueChart report={inventoryReport} />}
          </div>
        )}
        {canViewCosts && (inventoryMargin.isError || costReport.isError) && (
          <LoadErrorCallout
            message={t("overview.stock.loadFailed")}
            onRetry={() => {
              if (inventoryMargin.isError) void inventoryMargin.refetch();
              if (costReport.isError) void costReport.refetch();
            }}
          />
        )}
      </div>

      {isMobile && <BusinessOverviewSetup listingReadiness={overview.listingReadiness} />}
    </div>
  );
}

export function BusinessOverviewDashboard() {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId, access } = useBusinessAccess();
  const [params, setParams] = useSearchParams();
  const overview = useQuery(businessOverviewQueryOptions(orgId));
  const showsChangeHistory = useDataSectionOn("changeHistory");
  const showsScanStats = useDataSectionOn("scanStats");
  const showsStaffReport = showsChangeHistory && showsScanStats;
  const availableViews = BUSINESS_OVERVIEW_VIEWS.filter(
    (value) => value !== "staff" || showsStaffReport,
  );
  const hasMobileShopTools = useFeatureFlag("mobileShopTools");
  const isMobileAccuracyView =
    hasMobileShopTools && params.get(BUSINESS_OVERVIEW_VIEW_PARAM) === BUSINESS_OVERVIEW_ACCURACY_VIEW;
  const view: BusinessOverviewView = isMobile
    ? isMobileAccuracyView
      ? BUSINESS_OVERVIEW_ACCURACY_VIEW
      : BUSINESS_OVERVIEW_MAIN_VIEW
    : (availableViews.find(
        (value) => value === params.get(BUSINESS_OVERVIEW_VIEW_PARAM),
      ) ?? BUSINESS_OVERVIEW_MAIN_VIEW);
  const range =
    STATS_RANGES.find((value) => value === params.get(BUSINESS_OVERVIEW_RANGE_PARAM)) ??
    STATS_DEFAULT_RANGE;
  const title = t("overview.title");
  const description = t("overview.description");

  const setParam = (key: string, value: string | null) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );

  const viewSwitch = (
    <div data-tour="business-overview-views" className="self-start">
      <ResponsiveSegmented<BusinessOverviewView>
        label={title}
        items={availableViews.map((value) => ({
          key: value,
          label: t(`overview.views.${value}`),
        }))}
        value={view}
        onChange={(value) =>
          setParams(
            (previous) => {
              const next = new URLSearchParams(previous);
              if (value === BUSINESS_OVERVIEW_MAIN_VIEW) next.delete(BUSINESS_OVERVIEW_VIEW_PARAM);
              else next.set(BUSINESS_OVERVIEW_VIEW_PARAM, value);
              next.delete(BUSINESS_OVERVIEW_CHECK_PARAM);
              return next;
            },
            { replace: true },
          )
        }
      />
    </div>
  );

  const body =
    view === "staff" ? (
      <StaffReportView
        range={range}
        onRangeChange={(next) =>
          setParam(BUSINESS_OVERVIEW_RANGE_PARAM, next === STATS_DEFAULT_RANGE ? null : next)
        }
      />
    ) : view === "accuracy" ? (
      <AccuracyReportView
        collectionGuid={params.get(BUSINESS_OVERVIEW_COLLECTION_PARAM)}
        checkGuid={params.get(BUSINESS_OVERVIEW_CHECK_PARAM)}
        onCollectionChange={(guid) => setParam(BUSINESS_OVERVIEW_COLLECTION_PARAM, guid)}
        onCheckChange={(guid) => setParam(BUSINESS_OVERVIEW_CHECK_PARAM, guid)}
      />
    ) : overview.isPending ? (
      <BusinessOverviewSkeleton />
    ) : overview.isError || !overview.data ? (
      <LoadErrorCallout
        message={t("errors.loadFailed")}
        onRetry={() => void overview.refetch()}
      />
    ) : (
      <BusinessOverviewBody overview={overview.data} />
    );

  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      {isMobile ? (
        <MobilePageHeader
          title={view === BUSINESS_OVERVIEW_ACCURACY_VIEW ? t("views.accuracy") : title}
          subtitle={view === BUSINESS_OVERVIEW_ACCURACY_VIEW ? t("accuracy.description") : description}
          actions={
            view === BUSINESS_OVERVIEW_ACCURACY_VIEW ? undefined : (
              <BusinessTour tour={BUSINESS_OVERVIEW_TOUR} className={MOBILE_CIRCLE_BUTTON_CLASS} />
            )
          }
        >
          <BusinessMobileSectionTabs
            view={view === BUSINESS_OVERVIEW_ACCURACY_VIEW ? BUSINESS_OVERVIEW_ACCURACY_VIEW : BUSINESS_OVERVIEW_MAIN_VIEW}
          />
        </MobilePageHeader>
      ) : (
        <BusinessPageHeader
          view="overview"
          description={description}
          actions={<BusinessTour tour={BUSINESS_OVERVIEW_TOUR} />}
        />
      )}
      <div className="flex w-full flex-col gap-6 p-4 md:gap-2 md:px-3 md:py-2">
        {access?.isLocked && <BusinessUpgradeCallout />}
        {!isMobile && viewSwitch}
        {body}
      </div>
    </div>
  );
}
