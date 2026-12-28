import { FULFILMENT_ORDER_READY_FILTER, SALES_REPORT_BUY_PARAM } from "@magic-vault/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { Callout } from "@/components/ui/callout";
import { IconButton } from "@/components/ui/icon-button";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useBusinessStages } from "@/features/business/api/use-business-stages";
import { useMobileSellingToolsEnabled } from "@/features/business/api/use-mobile-selling-tools-enabled";
import { AccuracyReport } from "@/features/business/components/accuracy-report";
import { BusinessStageSwitcher } from "@/features/business/components/business-stage-switcher";
import { BusinessTipsButton } from "@/features/business/components/business-tips-button";
import { BusinessTipsSheet } from "@/features/business/components/business-tips-sheet";
import { BusinessOverviewView } from "@/features/business/components/business-overview-view";
import { IntakeLotsView } from "@/features/business/components/intake-lots-view";
import { ListingsView } from "@/features/business/components/listings-view";
import { OrdersView } from "@/features/business/components/orders-view";
import { PickSelectionBar } from "@/features/business/components/pick-selection-bar";
import { PriceLabels } from "@/features/business/components/price-labels";
import { ReservationsView } from "@/features/business/components/reservations-view";
import { SalesView } from "@/features/business/components/sales-view";
import { ShopCatalogsView } from "@/features/business/components/shop-catalogs-view";
import { StaffReport } from "@/features/business/components/staff-report";
import { ReservationSelectionBar } from "@/features/business/components/reservation-selection-bar";
import { useReservationSelection } from "@/features/business/lib/use-reservation-selection";
import { useBusinessWorkflowEnabled } from "@/features/business/api/use-business-workflow-enabled";
import { usePickSelection } from "@/features/business/lib/use-pick-selection";
import { useBusinessTips } from "@/features/business/lib/use-business-tips";
import { useActiveOrgId } from "@/hooks/use-org";
import {
  BUSINESS_ACCURACY_VIEW,
  BUSINESS_CATALOGS_VIEW,
  BUSINESS_FEATURE_GATED_VIEWS,
  BUSINESS_INTAKE_VIEW,
  BUSINESS_LABELS_VIEW,
  BUSINESS_LISTINGS_VIEW,
  BUSINESS_OVERVIEW_VIEW,
  BUSINESS_PICK_STATUS_PARAM,
  BUSINESS_PICKS_VIEW,
  BUSINESS_PRICING_PATH,
  BUSINESS_PRICING_VIEW,
  BUSINESS_QUERY_KEY,
  BUSINESS_RESERVATIONS_VIEW,
  BUSINESS_SALES_VIEW,
  BUSINESS_STAFF_VIEW,
  BUSINESS_TIPS_TOPIC_BY_VIEW,
  BUSINESS_VIEWS,
} from "@/lib/constants/business";
import type { BusinessHubProps, BusinessStageView, BusinessView } from "@/lib/interfaces/business";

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
  const salesBuyGuid = params[SALES_REPORT_BUY_PARAM] || null;
  const stages = useBusinessStages();
  const requestedView: BusinessView =
    BUSINESS_VIEWS.find((candidate) => candidate === params.view) ?? BUSINESS_OVERVIEW_VIEW;
  const isRequestedViewHidden =
    BUSINESS_FEATURE_GATED_VIEWS.includes(requestedView) &&
    !stages.some(({ views }) => views.some((candidate) => candidate === requestedView));
  const view = isRequestedViewHidden ? BUSINESS_OVERVIEW_VIEW : requestedView;
  const access = useQuery(businessAccessQueryOptions(orgId));
  const isLocked = !!access.data?.isLocked;
  const canCreateIntake = !!access.data?.canOpenIntakes && !isLocked;
  const canCreatePick = !!access.data?.canFulfilOrders && !isLocked;
  const canManageReservations = !!access.data?.canManageReservations && !isLocked;
  const isIntake = view === BUSINESS_INTAKE_VIEW;
  const isPicks = view === BUSINESS_PICKS_VIEW;
  const isOverview = view === BUSINESS_OVERVIEW_VIEW;
  const tipsTopic = BUSINESS_TIPS_TOPIC_BY_VIEW[view];
  const tips = useBusinessTips(tipsTopic ?? "overview", !!tipsTopic && !!access.data && !isLocked);
  const isSellingToolsEnabled = useMobileSellingToolsEnabled();
  const pickSelection = usePickSelection();
  const isSelectingPicks = isPicks && pickSelection.isSelecting;
  const reservationSelection = useReservationSelection();
  const canSelectReservations = useBusinessWorkflowEnabled() && isSellingToolsEnabled && canManageReservations;
  const isReservations = view === BUSINESS_RESERVATIONS_VIEW;
  const isSelectingReservations = isReservations && reservationSelection.isSelecting;
  const openView = (nextView: BusinessView | BusinessStageView) => {
    if (nextView === BUSINESS_PRICING_VIEW) {
      router.push(BUSINESS_PRICING_PATH);
      return;
    }
    pickSelection.stop();
    reservationSelection.stop();
    router.setParams({ view: nextView, [BUSINESS_PICK_STATUS_PARAM]: "", [SALES_REPORT_BUY_PARAM]: "" });
  };
  const openReadyPicks = () =>
    router.setParams({ view: BUSINESS_PICKS_VIEW, [BUSINESS_PICK_STATUS_PARAM]: FULFILMENT_ORDER_READY_FILTER });
  const showsCreateAction = isIntake ? canCreateIntake : isPicks && canCreatePick && !isSelectingPicks;

  const header = (
    <PageHeader
      title={isOverview ? t("business.title") : t(`business.views.${view}`)}
      onBack={onBack}
      actions={
        <>
          {tipsTopic ? <BusinessTipsButton onPress={tips.open} /> : null}
          {isPicks && isSellingToolsEnabled ? (
            <IconButton
              icon={isSelectingPicks ? "close" : "checkAll"}
              accessibilityLabel={isSelectingPicks ? t("business.picks.bulk.stop") : t("business.picks.bulk.select")}
              onPress={() => (isSelectingPicks ? pickSelection.stop() : pickSelection.start())}
            />
          ) : null}
          {isReservations && canSelectReservations ? (
            <IconButton
              icon={isSelectingReservations ? "close" : "checkAll"}
              accessibilityLabel={t(
                isSelectingReservations ? "business.reservations.bulk.stop" : "business.reservations.bulk.select",
              )}
              onPress={() => (isSelectingReservations ? reservationSelection.stop() : reservationSelection.start())}
            />
          ) : null}
          {showsCreateAction ? (
            <IconButton
              icon="plus"
              accessibilityLabel={isIntake ? t("business.intake.new") : t("business.picks.new")}
              onPress={() => router.push(isIntake ? "/business/intake-new" : "/business/pick-new")}
            />
          ) : null}
        </>
      }
    >
      <BusinessStageSwitcher view={view} stages={stages} onOpenView={openView} />
    </PageHeader>
  );

  if (view === BUSINESS_LABELS_VIEW) return <PriceLabels header={header} />;
  if (view === BUSINESS_STAFF_VIEW) return <StaffReport header={header} />;
  if (view === BUSINESS_ACCURACY_VIEW) return <AccuracyReport header={header} />;

  return (
    <Screen
      onRefresh={() => queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY })}
      footer={
        isSelectingPicks ? (
          <PickSelectionBar
            selection={pickSelection}
            canAct={!!access.data?.canFulfilOrders}
            canComplete={!!access.data?.canCompletePicks}
            canCancel={!!access.data?.canCancelPicks}
          />
        ) : isSelectingReservations ? (
          <ReservationSelectionBar selection={reservationSelection} canAct={canManageReservations} />
        ) : undefined
      }
      header={header}
    >
      {isLocked ? <Callout tone="info" title={t("business.locked")} description={t("business.lockedDescription")} /> : null}
      {isOverview ? (
        <BusinessOverviewView stages={stages} onOpenView={openView} onOpenReadyPicks={openReadyPicks} />
      ) : isIntake ? (
        <IntakeLotsView canAct={canCreateIntake} />
      ) : view === BUSINESS_LISTINGS_VIEW ? (
        <ListingsView onOpenIntakes={() => openView(BUSINESS_INTAKE_VIEW)} />
      ) : view === BUSINESS_CATALOGS_VIEW ? (
        <ShopCatalogsView />
      ) : isReservations ? (
        <ReservationsView
          canAct={canManageReservations}
          onOpenCatalogs={access.data?.canManageCatalogs ? () => openView(BUSINESS_CATALOGS_VIEW) : undefined}
          selection={canSelectReservations ? reservationSelection : undefined}
        />
      ) : view === BUSINESS_SALES_VIEW ? (
        <SalesView
          key={salesBuyGuid ?? "all"}
          buyGuid={salesBuyGuid}
          onOpenPicks={() => openView(BUSINESS_PICKS_VIEW)}
        />
      ) : (
        <OrdersView
          key={pickFilter ?? "all"}
          canAct={!!access.data?.canFulfilOrders}
          initialFilter={pickFilter}
          selection={isSellingToolsEnabled ? pickSelection : undefined}
        />
      )}
      {tipsTopic ? <BusinessTipsSheet topic={tipsTopic} visible={tips.isOpen} onClose={tips.close} /> : null}
    </Screen>
  );
}
