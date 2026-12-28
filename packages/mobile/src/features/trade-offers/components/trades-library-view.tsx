import {
  buildTradesInboxItems,
  filterTradesInboxItems,
  formatCompactPriceInCurrency,
  formatPrice,
  guestCardReservationCounts,
  isTradeOfferBeingPicked,
  isTradeOfferCountered,
  isTradeOfferUnavailable,
  unavailableTradeOffers,
  PRICE_SOURCE_FIELDS,
  TRADES_INBOX_KINDS,
  tradeOfferOfferedCardCount,
  type TradesInboxKind,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { Pill } from "@/components/ui/pill";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { SectionHeaderSkeleton } from "@/components/ui/section-header-skeleton";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { billingQueryOptions } from "@/features/org/api/billing";
import { myCardReservationsQueryOptions } from "@/features/card-reservations/api/my-card-reservations";
import {
  MyCardReservationActionsSheet,
  useMyCardReservationGroupSummary,
  useMyCardReservationNewGuids,
} from "@/features/card-reservations/components/my-card-reservation-actions";
import { StatusMessagesSwitch } from "@/features/status-messages/components/status-messages-switch";
import { outgoingTradeOffersQueryOptions } from "@/features/trade-offers/api/outgoing-trade-offers";
import { tradeOffersQueryOptions } from "@/features/trade-offers/api/trade-offers";
import { useUnavailableTradeOffersPrompt } from "@/features/trade-offers/api/use-unavailable-trade-offers-prompt";
import { NewTradeSheets } from "@/features/trade-offers/components/new-trade-sheets";
import { tradeOfferSourceLabel } from "@/features/trade-offers/lib/trade-offer-source-label";
import { useMobileSellingToolsEnabled } from "@/features/business/api/use-mobile-selling-tools-enabled";
import { BusinessListSearch } from "@/features/business/components/business-list-search";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { BUSINESS_LIST_SEARCH_DEBOUNCE_MS } from "@/lib/constants/business";
import { useActiveOrgId } from "@/hooks/use-org";
import { useSession } from "@/lib/auth/session";
import { guestKindLabelKey } from "@/lib/guest-kind";
import { SPACING } from "@/lib/constants/theme";
import {
  TRADE_OFFER_STATUS_TONES,
  TRADE_OFFERS_SKELETON_ROWS,
  TRADES_INBOX_KIND_ALL,
} from "@/lib/constants/trade-offers";
import type { MyCardReservationGroup } from "@/lib/interfaces/card-reservations";
import type { LibraryViewProps } from "@/lib/interfaces/library";
import type { NewTradeSheet, TradesInboxRowProps, TradesInboxSectionProps } from "@/lib/interfaces/trade-offers";

function TradesInboxRow({
  item,
  newReservationGuids,
  onOpenReservation,
}: TradesInboxRowProps) {
  const { t, i18n } = useTranslation();
  const groupSummary = useMyCardReservationGroupSummary();
  const date = new Date(item.date).toLocaleDateString(i18n.language, { dateStyle: "medium" });
  const kindLabel = t(`tradeOffers.inbox.kinds.${item.kind}`);

  if (item.kind === "received") {
    const { offer } = item;
    const offeredCount = offer.offered.reduce((sum, card) => sum + card.quantity, 0);
    return (
      <ListRow
        icon="transfer"
        title={
          offer.guestName ||
          (offer.linkKind === "inPerson" ? t("tradeOffers.inPerson.title") : t("tradeOffers.library.unnamedGuest"))
        }
        subtitle={`${
          offer.linkKind === "inPerson"
            ? t("tradeOffers.inPerson.rowDetails", { given: offer.wanted.length, received: offeredCount })
            : t("tradeOffers.library.rowDetails", {
                source: tradeOfferSourceLabel(offer, t),
                wanted: offer.wanted.length,
                offered: offeredCount,
              })
        }\n${[
          kindLabel,
          date,
          offer.linkKind !== "inPerson" && offer.isFromAccount !== undefined
            ? t(guestKindLabelKey(offer.isFromAccount))
            : null,
        ]
          .filter(Boolean)
          .join(" · ")}`}
        right={
          <View style={{ alignItems: "flex-end", gap: SPACING.xs, flexShrink: 0 }}>
            <AppText
              weight="semibold"
              numberOfLines={1}
              accessibilityLabel={formatPrice(offer.offeredValue, offer.priceSource)}
            >
              {formatCompactPriceInCurrency(offer.offeredValue, PRICE_SOURCE_FIELDS[offer.priceSource].currency)}
            </AppText>
            {isTradeOfferBeingPicked(offer) ? (
              <Pill
                label={t("tradeOffers.library.picking", { count: offer.remainingPickScanIds?.length ?? 0 })}
                tone="info"
              />
            ) : isTradeOfferUnavailable(offer) ? (
              <Pill label={t("tradeOffers.conflicts.badge")} tone="warning" />
            ) : isTradeOfferCountered(offer) ? (
              <Pill label={t("tradeOffers.counter.badge")} tone="info" />
            ) : offer.status !== "pending" ? (
              <Pill
                label={t(`tradeOffers.library.status.${offer.status}`)}
                tone={TRADE_OFFER_STATUS_TONES[offer.status]}
              />
            ) : null}
          </View>
        }
        accessibilityHint={t("tradeOffers.review")}
        onPress={() => router.push({ pathname: "/trade-offer/[guid]", params: { guid: offer.guid } })}
      />
    );
  }

  if (item.kind === "sent") {
    const { offer } = item;
    return (
      <ListRow
        icon="send"
        title={offer.sentToName ?? t("tradeOffers.sent.unknownRecipient")}
        subtitle={`${t("tradeOffers.sent.rowDetails", {
          wanted: offer.wanted.length,
          offered: tradeOfferOfferedCardCount(offer),
        })}\n${kindLabel} · ${date}`}
        right={
          isTradeOfferCountered(offer) ? (
            <Pill label={t("tradeOffers.sent.counter.status")} tone="info" />
          ) : (
            <Pill label={t(`tradeOffers.sent.status.${offer.status}`)} tone={TRADE_OFFER_STATUS_TONES[offer.status]} />
          )
        }
        accessibilityHint={t("tradeOffers.sent.openHint")}
        onPress={() => router.push({ pathname: "/sent-trade-offer/[guid]", params: { guid: offer.guid } })}
      />
    );
  }

  const group: MyCardReservationGroup = { requestGuid: item.requestGuid, reservations: item.reservations };
  const hasNew = item.reservations.some((reservation) => newReservationGuids.has(reservation.guid));
  const isReadyForPickup = guestCardReservationCounts(item.reservations).readyForPickup > 0;
  return (
    <ListRow
      icon="bookmark"
      title={item.reservations[0]?.catalogName ?? t("myReservations.unknownCatalog")}
      subtitle={`${groupSummary(group)}\n${kindLabel} · ${date}`}
      subtitleNumberOfLines={3}
      right={
        isReadyForPickup || hasNew ? (
          <View style={{ alignItems: "flex-end", gap: SPACING.xs, flexShrink: 0 }}>
            {isReadyForPickup ? <Pill label={t("myReservations.status.readyForPickup")} tone="success" /> : null}
            {hasNew ? <Pill label={t("myReservations.new")} tone="primary" /> : null}
          </View>
        ) : undefined
      }
      accessibilityHint={t("myReservations.actionsHint")}
      onPress={() => onOpenReservation(group)}
    />
  );
}

function TradesInboxSection({ title, items, newReservationGuids, onOpenReservation }: TradesInboxSectionProps) {
  if (items.length === 0) return null;
  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={title} />
      <ListGroup>
        {items.map((item) => (
          <TradesInboxRow
            key={item.key}
            item={item}
            newReservationGuids={newReservationGuids}
            onOpenReservation={onOpenReservation}
          />
        ))}
      </ListGroup>
    </View>
  );
}

export function TradesLibraryView({ title, viewSwitcher }: LibraryViewProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const userId = useSession().user?.id ?? null;
  const { box: boxParam } = useLocalSearchParams<{ box?: string }>();
  const [kind, setKind] = useState<TradesInboxKind | null>(
    TRADES_INBOX_KINDS.find((candidate) => candidate === boxParam) ?? null,
  );
  useEffect(() => {
    const requestedKind = TRADES_INBOX_KINDS.find((candidate) => candidate === boxParam);
    if (requestedKind) setKind(requestedKind);
  }, [boxParam]);
  const receivedOffers = useQuery(tradeOffersQueryOptions(orgId));
  const sentOffers = useQuery(outgoingTradeOffersQueryOptions(userId));
  const myReservations = useQuery(myCardReservationsQueryOptions(userId));
  const newReservationGuids = useMyCardReservationNewGuids();
  const blockedOffers = unavailableTradeOffers(receivedOffers.data ?? []);
  const promptUnavailableOffers = useUnavailableTradeOffersPrompt();
  const billing = useQuery(billingQueryOptions(orgId));
  const areTradeLinksListed = billing.data?.featureFlags?.tradeLinksList === true;
  const [openReservation, setOpenReservation] = useState<MyCardReservationGroup | null>(null);
  const [newTradeSheet, setNewTradeSheet] = useState<NewTradeSheet | null>(null);

  const items = useMemo(
    () => buildTradesInboxItems(receivedOffers.data ?? [], sentOffers.data ?? [], myReservations.data ?? []),
    [receivedOffers.data, sentOffers.data, myReservations.data],
  );
  const isSellingToolsEnabled = useMobileSellingToolsEnabled();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), BUSINESS_LIST_SEARCH_DEBOUNCE_MS);
  const isNarrowed = !!kind || debouncedSearch.length > 0;
  const listedItems = useMemo(() => filterTradesInboxItems(items, { kind, state: null, search: isSellingToolsEnabled ? debouncedSearch : "" }), [items, kind, isSellingToolsEnabled, debouncedSearch]);
  const isLoading = receivedOffers.isLoading || sentOffers.isLoading || myReservations.isLoading;
  const failures = [
    { kind: "received" as const, query: receivedOffers },
    { kind: "sent" as const, query: sentOffers },
    { kind: "reservations" as const, query: myReservations },
  ].filter(({ query }) => query.isError);

  return (
    <Screen
      onRefresh={() =>
        Promise.all([receivedOffers.refetch(), sentOffers.refetch(), myReservations.refetch()])
      }
      header={
        <PageHeader
          title={title}
          subtitle={t("tradeOffers.library.subtitle")}
          actions={
            <View style={{ flexDirection: "row", gap: SPACING.sm }}>
              {areTradeLinksListed ? (
                <IconButton
                  icon="link"
                  accessibilityLabel={t("tradeOffers.tradeLinks.button")}
                  onPress={() => router.push("/trade-links")}
                />
              ) : null}
              <IconButton
                icon="plus"
                accessibilityLabel={t("tradeOffers.newTrade.button")}
                onPress={() => setNewTradeSheet("kind")}
              />
            </View>
          }
        >
          {viewSwitcher}
        </PageHeader>
      }
    >
      <SegmentedControl
        options={[TRADES_INBOX_KIND_ALL, ...TRADES_INBOX_KINDS].map((value) => ({
          value,
          label: t(`tradeOffers.inbox.filters.${value}`),
        }))}
        value={kind ?? TRADES_INBOX_KIND_ALL}
        onChange={(next) => setKind(TRADES_INBOX_KINDS.find((candidate) => candidate === next) ?? null)}
      />
      {isSellingToolsEnabled && !isLoading && (items.length > 0 || search.length > 0) ? (
        <BusinessListSearch value={search} onChange={setSearch} placeholder={t("tradeOffers.inbox.searchPlaceholder")} />
      ) : null}
      {kind === "sent" ? <StatusMessagesSwitch kind="tradeOffers" /> : null}
      {kind === "reservations" ? <StatusMessagesSwitch kind="cardReservations" /> : null}
      {blockedOffers.length > 0 && (kind === null || kind === "received") ? (
        <Callout
          tone="warning"
          title={t("tradeOffers.conflicts.blockedTitle", { count: blockedOffers.length })}
          description={t("tradeOffers.conflicts.blockedDescription")}
          action={
            <Button
              size="sm"
              variant="secondary"
              label={t("tradeOffers.conflicts.review")}
              onPress={() => promptUnavailableOffers(blockedOffers)}
            />
          }
        />
      ) : null}
      {failures.map(({ kind: failedKind, query }) => (
        <Callout
          key={failedKind}
          tone="destructive"
          title={t(`tradeOffers.inbox.loadFailed.${failedKind}`)}
          action={
            <Button
              size="sm"
              variant="secondary"
              label={t("recovery.retry")}
              loading={query.isRefetching}
              onPress={() => void query.refetch()}
            />
          }
        />
      ))}
      {isLoading ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeaderSkeleton />
          <ListSkeleton rows={TRADE_OFFERS_SKELETON_ROWS} hasSubtitle subtitleLines={2} />
        </View>
      ) : listedItems.length === 0 ? (
        <EmptyState
          icon="transfer"
          title={isNarrowed ? t("tradeOffers.inbox.noMatchesTitle") : t("tradeOffers.inbox.emptyTitle")}
          description={isNarrowed ? t("tradeOffers.inbox.noMatchesDescription") : t("tradeOffers.inbox.emptyDescription")}
        />
      ) : (
        <View style={{ gap: SPACING.lg }}>
          <TradesInboxSection
            title={t("tradeOffers.inbox.states.open")}
            items={listedItems.filter((item) => item.isOpen)}
            newReservationGuids={newReservationGuids}
            onOpenReservation={setOpenReservation}
          />
          <TradesInboxSection
            title={t("tradeOffers.inbox.states.closed")}
            items={listedItems.filter((item) => !item.isOpen)}
            newReservationGuids={newReservationGuids}
            onOpenReservation={setOpenReservation}
          />
        </View>
      )}
      <MyCardReservationActionsSheet group={openReservation} onClose={() => setOpenReservation(null)} />
      <NewTradeSheets openSheet={newTradeSheet} onOpenSheetChange={setNewTradeSheet} />
    </Screen>
  );
}
