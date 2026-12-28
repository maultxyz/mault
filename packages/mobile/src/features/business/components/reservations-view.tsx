import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import {
  CARD_RESERVATION_LIST_FILTERS,
  cardReservationGroupSections,
  closedReservationCountOf,
  isClosedCardReservationGroup,
  matchesCardReservationListFilter,
  MISSING_PRICE_TEXT,
  formatPrice,
  cardReservationGroupStageCounts,
  cardReservationStage,
  reopenableReservationsOf,
  isActiveCardReservationStatus,
  type CardReservationListFilter,
  type CardReservationRequestGroup,
} from "@magic-vault/shared";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { CheckboxIndicator } from "@/components/ui/checkbox-indicator";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { IconBadge } from "@/components/ui/icon-badge";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { CardReservationGroupsSkeleton } from "@/features/card-reservations/components/card-reservation-groups-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { Pill } from "@/components/ui/pill";
import { SectionHeader } from "@/components/ui/section-header";
import {
  collectCardReservations,
  createCardReservationPick,
  releaseCardReservations,
  reopenCardReservations,
} from "@/features/business/api/business";
import { useCardReservationGroups } from "@/features/business/api/use-card-reservation-groups";
import { usePickReservationsTogether } from "@/features/business/api/use-pick-reservations-together";
import { useMobileSellingToolsEnabled } from "@/features/business/api/use-mobile-selling-tools-enabled";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { BusinessListSearch } from "@/features/business/components/business-list-search";
import { BusinessStatusFilter } from "@/features/business/components/business-status-filter";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { tradeOfferPlacementLines } from "@/features/trade-offers/lib/placement-lines";
import { useTheme } from "@/hooks/use-theme";
import {
  BUSINESS_LIST_SEARCH_DEBOUNCE_MS,
  CARD_RESERVATION_ACTION_COLLECT,
  CARD_RESERVATION_ACTION_RELEASE,
  CARD_RESERVATION_ACTION_REOPEN,
  CARD_RESERVATION_STAGE_TONES,
} from "@/lib/constants/business";
import {
  CARD_RESERVATION_SKELETON_CARDS_PER_GROUP,
  CARD_RESERVATION_SKELETON_GROUP_COUNT,
} from "@/lib/constants/card-reservations";
import { LIST_ROW_ICON_SIZE } from "@/lib/constants/ui";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type {
  ReservationsViewProps,
  CardReservationCardActionsTarget,
  CardReservationGroupActions,
  CardReservationGroupProps,
  CardReservationRequestSectionProps,
  MobileCardReservationTarget,
} from "@/lib/interfaces/business";
import { useGuestBlock } from "@/features/guest-moderation/api/guest-moderation";
import { GuestReportSheet } from "@/features/guest-moderation/components/guest-report-sheet";
import { guestKindLabelKey } from "@/lib/guest-kind";
import {
  GUEST_MODERATION_ACTION_REPORT,
  GUEST_MODERATION_ACTION_TOGGLE_BLOCK,
} from "@/lib/constants/guest-moderation";

function CardReservationGroup({ group, actions: groupActions, selection }: CardReservationGroupProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const formatDateTime = (iso: string | null) =>
    iso ? new Date(iso).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" }) : "";
  const isSelecting = selection?.isSelecting === true;
  const isSelected = isSelecting && selection.groups.some(({ requestGuid }) => requestGuid === group.requestGuid);
  const actions = isSelecting ? undefined : groupActions;
  const activeCount = group.heldCount + group.waitingCount;
  const closedCount = isClosedCardReservationGroup(group) ? 0 : closedReservationCountOf(group);
  const priceSource = group.reservations[0]?.priceSource;
  const customerSummary = (
    activeCount > 0
      ? [
          group.isGuestBlocked ? t("guestModeration.blockedLabel") : null,
          t("business.reservations.groupSummary", {
            cards: t("business.reservations.cardCount", { count: group.reservations.length }),
            stages: [
              ...cardReservationGroupStageCounts(group).map(({ stage, count }) =>
                t(`business.reservations.stageCounts.${stage}`, { count }),
              ),
              ...(closedCount > 0 ? [t("business.reservations.stageCounts.closed", { count: closedCount })] : []),
            ].join(", "),
          }),
          group.heldCount > 0 && priceSource
            ? t(
                group.hasMissingHeldPrices
                  ? "business.reservations.heldTotalMissingPrices"
                  : "business.reservations.heldTotal",
                { total: formatPrice(group.heldPriceTotal, priceSource) },
              )
            : null,
        ]
      : [group.isGuestBlocked ? t("guestModeration.blockedLabel") : null, group.catalogName, formatDateTime(group.createdAt)]
  )
    .filter(Boolean)
    .join(" · ");
  const canOpenMore = !!actions && actions.hasMoreActions(group);
  const showsCardActions = !!actions && activeCount > 1;
  const reopenableCount = reopenableReservationsOf(group).length;
  const showsCardReopen = group.reservations.length > 1;
  const requestTarget: MobileCardReservationTarget = { kind: "request", requestGuid: group.requestGuid };

  return (
    <ListGroup>
      <ListRow
        leading={
          isSelecting ? (
            <CheckboxIndicator checked={isSelected} />
          ) : (
            <IconBadge name="bookmark" size={LIST_ROW_ICON_SIZE} />
          )
        }
        checked={isSelecting ? isSelected : undefined}
        title={group.guestName}
        subtitle={customerSummary}
        subtitleNumberOfLines={1}
        right={canOpenMore ? <Icon name="more" size={18} color={colors.foregroundSecondary} /> : undefined}
        accessibilityHint={canOpenMore ? t("business.reservations.customerHint") : undefined}
        onPress={
          isSelecting
            ? () => selection.toggle(group)
            : actions && canOpenMore
              ? () => actions.onOpenMore(group)
              : undefined
        }
        onLongPress={selection && !isSelecting ? () => selection.start(group) : undefined}
        longPressLabel={t("business.reservations.bulk.select")}
      />
      {group.reservations.map((reservation) => {
        const { card } = reservation;
        const isActive = isActiveCardReservationStatus(reservation.status);
        const stage = cardReservationStage(reservation);
        const timing =
          reservation.status === "ready"
            ? reservation.holdExpiresAt
              ? t("business.reservations.heldUntil", { date: formatDateTime(reservation.holdExpiresAt) })
              : null
            : reservation.status === "waiting"
              ? t("business.reservations.inLinePosition", {
                  position: reservation.queuePosition ?? 0,
                  total: reservation.queueLength,
                })
              : t("business.reservations.closedOn", { date: formatDateTime(reservation.closedAt) });
        const placement = isActive ? (tradeOfferPlacementLines([reservation.placement], t)[0] ?? null) : null;
        const where =
          stage === "beingPicked" && reservation.pickOrderName
            ? t("business.reservations.inPick", { name: reservation.pickOrderName })
            : stage === "toPull"
              ? (placement ?? timing)
              : timing;
        const priceLabel =
          reservation.price == null
            ? t("tradeOffers.cardList.noPrice")
            : formatPrice(reservation.price, reservation.priceSource);
        const opensCardActions =
          (showsCardActions && isActive) || (showsCardReopen && reservation.canReopen === true);
        return (
          <ListRow
            key={reservation.guid}
            leading={<CardThumbnail imageUrl={card.imageUrl} />}
            title={card.name}
            subtitle={[
              card.setName || card.setCode.toUpperCase(),
              t(`trade.conditions.${card.condition}`),
              card.isFoil ? t("tradeOffers.cardList.foil") : null,
              where,
            ]
              .filter(Boolean)
              .join(" · ")}
            subtitleNumberOfLines={1}
            right={
              <View style={{ alignItems: "flex-end", gap: SPACING.xs, flexShrink: 0 }}>
                {isActive ? (
                  <AppText weight="semibold" numberOfLines={1} accessibilityLabel={priceLabel}>
                    {reservation.price == null ? MISSING_PRICE_TEXT : priceLabel}
                  </AppText>
                ) : null}
                <Pill
                  label={t(`business.reservations.stages.${stage}`)}
                  tone={CARD_RESERVATION_STAGE_TONES[stage]}
                />
              </View>
            }
            accessibilityHint={opensCardActions ? t("business.reservations.cardHint") : undefined}
            onPress={actions && opensCardActions ? () => actions.onOpenCard(group, reservation.guid) : undefined}
          />
        );
      })}
      {actions && activeCount === 0 && reopenableCount > 0 ? (
        <View style={{ flexDirection: "row", paddingHorizontal: SCREEN_GUTTER, paddingTop: SPACING.sm, paddingBottom: SPACING.md }}>
          <Button
            variant="secondary"
            icon="restore"
            label={t("business.reservations.reopen.group", { count: reopenableCount })}
            accessibilityLabel={t("business.reservations.reopen.groupFor", { count: reopenableCount, name: group.guestName })}
            onPress={() => actions.onReopen(group, requestTarget)}
          />
        </View>
      ) : null}
      {actions && activeCount > 0 ? (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: SPACING.sm,
            paddingHorizontal: SCREEN_GUTTER,
            paddingTop: SPACING.sm,
            paddingBottom: SPACING.md,
          }}
        >
          {group.toPullCount > 0 ? (
            <Button
              variant={group.readyForPickupCount > 0 ? "secondary" : "primary"}
              icon="checkAll"
              label={t("business.reservations.createPick", { count: group.toPullCount })}
              accessibilityLabel={t("business.reservations.createPickFor", { count: group.toPullCount, name: group.guestName })}
              onPress={() => actions.onCreatePick(group)}
            />
          ) : null}
          {group.pickOrders.map((order) => (
            <Button
              key={order.guid}
              variant="secondary"
              icon="checkAll"
              label={t("business.reservations.openPick", { name: order.name })}
              onPress={() => actions.onOpenPick(order.guid)}
            />
          ))}
          {group.heldCount > 0 ? (
            <Button
              variant={group.readyForPickupCount > 0 ? "primary" : "secondary"}
              icon="check"
              label={t("business.reservations.pickedUpGroup", { count: group.heldCount })}
              accessibilityLabel={t("business.reservations.pickedUpGroupFor", { count: group.heldCount, name: group.guestName })}
              onPress={() => actions.onCollect(group, requestTarget)}
            />
          ) : null}
          <Button
            variant="ghost"
            label={t("business.reservations.releaseGroup", { count: activeCount })}
            accessibilityLabel={t("business.reservations.releaseGroupFor", { count: activeCount, name: group.guestName })}
            onPress={() => actions.onRelease(group, requestTarget)}
          />
        </View>
      ) : null}
    </ListGroup>
  );
}

function CardReservationRequestSection({ title, groups, actions, selection }: CardReservationRequestSectionProps) {
  if (groups.length === 0) return null;
  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={title} />
      <View style={{ gap: SPACING.md }}>
        {groups.map((group) => (
          <CardReservationGroup key={group.requestGuid} group={group} actions={actions} selection={selection} />
        ))}
      </View>
    </View>
  );
}

export function ReservationsView({ canAct, onOpenCatalogs, selection }: ReservationsViewProps) {
  const { t, i18n } = useTranslation();
  const formatDateTime = (iso: string) =>
    new Date(iso).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" });
  const { run } = useBusinessAction();
  const isSellingToolsEnabled = useMobileSellingToolsEnabled();
  const { isPicking, pickTogether } = usePickReservationsTogether();
  const [actionsFor, setActionsFor] = useState<CardReservationRequestGroup | null>(null);
  const [cardActionsFor, setCardActionsFor] = useState<CardReservationCardActionsTarget | null>(null);
  const [reportFor, setReportFor] = useState<CardReservationRequestGroup | null>(null);
  const block = useGuestBlock();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), BUSINESS_LIST_SEARCH_DEBOUNCE_MS);
  const reservations = useCardReservationGroups(debouncedSearch);
  const [statusFilter, setStatusFilter] = useState<CardReservationListFilter | null>(null);
  const groups = reservations.groups.filter((group) => matchesCardReservationListFilter(group, statusFilter));
  const sections = cardReservationGroupSections(groups);

  const confirmCollect = (group: CardReservationRequestGroup, target: MobileCardReservationTarget) => {
    const reservation =
      target.kind === "reservation"
        ? group.reservations.find((candidate) => candidate.guid === target.reservationGuid)
        : null;
    const priceSource = group.reservations[0]?.priceSource;
    const title = reservation
      ? t("business.reservations.collectConfirmTitle", { name: reservation.card.name })
      : t("business.reservations.collectGroupConfirmTitle", { count: group.heldCount, name: group.guestName });
    const description = reservation
      ? reservation.price == null
        ? t("business.reservations.collectConfirmDescriptionNoPrice")
        : t("business.reservations.collectConfirmDescription", {
            price: formatPrice(reservation.price, reservation.priceSource),
          })
      : [
          t(
            group.hasMissingHeldPrices
              ? "business.reservations.collectGroupConfirmDescriptionMissingPrices"
              : "business.reservations.collectGroupConfirmDescription",
            {
              count: group.heldCount,
              total: priceSource ? formatPrice(group.heldPriceTotal, priceSource) : "",
            },
          ),
          group.waitingCount > 0
            ? t("business.reservations.collectGroupWaitingNote", { count: group.waitingCount })
            : null,
        ]
          .filter(Boolean)
          .join(" ");
    const success = reservation
      ? t("business.reservations.collected", { name: reservation.card.name })
      : t("business.reservations.collectedGroup", { count: group.heldCount, name: group.guestName });
    Alert.alert(title, description, [
      { text: t("business.back"), style: "cancel" },
      {
        text: reservation
          ? t("business.reservations.pickedUp")
          : t("business.reservations.pickedUpGroup", { count: group.heldCount }),
        onPress: () => void run(() => collectCardReservations(target), success),
      },
    ]);
  };

  const confirmRelease = (group: CardReservationRequestGroup, target: MobileCardReservationTarget) => {
    const activeCount = group.heldCount + group.waitingCount;
    const reservation =
      target.kind === "reservation"
        ? group.reservations.find((candidate) => candidate.guid === target.reservationGuid)
        : null;
    const title = reservation
      ? t("business.reservations.releaseCardConfirmTitle", { card: reservation.card.name, name: group.guestName })
      : t("business.reservations.releaseGroupConfirmTitle", { count: activeCount, name: group.guestName });
    const description = reservation
      ? t("business.reservations.releaseConfirmDescription")
      : t("business.reservations.releaseGroupConfirmDescription", { count: activeCount });
    const success = reservation
      ? t("business.reservations.releasedCard", { card: reservation.card.name, name: group.guestName })
      : t("business.reservations.releasedGroup", { count: activeCount, name: group.guestName });
    Alert.alert(title, description, [
      { text: t("business.back"), style: "cancel" },
      {
        text: reservation
          ? t("business.reservations.release")
          : t("business.reservations.releaseGroup", { count: activeCount }),
        style: "destructive",
        onPress: () => void run(() => releaseCardReservations(target), success),
      },
    ]);
  };

  const confirmReopen = (group: CardReservationRequestGroup, target: MobileCardReservationTarget) => {
    const reopened =
      target.kind === "reservation"
        ? group.reservations.filter(({ guid }) => guid === target.reservationGuid)
        : reopenableReservationsOf(group);
    const description = [
      t("business.reservations.reopen.confirmDescription"),
      reopened.some(({ status }) => status === "collected") ? t("business.reservations.reopen.removesSales") : null,
    ]
      .filter(Boolean)
      .join(" ");
    Alert.alert(
      t("business.reservations.reopen.confirmTitle", { count: reopened.length, name: group.guestName }),
      description,
      [
        { text: t("business.back"), style: "cancel" },
        {
          text: t("business.reservations.reopen.button"),
          onPress: () =>
            void run(
              () => reopenCardReservations(target),
              ({ reopenedCount, skippedCount }) =>
                [
                  t("business.reservations.reopen.done", { count: reopenedCount, name: group.guestName }),
                  skippedCount > 0 ? t("business.reservations.reopen.skipped", { count: skippedCount }) : null,
                ]
                  .filter(Boolean)
                  .join(" "),
              () => setStatusFilter(null),
            ),
        },
      ],
    );
  };

  const createPick = (group: CardReservationRequestGroup) =>
    void run(
      () =>
        createCardReservationPick(group.requestGuid, {
          name: t("business.reservations.pickName", { name: group.guestName }),
        }),
      t("business.reservations.pickCreated", { count: group.toPullCount, name: group.guestName }),
      (created) => router.push({ pathname: "/business/order/[guid]", params: { guid: created.orderGuid } }),
    );

  const groupActions: CardReservationGroupActions | undefined =
    canAct
      ? {
          hasMoreActions: (group) =>
            group.isGuestBlocked !== undefined || !!group.guestContact || !!group.guestNote,
          onOpenMore: setActionsFor,
          onOpenCard: (group, reservationGuid) => setCardActionsFor({ group, reservationGuid }),
          onCreatePick: createPick,
          onOpenPick: (orderGuid) => router.push({ pathname: "/business/order/[guid]", params: { guid: orderGuid } }),
          onCollect: confirmCollect,
          onRelease: confirmRelease,
          onReopen: confirmReopen,
        }
      : undefined;

  const groupOptions = (group: CardReservationRequestGroup) =>
    group.isGuestBlocked === undefined
      ? []
      : [
          { value: GUEST_MODERATION_ACTION_REPORT, label: t("guestModeration.report") },
          {
            value: GUEST_MODERATION_ACTION_TOGGLE_BLOCK,
            label: t(group.isGuestBlocked ? "guestModeration.unblock" : "guestModeration.block"),
          },
        ];

  const cardActionReservation = cardActionsFor
    ? cardActionsFor.group.reservations.find((reservation) => reservation.guid === cardActionsFor.reservationGuid)
    : undefined;
  const cardOptions = cardActionReservation?.canReopen
    ? [{ value: CARD_RESERVATION_ACTION_REOPEN, label: t("business.reservations.reopen.button") }]
    : cardActionReservation
      ? [
          ...(cardActionReservation.status === "ready"
            ? [{ value: CARD_RESERVATION_ACTION_COLLECT, label: t("business.reservations.pickedUp") }]
            : []),
          { value: CARD_RESERVATION_ACTION_RELEASE, label: t("business.reservations.release") },
        ]
      : [];

  const runGroupAction = (option: string) => {
    const group = actionsFor;
    setActionsFor(null);
    if (!group) return;
    if (option === GUEST_MODERATION_ACTION_REPORT) {
      setReportFor(group);
      return;
    }
    if (option === GUEST_MODERATION_ACTION_TOGGLE_BLOCK) {
      block.mutate({
        target: { source: "cardReservationRequest", guid: group.requestGuid },
        guestName: group.guestName,
        blocks: !group.isGuestBlocked,
      });
    }
  };

  const runCardAction = (option: string) => {
    const target = cardActionsFor;
    setCardActionsFor(null);
    if (!target) return;
    const reservationTarget: MobileCardReservationTarget = { kind: "reservation", reservationGuid: target.reservationGuid };
    if (option === CARD_RESERVATION_ACTION_COLLECT) confirmCollect(target.group, reservationTarget);
    if (option === CARD_RESERVATION_ACTION_RELEASE) confirmRelease(target.group, reservationTarget);
    if (option === CARD_RESERVATION_ACTION_REOPEN) confirmReopen(target.group, reservationTarget);
  };

  const content = reservations.isPending ? (
    <CardReservationGroupsSkeleton
      groupCount={CARD_RESERVATION_SKELETON_GROUP_COUNT}
      cardsPerGroup={CARD_RESERVATION_SKELETON_CARDS_PER_GROUP}
    />
  ) : reservations.isError ? (
    <Callout
      tone="destructive"
      title={t("business.loadFailed")}
      action={
        <Button
          size="sm"
          variant="secondary"
          label={t("recovery.retry")}
          loading={reservations.isRefetching}
          onPress={reservations.refetch}
        />
      }
    />
  ) : groups.length === 0 ? (
    <EmptyState
      icon="bookmark"
      title={
        debouncedSearch || statusFilter
          ? t("business.search.noResultsTitle")
          : t("business.reservations.empty.title")
      }
      description={
        debouncedSearch
          ? t("business.search.noResultsDescription", { query: debouncedSearch })
          : statusFilter
            ? t("business.filters.noMatchesDescription")
            : t("business.reservations.empty.description")
      }
      action={
        onOpenCatalogs && !debouncedSearch && !statusFilter ? (
          <Button
            variant="secondary"
            icon="store"
            label={t("business.reservations.empty.openCatalogs")}
            onPress={onOpenCatalogs}
          />
        ) : undefined
      }
    />
  ) : (
    <>
      <CardReservationRequestSection
        title={t("business.reservations.readySection", { count: sections.ready.length })}
        groups={sections.ready}
        actions={groupActions}
        selection={selection}
      />
      <CardReservationRequestSection
        title={t("business.reservations.pullSection", { count: sections.pull.length })}
        groups={sections.pull}
        actions={groupActions}
        selection={selection}
      />
      <CardReservationRequestSection
        title={t("business.reservations.waitingSection", { count: sections.waiting.length })}
        groups={sections.waiting}
        actions={groupActions}
        selection={selection}
      />
      <CardReservationRequestSection
        title={t("business.reservations.closedSection", { count: sections.closed.length })}
        groups={sections.closed}
        actions={groupActions}
        selection={selection}
      />
    </>
  );

  const showsFilters = groups.length > 0 || !!search || !!debouncedSearch || !!statusFilter;

  return (
    <View style={{ gap: SPACING.lg }}>
      {showsFilters ? (
      <View style={{ gap: SPACING.sm }}>
        <BusinessListSearch
          value={search}
          onChange={setSearch}
          placeholder={t("business.search.reservationsPlaceholder")}
        />
        <BusinessStatusFilter<CardReservationListFilter>
          statuses={CARD_RESERVATION_LIST_FILTERS}
          value={statusFilter}
          onChange={setStatusFilter}
          labelOf={(filter) =>
            t(
              filter === "open" || filter === "closed"
                ? `business.reservations.filters.${filter}`
                : `business.reservations.stages.${filter}`,
            )
          }
        />
      </View>
      ) : null}
      {isSellingToolsEnabled && canAct && !selection?.isSelecting && sections.pull.length > 1 ? (
        <Button
          icon="checkAll"
          label={t("business.reservations.pickAllTogether", { count: sections.pull.length })}
          loading={isPicking}
          onPress={() => void pickTogether(sections.pull)}
        />
      ) : null}
      {content}
      <OptionSheet
        visible={!!actionsFor}
        title={actionsFor?.guestName ?? ""}
        description={
          actionsFor
            ? [
                actionsFor.isFromAccount === null ? null : t(guestKindLabelKey(actionsFor.isFromAccount)),
                actionsFor.guestContact,
                [actionsFor.catalogName, formatDateTime(actionsFor.createdAt)].filter(Boolean).join(" · "),
                actionsFor.guestNote,
                actionsFor.reservations.every(({ canReopen }) => canReopen === false)
                  ? t("business.reservations.reopen.notPossible")
                  : null,
              ]
                .filter(Boolean)
                .join("\n")
            : undefined
        }
        options={actionsFor ? groupOptions(actionsFor) : []}
        selected={[]}
        onSelect={runGroupAction}
        onClose={() => setActionsFor(null)}
      />
      <OptionSheet
        visible={!!cardActionReservation}
        title={cardActionReservation?.card.name ?? ""}
        description={cardActionsFor?.group.guestName}
        options={cardOptions}
        selected={[]}
        onSelect={runCardAction}
        onClose={() => setCardActionsFor(null)}
      />
      <GuestReportSheet
        target={reportFor ? { source: "cardReservationRequest", guid: reportFor.requestGuid } : null}
        guestName={reportFor?.guestName ?? ""}
        onClose={() => setReportFor(null)}
      />
    </View>
  );
}
