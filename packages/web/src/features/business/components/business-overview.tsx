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
} from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { AccuracyReportView } from "@/features/business/components/accuracy-report";
import {
  BusinessInventoryValueChart,
  BusinessSalesChart,
} from "@/features/business/components/business-overview-charts";
import { BusinessOverviewSkeleton } from "@/features/business/components/business-overview-skeleton";
import { BusinessMobileSectionTabs } from "@/features/business/components/business-mobile-section-tabs";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { BusinessTour } from "@/features/business/components/business-tour";
import { BusinessUpgradeCallout } from "@/features/business/components/business-upgrade-callout";
import { StaffReportView } from "@/features/business/components/staff-report";
import { BUSINESS_OVERVIEW_TOUR } from "@/features/business/lib/business-tours";
import { statsReportQueryOptions } from "@/features/stats/api/stats";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  BUSINESS_ATTENTION_ICONS,
  BUSINESS_CATALOGS_VIEW,
  BUSINESS_OVERVIEW_CHECK_PARAM,
  BUSINESS_OVERVIEW_COLLECTION_PARAM,
  BUSINESS_OVERVIEW_GO_TO_ICONS,
  BUSINESS_OVERVIEW_GO_TO_VIEWS,
  BUSINESS_OVERVIEW_MAIN_VIEW,
  BUSINESS_OVERVIEW_RANGE_PARAM,
  BUSINESS_OVERVIEW_SECTION_HEADING_CLASS,
  BUSINESS_OVERVIEW_VIEW_PARAM,
  BUSINESS_OVERVIEW_VIEWS,
  BUSINESS_RESERVATIONS_VIEW,
  BUSINESS_SECTION_PATHS,
  BUSINESS_VIEW_PATHS,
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
  BusinessOverviewGoToProps,
  BusinessOverviewRowProps,
  BusinessOverviewView,
} from "@/lib/interfaces/business";
import type { StatGroupTile } from "@/lib/interfaces/stat-group";
import { cn } from "@/lib/utils";
import {
  BUSINESS_OVERVIEW_SALES_DAYS,
  MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
  marketplaceByKey,
  businessOverviewAttentionItems,
  salesMarginPercent,
  STATS_DEFAULT_RANGE,
  STATS_RANGES,
} from "@magic-vault/shared";
import { IconChevronRight, IconCircleCheck } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";

function BusinessOverviewRow({ to, title, description, icon: RowIcon }: BusinessOverviewRowProps) {
  return (
    <li>
      <Link
        to={to}
        className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-foreground/6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:gap-2"
      >
        <IconBadge aria-hidden size="compact">
          <RowIcon className="size-4" />
        </IconBadge>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">{title}</span>
          <span className="text-xs text-foreground/70">{description}</span>
        </span>
        <IconChevronRight aria-hidden className="size-3.5 shrink-0 text-foreground/70" />
      </Link>
    </li>
  );
}

function BusinessOverviewGoTo({ hasReservations }: BusinessOverviewGoToProps) {
  const { t } = useTranslation("business");
  const { access } = useBusinessAccess();
  const canManageCatalogs = access?.canManageSettings ?? false;
  const views = BUSINESS_OVERVIEW_GO_TO_VIEWS.filter(
    (view) =>
      (view !== BUSINESS_CATALOGS_VIEW || canManageCatalogs) &&
      (view !== BUSINESS_RESERVATIONS_VIEW || hasReservations),
  );

  return (
    <section aria-labelledby="business-go-to-heading" className="flex flex-col gap-2">
      <h2 id="business-go-to-heading" className={BUSINESS_OVERVIEW_SECTION_HEADING_CLASS}>
        {t("overview.goTo.heading")}
      </h2>
      <ul className="flex flex-col rounded-card bg-card p-3">
        {views.map((view) => (
          <BusinessOverviewRow
            key={view}
            to={BUSINESS_VIEW_PATHS[view]}
            icon={BUSINESS_OVERVIEW_GO_TO_ICONS[view]}
            title={t(`views.${view}`)}
            description={t(`overview.goTo.${view}`)}
          />
        ))}
      </ul>
    </section>
  );
}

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
  const attention = businessOverviewAttentionItems(overview);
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
      })),
  ];

  return (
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
                  title={t(`overview.attention.${item.key}.title`, { count: item.count })}
                  description={t(`overview.attention.${item.key}.detail`, { count: item.count })}
                />
              ))}
            </ul>
          ) : (
            <div role="status" className="flex items-center gap-3 px-2 py-1.5 md:gap-2">
              <IconBadge aria-hidden size="compact">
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

      <div data-tour="business-sales" className="flex flex-col gap-2">
        <StatGroup
          heading={t("overview.tiles.lastDays", { days: BUSINESS_OVERVIEW_SALES_DAYS })}
          description={t("overview.salesSection.description")}
          prominent
          gridClassName="grid-cols-2 lg:grid-cols-4"
          tiles={salesTiles}
        />
        <BusinessSalesChart sales={sales} />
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

      {isMobile && <BusinessOverviewGoTo hasReservations={!!overview.reservations} />}
    </div>
  );
}

export function BusinessOverviewDashboard() {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId, access } = useBusinessAccess();
  const [params, setParams] = useSearchParams();
  const overview = useQuery(businessOverviewQueryOptions(orgId));
  const view: BusinessOverviewView = isMobile
    ? BUSINESS_OVERVIEW_MAIN_VIEW
    : (BUSINESS_OVERVIEW_VIEWS.find(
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
        items={BUSINESS_OVERVIEW_VIEWS.map((value) => ({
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
          title={title}
          subtitle={description}
          actions={
            <BusinessTour tour={BUSINESS_OVERVIEW_TOUR} className={MOBILE_CIRCLE_BUTTON_CLASS} />
          }
        >
          <BusinessMobileSectionTabs view="overview" />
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
