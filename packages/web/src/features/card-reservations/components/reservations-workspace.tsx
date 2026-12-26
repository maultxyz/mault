import { ConfirmDialog } from "@/components/confirm-dialog";
import { BusinessTour } from "@/features/business/components/business-tour";
import { BUSINESS_RESERVATIONS_TOUR } from "@/features/business/lib/business-tours";
import { EmptyState } from "@/components/empty-state";
import { SidebarListSkeleton } from "@/components/sidebar-list-skeleton";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { useSellingToolsEnabled } from "@/features/business/api/use-selling-tools-enabled";
import { BusinessMobileSectionTabs } from "@/features/business/components/business-mobile-section-tabs";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { BusinessSplitView } from "@/features/business/components/business-split-view";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { useBusinessAccess, useBusinessAction } from "@/features/business/api/use-business";
import { BusinessUpgradeCallout } from "@/features/business/components/business-upgrade-callout";
import {
  cardReservationsQueryOptions,
  collectCardReservations,
  createCardReservationPick,
  releaseCardReservations,
  reopenCardReservations,
} from "@/features/card-reservations/api/card-reservations";
import {
  BusinessListFilters,
  BusinessStatusFilter,
} from "@/features/business/components/business-status-filter";
import { CardReservationRequestCard } from "@/features/card-reservations/components/card-reservation-request-card";
import { CardReservationRequestDetail } from "@/features/card-reservations/components/card-reservation-request-detail";
import { CardReservationRequestList } from "@/features/card-reservations/components/card-reservation-request-list";
import { CardReservationRequestSkeleton } from "@/features/card-reservations/components/card-reservation-request-skeleton";
import { cardReservationBusyKey } from "@/features/card-reservations/lib/card-reservation-busy-key";
import { useCanOpenShopCatalogs } from "@/features/card-reservations/lib/use-can-open-shop-catalogs";
import { useCardReservationConfirmText } from "@/features/card-reservations/lib/use-card-reservation-confirm-text";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  CARD_RESERVATION_LIST_SKELETON_COUNT,
  CARD_RESERVATION_REQUEST_PARAM,
} from "@/lib/constants/card-reservations";
import {
  PICK_ALL_RESERVATIONS_BUSY_KEY,
  pickBatchPath,
  picksPath,
  SHOP_CATALOGS_PATH,
} from "@/lib/constants/business";
import { ListSearchInput } from "@/components/list-search-input";
import {
  MOBILE_CIRCLE_BUTTON_CLASS,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
} from "@/lib/constants/nav";
import type {
  CardReservationActionTarget,
  CardReservationConfirmation,
  CardReservationRequestSectionProps,
} from "@/lib/interfaces/card-reservations";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  BUSINESS_LIST_SEARCH_MAX_LENGTH,
  CARD_RESERVATION_CLOSED_STATUSES,
  CARD_RESERVATION_LIST_VIEWS,
  CARD_RESERVATION_OPEN_STAGES,
  type CardReservationStage,
  cardReservationGroupStage,
  groupCardReservationsByRequest,
  type CardReservationListView,
  type CardReservationRequestGroup,
} from "@magic-vault/shared";
import { IconBookmark, IconListCheck, IconLoader2 } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

function CardReservationRequestSection({
  title,
  description,
  groups,
  ...handlers
}: CardReservationRequestSectionProps) {
  const headingId = useId();
  if (groups.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <div>
        <h2 id={headingId} className="text-sm font-semibold">
          {title}
        </h2>
        {description && <p className="text-xs text-foreground/70">{description}</p>}
      </div>
      <div className="flex flex-col gap-2">
        {groups.map((group) => (
          <CardReservationRequestCard key={group.requestGuid} group={group} {...handlers} />
        ))}
      </div>
    </section>
  );
}

export function ReservationsWorkspace() {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const hasSellingTools = useSellingToolsEnabled();
  const { orgId, access } = useBusinessAccess();
  const runBusinessAction = useBusinessAction();
  const navigate = useNavigate();
  const canOpenShopCatalogs = useCanOpenShopCatalogs();
  const confirmText = useCardReservationConfirmText();
  const [view, setView] = useState<CardReservationListView>(CARD_RESERVATION_LIST_VIEWS[0]);
  const [confirmation, setConfirmation] = useState<CardReservationConfirmation>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState("");
  const debouncedListSearch = listSearch.trim();
  const list = useQuery(cardReservationsQueryOptions(orgId, view, debouncedListSearch));
  const [stageFilter, setStageFilter] = useState<CardReservationStage | null>(null);
  const filterStages: readonly CardReservationStage[] =
    view === "active" ? CARD_RESERVATION_OPEN_STAGES : CARD_RESERVATION_CLOSED_STATUSES;
  const listSearchInput = (
    <BusinessListFilters
      search={
        <ListSearchInput
          value={listSearch}
          onChange={setListSearch}
          placeholder={t("search.reservationsPlaceholder")}
          maxLength={BUSINESS_LIST_SEARCH_MAX_LENGTH}
        />
      }
      filter={
        <BusinessStatusFilter<CardReservationStage>
          statuses={filterStages}
          value={stageFilter}
          onChange={setStageFilter}
          labelOf={(stage) => t(`reservations.stages.${stage}`)}
        />
      }
    />
  );
  const groups = groupCardReservationsByRequest(list.data ?? []).filter(
    (group) => !stageFilter || cardReservationGroupStage(group) === stageFilter,
  );
  const isFiltered = debouncedListSearch !== "" || stageFilter !== null;
  const hasNoRequests = !list.isPending && !list.isError && groups.length === 0 && !isFiltered;
  const noRequestsState = (
    <EmptyState
      icon={IconBookmark}
      title={t(`reservations.empty.${view}Title`)}
      description={t(`reservations.empty.${view}Description`)}
      action={
        view === "active" &&
        canOpenShopCatalogs && (
          <Button variant="outline" nativeButton={false} render={<Link to={SHOP_CATALOGS_PATH} />}>
            {t("reservations.empty.openCatalogs")}
          </Button>
        )
      }
    />
  );
  const noMatchesState = (
    <EmptyState
      size="compact"
      icon={IconBookmark}
      title={t("search.noResultsTitle")}
      description={
        debouncedListSearch
          ? t("search.noResultsDescription", { query: debouncedListSearch })
          : t("filters.noMatchesDescription")
      }
    />
  );
  const readyGroups = groups.filter((group) => cardReservationGroupStage(group) === "readyForPickup");
  const pullGroups = groups.filter((group) => {
    const stage = cardReservationGroupStage(group);
    return stage === "toPull" || stage === "beingPicked";
  });
  const waitingGroups = groups.filter((group) => cardReservationGroupStage(group) === "waiting");
  const listedGroups =
    view === "active" ? [...readyGroups, ...pullGroups, ...waitingGroups] : groups;
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedGuid = searchParams.get(CARD_RESERVATION_REQUEST_PARAM);
  const selectedGroup =
    listedGroups.find((group) => group.requestGuid === requestedGuid) ?? listedGroups[0] ?? null;
  const selectRequest = (requestGuid: string) =>
    setSearchParams({ [CARD_RESERVATION_REQUEST_PARAM]: requestGuid }, { replace: true });
  const changeView = (nextView: CardReservationListView) => {
    setView(nextView);
    setStageFilter(null);
    setSearchParams({}, { replace: true });
  };
  const canAct = !!access?.canFulfilOrders && !access.isLocked;
  const handlers = {
    canAct,
    busyKey,
    onCollect: (target: CardReservationActionTarget) =>
      setConfirmation({ action: "collect", target }),
    onRelease: (target: CardReservationActionTarget) =>
      setConfirmation({ action: "release", target }),
    onCreatePick: (group: CardReservationRequestGroup) => void createPick(group),
    onReopen:
      canAct && view === "closed"
        ? (target: CardReservationActionTarget) => setConfirmation({ action: "reopen", target })
        : undefined,
  };

  async function createPick(group: CardReservationRequestGroup) {
    setBusyKey(cardReservationBusyKey({ kind: "request", group }, "pick"));
    const created = await runBusinessAction(
      () =>
        createCardReservationPick(group.requestGuid, {
          name: t("reservations.pickName", { name: group.guestName }),
        }),
      t("reservations.pickCreated", { count: group.toPullCount, name: group.guestName }),
    );
    setBusyKey(null);
    if (created?.data) navigate(picksPath(created.data.orderGuid));
  }

  async function pickAllTogether() {
    setBusyKey(PICK_ALL_RESERVATIONS_BUSY_KEY);
    const orderGuids: string[] = [];
    for (const group of pullGroups) {
      if (group.pickOrders.length > 0) {
        orderGuids.push(...group.pickOrders.map((order) => order.guid));
        continue;
      }
      const created = await runBusinessAction(() =>
        createCardReservationPick(group.requestGuid, {
          name: t("reservations.pickName", { name: group.guestName }),
        }),
      );
      if (created?.data) orderGuids.push(created.data.orderGuid);
    }
    setBusyKey(null);
    if (orderGuids.length > 0) navigate(pickBatchPath(orderGuids));
  }

  const confirm = async () => {
    if (!confirmation) return;
    const { action, target } = confirmation;
    setBusyKey(cardReservationBusyKey(target));
    if (action === "reopen") {
      const reopened = await runBusinessAction(() => reopenCardReservations(target));
      setBusyKey(null);
      setConfirmation(null);
      if (!reopened?.data) return;
      const { reopenedCount, skippedCount } = reopened.data;
      const { guestName, requestGuid } = target.group;
      toast.success(
        [
          t("reservations.reopen.done", { count: reopenedCount, name: guestName }),
          skippedCount > 0 ? t("reservations.reopen.skipped", { count: skippedCount }) : null,
        ]
          .filter(Boolean)
          .join(" "),
      );
      changeView("active");
      selectRequest(requestGuid);
      return;
    }
    const text = confirmText(confirmation);
    await runBusinessAction<unknown>(
      () =>
        action === "collect" ? collectCardReservations(target) : releaseCardReservations(target),
      text.success,
    );
    setBusyKey(null);
    setConfirmation(null);
  };

  const viewSwitch = (
    <div data-tour="reservations-lists">
      <ResponsiveSegmented<CardReservationListView>
        label={t("reservations.listLabel")}
        items={CARD_RESERVATION_LIST_VIEWS.map((listView) => ({
          key: listView,
          label: t(`reservations.lists.${listView}`),
        }))}
        value={view}
        onChange={changeView}
      />
    </div>
  );

  const content = list.isPending ? (
    <CardReservationRequestSkeleton />
  ) : list.isError ? (
    <LoadErrorCallout message={t("errors.loadFailed")} onRetry={() => void list.refetch()} />
  ) : hasNoRequests ? (
    noRequestsState
  ) : groups.length === 0 ? (
    noMatchesState
  ) : view === "active" ? (
    <>
      <CardReservationRequestSection
        title={t("reservations.readySection", { count: readyGroups.length })}
        description={t("reservations.readySectionDescription")}
        groups={readyGroups}
        {...handlers}
      />
      <CardReservationRequestSection
        title={t("reservations.pullSection", { count: pullGroups.length })}
        description={t("reservations.pullSectionDescription")}
        groups={pullGroups}
        {...handlers}
      />
      <CardReservationRequestSection
        title={t("reservations.waitingSection", { count: waitingGroups.length })}
        description={t("reservations.waitingSectionDescription")}
        groups={waitingGroups}
        {...handlers}
      />
    </>
  ) : (
    <CardReservationRequestSection
      title={t("reservations.lists.closed")}
      groups={groups}
      {...handlers}
      canAct={false}
    />
  );

  const shownConfirmText = confirmation ? confirmText(confirmation) : null;
  const confirmDialog = (
    <ConfirmDialog
      open={confirmation !== null}
      onOpenChange={(open) => {
        if (!open) setConfirmation(null);
      }}
      title={shownConfirmText?.title ?? ""}
      description={shownConfirmText?.description ?? ""}
      confirmLabel={shownConfirmText?.confirmLabel ?? ""}
      cancelLabel={t("actions.back")}
      destructive={confirmation?.action === "release"}
      isPending={busyKey !== null}
      onConfirm={() => void confirm()}
    />
  );

  const pickAllButton = hasSellingTools && canAct && view === "active" && pullGroups.length > 1 && (
    <Button
      variant="outline"
      disabled={busyKey !== null}
      onClick={() => void pickAllTogether()}
    >
      {busyKey === PICK_ALL_RESERVATIONS_BUSY_KEY ? (
        <IconLoader2 className="animate-spin motion-reduce:animate-none" />
      ) : (
        <IconListCheck />
      )}
      {t("reservations.pickAllTogether", { count: pullGroups.length })}
    </Button>
  );

  if (isMobile) {
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <MobilePageHeader
          title={t("views.reservations")}
          actions={
            <BusinessTour
              tour={BUSINESS_RESERVATIONS_TOUR}
              className={MOBILE_CIRCLE_BUTTON_CLASS}
            />
          }
        >
          <BusinessMobileSectionTabs view="reservations" />
        </MobilePageHeader>
        <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
          <div className="flex flex-col gap-4 p-4">
            {access?.isLocked && <BusinessUpgradeCallout />}
            {viewSwitch}
            {listSearchInput}
            {pickAllButton}
            <div data-tour="reservations-requests" className="flex flex-col gap-4">
              {content}
            </div>
          </div>
        </div>
        {confirmDialog}
      </div>
    );
  }

  const sidebarList = list.isPending ? (
    <SidebarListSkeleton rows={CARD_RESERVATION_LIST_SKELETON_COUNT} />
  ) : list.isError || hasNoRequests ? null : groups.length === 0 ? (
    noMatchesState
  ) : (
    <div data-tour="reservations-requests" className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
      {view === "active" ? (
        <>
          <CardReservationRequestList
            title={t("reservations.readySection", { count: readyGroups.length })}
            groups={readyGroups}
            selectedRequestGuid={selectedGroup?.requestGuid ?? null}
            onSelect={selectRequest}
          />
          <CardReservationRequestList
            title={t("reservations.pullSection", { count: pullGroups.length })}
            groups={pullGroups}
            selectedRequestGuid={selectedGroup?.requestGuid ?? null}
            onSelect={selectRequest}
          />
          <CardReservationRequestList
            title={t("reservations.waitingSection", { count: waitingGroups.length })}
            groups={waitingGroups}
            selectedRequestGuid={selectedGroup?.requestGuid ?? null}
            onSelect={selectRequest}
          />
        </>
      ) : (
        <CardReservationRequestList
          title={t("reservations.lists.closed")}
          groups={groups}
          selectedRequestGuid={selectedGroup?.requestGuid ?? null}
          showsStage
          onSelect={selectRequest}
        />
      )}
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <BusinessPageHeader
        view="reservations"
        description={t("reservations.description")}
        actions={<BusinessTour tour={BUSINESS_RESERVATIONS_TOUR} />}
      />
      <BusinessSplitView
        list={
          <>
            {viewSwitch}
            {listSearchInput}
            {pickAllButton}
            {sidebarList}
          </>
        }
      >
        {access?.isLocked && <BusinessUpgradeCallout />}
        {list.isPending ? (
          <CardReservationRequestSkeleton requests={1} />
        ) : list.isError ? (
          <LoadErrorCallout message={t("errors.loadFailed")} onRetry={() => void list.refetch()} />
        ) : selectedGroup ? (
          <CardReservationRequestDetail
            key={selectedGroup.requestGuid}
            group={selectedGroup}
            {...handlers}
            canAct={handlers.canAct && view === "active"}
          />
        ) : hasNoRequests ? (
          noRequestsState
        ) : null}
      </BusinessSplitView>
      {confirmDialog}
    </div>
  );
}
