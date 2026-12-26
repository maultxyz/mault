import { FULFILMENT_ORDER_READY_FILTER, SALES_REPORT_BUY_PARAM } from "@magic-vault/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";
import { Callout } from "@/components/ui/callout";
import { IconButton } from "@/components/ui/icon-button";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useMobileSellingToolsEnabled } from "@/features/business/api/use-mobile-selling-tools-enabled";
import { useMobileShopToolsEnabled } from "@/features/business/api/use-mobile-shop-tools-enabled";
import { BusinessTipsButton } from "@/features/business/components/business-tips-button";
import { BusinessTipsSheet } from "@/features/business/components/business-tips-sheet";
import { BusinessOverviewView } from "@/features/business/components/business-overview-view";
import { IntakeLotsView } from "@/features/business/components/intake-lots-view";
import { OrdersView } from "@/features/business/components/orders-view";
import { PickSelectionBar } from "@/features/business/components/pick-selection-bar";
import { ReservationsView } from "@/features/business/components/reservations-view";
import { SalesView } from "@/features/business/components/sales-view";
import { ShopCatalogsView } from "@/features/business/components/shop-catalogs-view";
import { usePickSelection } from "@/features/business/lib/use-pick-selection";
import { useBusinessTips } from "@/features/business/lib/use-business-tips";
import { FilterChip } from "@/features/collections/components/filter-chip";
import { useDataSectionOn } from "@/hooks/use-data-section-on";
import { useActiveOrgId } from "@/hooks/use-org";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import {
  BUSINESS_ACCURACY_PATH,
  BUSINESS_ACCURACY_SECTION,
  BUSINESS_CATALOGS_VIEW,
  BUSINESS_HUB_SECTIONS,
  BUSINESS_INTAKE_VIEW,
  BUSINESS_LABELS_SECTION,
  BUSINESS_OVERVIEW_VIEW,
  BUSINESS_PICK_STATUS_PARAM,
  BUSINESS_PICKS_VIEW,
  BUSINESS_PRICING_PATH,
  BUSINESS_PRICING_SECTION,
  BUSINESS_QUERY_KEY,
  BUSINESS_RESERVATIONS_VIEW,
  BUSINESS_PAGE_SECTIONS,
  BUSINESS_SALES_VIEW,
  BUSINESS_STAFF_PATH,
  BUSINESS_STAFF_SECTION,
  BUSINESS_TIPS_TOPIC_BY_VIEW,
  BUSINESS_VIEWS,
} from "@/lib/constants/business";
import { PRICE_LABELS_PATHNAME } from "@/lib/constants/price-labels";
import type { BusinessHubProps, BusinessHubSection, BusinessView } from "@/lib/interfaces/business";

export function BusinessHub({ onBack }: BusinessHubProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{
    view?: string;
    [SALES_REPORT_BUY_PARAM]?: string;
    [BUSINESS_PICK_STATUS_PARAM]?: string;
  }>();
  const pickFilter =
    params[BUSINESS_PICK_STATUS_PARAM] === FULFILMENT_ORDER_READY_FILTER ? FULFILMENT_ORDER_READY_FILTER : null;
  const viewParam = params.view;
  const salesBuyGuid = params[SALES_REPORT_BUY_PARAM] || null;
  const view: BusinessView =
    BUSINESS_VIEWS.find((candidate) => candidate === viewParam) ?? BUSINESS_OVERVIEW_VIEW;
  const access = useQuery(businessAccessQueryOptions(orgId));
  const isLocked = !!access.data?.isLocked;
  const canCreateIntake = !!access.data && !isLocked;
  const canCreatePick = !!access.data?.canFulfilOrders && !isLocked;
  const isIntake = view === BUSINESS_INTAKE_VIEW;
  const isReservations = view === BUSINESS_RESERVATIONS_VIEW;
  const isOverview = view === BUSINESS_OVERVIEW_VIEW;
  const isSales = view === BUSINESS_SALES_VIEW;
  const isCatalogs = view === BUSINESS_CATALOGS_VIEW;
  const tipsTopic = BUSINESS_TIPS_TOPIC_BY_VIEW[view];
  const tips = useBusinessTips(tipsTopic, !!access.data && !isLocked);
  const isMobileShopToolsEnabled = useMobileShopToolsEnabled();
  const isSellingToolsEnabled = useMobileSellingToolsEnabled();
  const showsChangeHistory = useDataSectionOn("changeHistory");
  const showsScanStats = useDataSectionOn("scanStats");
  const showsStaffReport =
    isSellingToolsEnabled && showsChangeHistory && showsScanStats && !!access.data?.canViewActivity;
  const shownSections = BUSINESS_HUB_SECTIONS.filter(
    (candidate) =>
      (candidate !== BUSINESS_CATALOGS_VIEW || !!access.data?.canManageSettings) &&
      (candidate !== BUSINESS_ACCURACY_SECTION || isMobileShopToolsEnabled) &&
      (candidate !== BUSINESS_STAFF_SECTION || showsStaffReport) &&
      (candidate !== BUSINESS_LABELS_SECTION || isMobileShopToolsEnabled),
  );
  const pickSelection = usePickSelection();
  const isSelectingPicks = view === BUSINESS_PICKS_VIEW && pickSelection.isSelecting;
  const openView = (nextView: BusinessView) => {
    pickSelection.stop();
    router.setParams({ view: nextView, [BUSINESS_PICK_STATUS_PARAM]: "" });
  };
  const openReadyPicks = () =>
    router.setParams({ view: BUSINESS_PICKS_VIEW, [BUSINESS_PICK_STATUS_PARAM]: FULFILMENT_ORDER_READY_FILTER });
  const openSection = (section: BusinessHubSection) =>
    section === BUSINESS_PRICING_SECTION
      ? router.push(BUSINESS_PRICING_PATH)
      : section === BUSINESS_ACCURACY_SECTION
        ? router.push(BUSINESS_ACCURACY_PATH)
        : section === BUSINESS_STAFF_SECTION
          ? router.push(BUSINESS_STAFF_PATH)
          : section === BUSINESS_LABELS_SECTION
            ? router.push(PRICE_LABELS_PATHNAME)
            : openView(section);
  const showCreateAction =
    !isReservations && !isOverview && !isSales && !isCatalogs && (isIntake ? canCreateIntake : canCreatePick);

  return (
    <Screen
      onRefresh={() => queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY })}
      footer={
        isSelectingPicks ? (
          <PickSelectionBar selection={pickSelection} canAct={!!access.data?.canFulfilOrders} />
        ) : undefined
      }
      header={
        <PageHeader
          title={isOverview ? t("business.title") : t(`business.views.${view}`)}
          onBack={onBack}
          actions={
            <>
              <BusinessTipsButton onPress={tips.open} />
              {view === BUSINESS_PICKS_VIEW && isSellingToolsEnabled ? (
                <IconButton
                  icon={isSelectingPicks ? "close" : "checkAll"}
                  accessibilityLabel={isSelectingPicks ? t("business.picks.bulk.stop") : t("business.picks.bulk.select")}
                  onPress={() => (isSelectingPicks ? pickSelection.stop() : pickSelection.start())}
                />
              ) : null}
              {showCreateAction && !isSelectingPicks ? (
                <IconButton
                  icon="plus"
                  accessibilityLabel={isIntake ? t("business.intake.new") : t("business.picks.new")}
                  onPress={() => router.push(isIntake ? "/business/intake-new" : "/business/pick-new")}
                />
              ) : null}
            </>
          }
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            accessibilityRole="radiogroup"
            accessibilityLabel={t("business.viewSwitcher")}
            style={{ marginHorizontal: -SCREEN_GUTTER, flexGrow: 0 }}
            contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, gap: SPACING.sm }}
          >
            {shownSections.map((section) => (
              <FilterChip
                key={section}
                label={t(`business.views.${section}`)}
                selectionRole={BUSINESS_PAGE_SECTIONS.some((page) => page === section) ? "button" : "radio"}
                selected={section === view}
                onPress={() => openSection(section)}
              />
            ))}
          </ScrollView>
        </PageHeader>
      }
    >
      {isLocked ? <Callout tone="info" title={t("business.locked")} description={t("business.lockedDescription")} /> : null}
      {isOverview ? (
        <BusinessOverviewView onOpenView={openView} onOpenReadyPicks={openReadyPicks} />
      ) : isIntake ? (
        <IntakeLotsView canAct={canCreateIntake} />
      ) : isReservations ? (
        <ReservationsView canAct={canCreatePick} />
      ) : isSales ? (
        <SalesView key={salesBuyGuid ?? "all"} buyGuid={salesBuyGuid} />
      ) : isCatalogs ? (
        <ShopCatalogsView />
      ) : (
        <OrdersView
          key={pickFilter ?? "all"}
          canAct={!!access.data?.canFulfilOrders}
          initialFilter={pickFilter}
          selection={isSellingToolsEnabled ? pickSelection : undefined}
        />
      )}
      <BusinessTipsSheet topic={tipsTopic} visible={tips.isOpen} onClose={tips.close} />
    </Screen>
  );
}
