import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert, useWindowDimensions, View } from "react-native";
import {
  TRADE_OFFER_THEY_OFFER_TITLE_KEYS,
  canCounterTradeOffer,
  formatPrice,
  formatTradeOfferCash,
  isTradeOfferBeingPicked,
  isTradeOfferCountered,
  tradeOffersBlockedByAcceptedOffer,
  tradeOfferOfferKind,
  tradeOfferOfferedCardCount,
  tradeOfferPickProgress,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Pill } from "@/components/ui/pill";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SectionHeader } from "@/components/ui/section-header";
import { Surface } from "@/components/ui/surface";
import { TabStrip } from "@/components/ui/tab-strip";
import {
  acceptTradeOffer,
  declineTradeOffer,
  tradeOffersQueryOptions,
} from "@/features/trade-offers/api/trade-offers";
import { useTradeOfferPicking } from "@/features/trade-offers/api/use-trade-offer-picking";
import { useTradeOfferAcceptMode } from "@/features/trade-offers/api/use-trade-offer-accept-mode";
import { useTradeOfferCountersEnabled } from "@/features/trade-offers/api/use-trade-offer-counters-enabled";
import { TradeLookingForUpdate } from "@/features/looking-for/components/trade-looking-for-update";
import { GuestModerationRows } from "@/features/guest-moderation/components/guest-moderation-rows";
import { useUnavailableTradeOffersPrompt } from "@/features/trade-offers/api/use-unavailable-trade-offers-prompt";
import { TradeOfferConflictNotices } from "@/features/trade-offers/components/trade-offer-conflict-notices";
import { TradeOfferOfferedCash } from "@/features/trade-offers/components/trade-offer-offered-cash";
import { TradeOfferPickList } from "@/features/trade-offers/components/trade-offer-pick-list";
import { TradeOfferReceivedCards } from "@/features/trade-offers/components/trade-offer-received-cards";
import { TradeOfferReviewSide } from "@/features/trade-offers/components/trade-offer-review-side";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import {
  TRADE_OFFER_ACCEPT_HINT_KEYS,
  TRADE_OFFER_STATUS_TONES,
  TRADE_OFFER_TWO_COLUMN_MIN_WINDOW_WIDTH,
  TRADE_OFFERS_QUERY_KEY,
} from "@/lib/constants/trade-offers";
import type { TradeOfferResponseChoice, TradeOfferReviewProps, TradeOfferSide } from "@/lib/interfaces/trade-offers";
import { tradeOfferSourceLabel } from "@/features/trade-offers/lib/trade-offer-source-label";

export function TradeOfferReview({ offer }: TradeOfferReviewProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const promptUnavailableOffers = useUnavailableTradeOffersPrompt();
  const { width } = useWindowDimensions();
  const showsTwoColumns = width >= TRADE_OFFER_TWO_COLUMN_MIN_WINDOW_WIDTH;
  const [visibleSide, setVisibleSide] = useState<TradeOfferSide>("wanted");
  const picking = useTradeOfferPicking(offer);
  const isPending = offer.status === "pending";
  const isPicking = isTradeOfferBeingPicked(offer);
  const counter = isTradeOfferCountered(offer) ? (offer.counter ?? null) : null;
  const acceptMode = useTradeOfferAcceptMode();
  const canCounter = useTradeOfferCountersEnabled() && canCounterTradeOffer(offer);
  const openCounter = () => {
    router.back();
    router.push({ pathname: "/trade-offer-counter/[guid]", params: { guid: offer.guid } });
  };
  const openPick = (pickGuid: string) => router.push({ pathname: "/business/order/[guid]", params: { guid: pickGuid } });
  const progress = tradeOfferPickProgress(offer.wanted, picking.remainingScanIds);
  const offeredCount = tradeOfferOfferedCardCount(offer);
  const isInPerson = offer.linkKind === "inPerson";
  const valueDifference = Math.round((offer.offeredValue - offer.wantedValue) * 100) / 100;
  const respond = useMutation({
    mutationFn: async ({ accepts, removesCardsNow }: TradeOfferResponseChoice) =>
      accepts
        ? acceptTradeOffer(
            offer.guid,
            t("tradeOffers.pickName", { name: offer.guestName || t("tradeOffers.library.unnamedGuest") }),
            removesCardsNow,
          )
        : (await declineTradeOffer(offer.guid), null),
    onSuccess: async (result, { accepts, removesCardsNow }) => {
      const pickGuid = result?.pickGuid ?? null;
      AccessibilityInfo.announceForAccessibility(
        !accepts
          ? t("tradeOffers.declined")
          : pickGuid
            ? t("tradeOffers.pickCreated")
            : removesCardsNow
              ? t("tradeOffers.acceptedRemoved", { count: result?.removedCount ?? 0 })
              : t("tradeOffers.pickList.started"),
      );
      void queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] });
      if (!accepts) {
        router.back();
        return;
      }
      const openCreatedPick = () => {
        if (pickGuid) openPick(pickGuid);
      };
      const offers = await queryClient
        .fetchQuery({ ...tradeOffersQueryOptions(orgId), staleTime: 0 })
        .catch(() => []);
      const blockedOffers = tradeOffersBlockedByAcceptedOffer(offer.guid, offers);
      if (blockedOffers.length > 0) promptUnavailableOffers(blockedOffers, openCreatedPick);
      else openCreatedPick();
    },
  });

  const confirmAccept = () =>
    acceptMode === "askForPick"
      ? Alert.alert(
          t("tradeOffers.acceptTitle"),
          t("tradeOffers.acceptPickMessage", { count: offer.wanted.length }),
          [
            { text: t("tradeOffers.cancel"), style: "cancel" },
            {
              text: t("tradeOffers.acceptPickNo"),
              onPress: () => respond.mutate({ accepts: true, removesCardsNow: true }),
            },
            {
              text: t("tradeOffers.acceptPickYes"),
              onPress: () => respond.mutate({ accepts: true, removesCardsNow: false }),
            },
          ],
        )
      : Alert.alert(
          t("tradeOffers.acceptTitle"),
          t(
            acceptMode === "removeNow"
              ? "tradeOffers.removeAcceptDescription"
              : "tradeOffers.pickList.acceptDescription",
            { count: offer.wanted.length },
          ),
          [
            { text: t("tradeOffers.cancel"), style: "cancel" },
            {
              text: t("tradeOffers.accept"),
              onPress: () => respond.mutate({ accepts: true, removesCardsNow: acceptMode === "removeNow" }),
            },
          ],
        );

  const confirmDecline = () =>
    Alert.alert(t("tradeOffers.declineTitle"), t("tradeOffers.declineDescription"), [
      { text: t("tradeOffers.cancel"), style: "cancel" },
      { text: t("tradeOffers.decline"), style: "destructive", onPress: () => respond.mutate({ accepts: false, removesCardsNow: false }) },
    ]);

  const confirmFinish = () =>
    Alert.alert(
      t("tradeOffers.pickList.finishTitle"),
      t("tradeOffers.pickList.finishDescription", { count: picking.remainingScanIds.length }),
      [
        { text: t("tradeOffers.cancel"), style: "cancel" },
        { text: t("tradeOffers.pickList.finish"), style: "destructive", onPress: picking.finish },
      ],
    );

  const wantedSide = isPicking ? (
    <TradeOfferPickList
      offer={offer}
      remainingScanIds={picking.remainingScanIds}
      placements={picking.placements}
      undoablePickScanIds={picking.undoablePickScanIds}
      onPicked={picking.markPicked}
      onUndoPick={picking.undoPick}
    />
  ) : (
    <TradeOfferReviewSide
      title={
        isInPerson
          ? t("tradeOffers.inPerson.youGave", { count: offer.wanted.length })
          : t("tradeOffers.theyWant", { count: offer.wanted.length })
      }
      cards={offer.wanted}
      prices={offer.wantedPrices}
      placements={offer.wantedPlacements}
      priceSource={offer.priceSource}
    >
      {offer.givenCash ? (
        <ListGroup>
          <ListRow icon="coins" title={t("tradeOffers.cashAmount", { amount: formatTradeOfferCash(offer.givenCash) })} />
        </ListGroup>
      ) : null}
    </TradeOfferReviewSide>
  );
  const offeredSide = (
    <TradeOfferReviewSide
      title={
        isInPerson
          ? t("tradeOffers.inPerson.youGot", { count: offeredCount })
          : t(TRADE_OFFER_THEY_OFFER_TITLE_KEYS[tradeOfferOfferKind(offer)], { count: offeredCount })
      }
      cards={offer.offered}
      prices={offer.offeredPrices}
      priceSource={offer.priceSource}
    >
      <TradeOfferOfferedCash offer={offer} />
    </TradeOfferReviewSide>
  );

  return (
    <PinnedActionsLayout
      actionsDirection="row"
      actions={
        isPending ? (
          <>
            <Button
              style={{ flex: 1 }}
              variant="destructive"
              label={t("tradeOffers.decline")}
              loading={respond.isPending && respond.variables?.accepts === false}
              disabled={respond.isPending}
              onPress={confirmDecline}
            />
            {canCounter ? (
              <Button
                style={{ flex: 1 }}
                variant="secondary"
                label={t("tradeOffers.counter.button")}
                disabled={respond.isPending}
                onPress={openCounter}
              />
            ) : null}
            {counter ? null : (
              <Button
                style={{ flex: 1 }}
                label={t("tradeOffers.accept")}
                loading={respond.isPending && respond.variables?.accepts === true}
                disabled={respond.isPending}
                onPress={confirmAccept}
              />
            )}
          </>
        ) : isPicking ? (
          <Button
            style={{ flex: 1 }}
            label={t("tradeOffers.pickList.finish")}
            loading={picking.isFinishing}
            disabled={picking.isFinishing}
            onPress={confirmFinish}
          />
        ) : offer.pick ? (
          <Button
            style={{ flex: 1 }}
            variant={offer.pick.status === "open" ? "primary" : "secondary"}
            label={t("tradeOffers.openPick")}
            onPress={() => offer.pick && openPick(offer.pick.guid)}
          />
        ) : null
      }
    >
      {respond.isError ? <Callout tone="destructive" title={t("tradeOffers.respondFailed")} error={respond.error} /> : null}
      {picking.pickError ? <Callout tone="destructive" title={picking.pickError} /> : null}
      {!isPending ? (
        <Pill label={t(`tradeOffers.library.status.${offer.status}`)} tone={TRADE_OFFER_STATUS_TONES[offer.status]} />
      ) : null}
      {offer.pick ? (
        <AppText size="sm" tone="secondary">
          {t(`tradeOffers.pickStatus.${offer.pick.status}`)}
        </AppText>
      ) : null}
      <AppText size="sm" tone="secondary">
        {isInPerson
          ? t("tradeOffers.inPerson.recordedOn", { date: new Date(offer.createdAt).toLocaleString(i18n.language) })
          : t("tradeOffers.reviewDescription", {
              source: tradeOfferSourceLabel(offer, t),
              date: new Date(offer.createdAt).toLocaleString(i18n.language),
            })}
      </AppText>
      {counter ? (
        <Callout
          tone="info"
          title={t("tradeOffers.counter.waitingTitle")}
          description={[
            t("tradeOffers.counter.waitingDescription", {
              date: new Date(counter.counteredAt).toLocaleString(i18n.language),
              name: offer.guestName || t("tradeOffers.library.unnamedGuest"),
            }),
            counter.note ? t("tradeOffers.counter.yourNote", { note: counter.note }) : null,
          ]
            .filter(Boolean)
            .join("\n")}
        />
      ) : isPending ? (
        <AppText size="sm" tone="secondary">
          {t(TRADE_OFFER_ACCEPT_HINT_KEYS[acceptMode])}
        </AppText>
      ) : null}
      <TradeOfferConflictNotices offer={offer} canCounter={canCounter} />
      <TradeOfferReceivedCards offer={offer} />
      <TradeLookingForUpdate offer={offer} />
      {isPicking ? (
        <Surface style={{ gap: SPACING.sm }}>
          <AppText size="sm" weight="medium" accessibilityLiveRegion="polite">
            {t("tradeOffers.pickList.progress", { picked: progress.pickedCount, count: progress.totalCount })}
          </AppText>
          <View style={{ flexDirection: "row" }}>
            <ProgressBar
              fraction={progress.totalCount > 0 ? progress.pickedCount / progress.totalCount : 0}
              accessibilityValue={{ min: 0, max: progress.totalCount, now: progress.pickedCount }}
            />
          </View>
        </Surface>
      ) : null}
      <Surface style={{ gap: SPACING.sm }}>
        <View style={{ flexDirection: "row", gap: SPACING.md }}>
          <View style={{ flex: 1 }}>
            <AppText size="xs" tone="secondary">
              {t("tradeOffers.theyGetValue")}
            </AppText>
            <AppText size="lg" weight="semibold">
              {formatPrice(offer.wantedValue, offer.priceSource)}
            </AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText size="xs" tone="secondary">
              {t("tradeOffers.youGetValue")}
            </AppText>
            <AppText size="lg" weight="semibold">
              {formatPrice(offer.offeredValue, offer.priceSource)}
            </AppText>
          </View>
        </View>
        <AppText
          size="xs"
          style={{
            color:
              valueDifference > 0
                ? colors.successForeground
                : valueDifference < 0
                  ? colors.warningForeground
                  : colors.foregroundSecondary,
          }}
        >
          {valueDifference > 0
            ? t("tradeOffers.youGainValue", { amount: formatPrice(valueDifference, offer.priceSource) })
            : valueDifference < 0
              ? t("tradeOffers.youLoseValue", { amount: formatPrice(-valueDifference, offer.priceSource) })
              : t("tradeOffers.evenValue")}
        </AppText>
        {[...offer.wantedPrices, ...offer.offeredPrices].some((price) => price == null) ? (
          <AppText size="xs" tone="secondary">
            {t("tradeOffers.missingPrices")}
          </AppText>
        ) : null}
      </Surface>
      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("tradeOffers.contact")} />
        <Surface style={{ gap: SPACING.xs }}>
          {offer.linkKind !== "inPerson" && offer.isFromAccount !== undefined ? (
            <AppText size="sm" tone="secondary">
              {offer.isFromAccount ? t("guestKind.signedInDescription") : t("guestKind.guestDescription")}
            </AppText>
          ) : null}
          {offer.guestContact ? (
            <AppText selectable>{offer.guestContact}</AppText>
          ) : (
            <AppText tone="secondary">{t("tradeOffers.noContact")}</AppText>
          )}
          {offer.guestNote ? (
            <AppText size="sm" tone="secondary" selectable>
              {offer.guestNote}
            </AppText>
          ) : null}
        </Surface>
        {!isInPerson && offer.isGuestBlocked !== undefined ? (
          <GuestModerationRows
            target={{ source: "tradeOffer", guid: offer.guid }}
            guestName={offer.guestName || t("tradeOffers.library.unnamedGuest")}
            isGuestBlocked={offer.isGuestBlocked}
          />
        ) : null}
      </View>
      {showsTwoColumns ? (
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.lg }}>
          <View style={{ flex: 1, minWidth: 0 }}>{wantedSide}</View>
          <View style={{ flex: 1, minWidth: 0 }}>{offeredSide}</View>
        </View>
      ) : (
        <>
          <TabStrip
            inline
            items={[
              { value: "wanted", label: t("tradeOffers.sideTabs.wanted", { count: offer.wanted.length }) },
              { value: "offered", label: t("tradeOffers.sideTabs.offered", { count: offeredCount }) },
            ]}
            value={visibleSide}
            onChange={setVisibleSide}
          />
          {visibleSide === "wanted" ? wantedSide : offeredSide}
        </>
      )}
    </PinnedActionsLayout>
  );
}
