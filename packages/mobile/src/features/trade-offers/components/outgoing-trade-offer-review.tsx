import {
  DEFAULT_PRICE_SOURCE,
  TRADE_OFFER_YOU_OFFERED_TITLE_KEYS,
  isTradeOfferCountered,
  type TradeOfferCounterAnswer,
  tradeOfferOfferKind,
  tradeOfferOfferedCardCount,
} from "@magic-vault/shared";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert, useWindowDimensions, View } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import {
  answerTradeOfferCounter,
  markOutgoingTradeOfferDeclinesSeen,
} from "@/features/trade-offers/api/outgoing-trade-offers";
import { OutgoingTradeOfferCounter } from "@/features/trade-offers/components/outgoing-trade-offer-counter";
import { AppText } from "@/components/ui/app-text";
import { Pill } from "@/components/ui/pill";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { Surface } from "@/components/ui/surface";
import { TabStrip } from "@/components/ui/tab-strip";
import { TradeOfferOfferedCash } from "@/features/trade-offers/components/trade-offer-offered-cash";
import { TradeOfferReviewSide } from "@/features/trade-offers/components/trade-offer-review-side";
import { SPACING } from "@/lib/constants/theme";
import {
  OUTGOING_TRADE_OFFERS_QUERY_KEY,
  TRADE_OFFER_STATUS_TONES,
  TRADE_OFFER_TWO_COLUMN_MIN_WINDOW_WIDTH,
} from "@/lib/constants/trade-offers";
import type { OutgoingTradeOfferReviewProps, TradeOfferSide } from "@/lib/interfaces/trade-offers";

export function OutgoingTradeOfferReview({ offer }: OutgoingTradeOfferReviewProps) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { mutate: markDeclinesSeen } = useMutation({
    mutationFn: markOutgoingTradeOfferDeclinesSeen,
    onSettled: () => queryClient.invalidateQueries({ queryKey: [OUTGOING_TRADE_OFFERS_QUERY_KEY] }),
  });
  useEffect(() => {
    if (offer.hasUnseenDecline) markDeclinesSeen([offer.guid]);
  }, [offer.guid, offer.hasUnseenDecline, markDeclinesSeen]);
  const counter = isTradeOfferCountered(offer) ? (offer.counter ?? null) : null;
  const shopName = offer.sentToName ?? t("tradeOffers.sent.unknownRecipient");
  const answer = useMutation({
    mutationFn: (choice: TradeOfferCounterAnswer) => answerTradeOfferCounter(offer.guid, choice),
    onSuccess: (_result, choice) => {
      AccessibilityInfo.announceForAccessibility(
        t(choice === "accept" ? "tradeOffers.sent.counter.accepted" : "tradeOffers.sent.counter.declined"),
      );
      return queryClient.invalidateQueries({ queryKey: [OUTGOING_TRADE_OFFERS_QUERY_KEY] });
    },
  });
  const confirmAnswer = (choice: TradeOfferCounterAnswer) =>
    Alert.alert(
      t(choice === "accept" ? "tradeOffers.sent.counter.acceptTitle" : "tradeOffers.sent.counter.declineTitle"),
      t(
        choice === "accept"
          ? "tradeOffers.sent.counter.acceptDescription"
          : "tradeOffers.sent.counter.declineDescription",
        { name: shopName },
      ),
      [
        { text: t("tradeOffers.cancel"), style: "cancel" },
        {
          text: t(choice === "accept" ? "tradeOffers.sent.counter.accept" : "tradeOffers.sent.counter.decline"),
          style: choice === "decline" ? "destructive" : "default",
          onPress: () => answer.mutate(choice),
        },
      ],
    );
  const { width } = useWindowDimensions();
  const showsTwoColumns = width >= TRADE_OFFER_TWO_COLUMN_MIN_WINDOW_WIDTH;
  const [visibleSide, setVisibleSide] = useState<TradeOfferSide>("wanted");
  const offeredCount = tradeOfferOfferedCardCount(offer);
  const wantedPrices = useMemo(() => offer.wanted.map(() => null), [offer.wanted]);
  const offeredPrices = useMemo(() => offer.offered.map(() => null), [offer.offered]);
  const formatDate = (value: string) => new Date(value).toLocaleString(i18n.language);

  const wantedSide = (
    <TradeOfferReviewSide
      title={t("tradeOffers.sent.youWant", { count: offer.wanted.length })}
      cards={offer.wanted}
      prices={wantedPrices}
      priceSource={DEFAULT_PRICE_SOURCE}
      showsPrices={false}
    />
  );
  const offeredSide = (
    <TradeOfferReviewSide
      title={t(TRADE_OFFER_YOU_OFFERED_TITLE_KEYS[tradeOfferOfferKind(offer)], { count: offeredCount })}
      cards={offer.offered}
      prices={offeredPrices}
      priceSource={DEFAULT_PRICE_SOURCE}
      showsPrices={false}
    >
      <TradeOfferOfferedCash offer={offer} />
    </TradeOfferReviewSide>
  );

  return (
    <PinnedActionsLayout
      actionsDirection="row"
      actions={
        counter ? (
          <>
            <Button
              style={{ flex: 1 }}
              variant="secondary"
              label={t("tradeOffers.sent.counter.decline")}
              loading={answer.isPending && answer.variables === "decline"}
              disabled={answer.isPending}
              onPress={() => confirmAnswer("decline")}
            />
            <Button
              style={{ flex: 1 }}
              label={t("tradeOffers.sent.counter.accept")}
              loading={answer.isPending && answer.variables === "accept"}
              disabled={answer.isPending}
              onPress={() => confirmAnswer("accept")}
            />
          </>
        ) : undefined
      }
    >
      {answer.isError ? (
        <Callout tone="destructive" title={t("tradeOffers.sent.counter.failed")} error={answer.error} />
      ) : null}
      {counter ? <OutgoingTradeOfferCounter offer={offer} counter={counter} /> : null}
      <Pill
        label={counter ? t("tradeOffers.sent.counter.status") : t(`tradeOffers.sent.status.${offer.status}`)}
        tone={counter ? "info" : TRADE_OFFER_STATUS_TONES[offer.status]}
      />
      <AppText size="sm" tone="secondary">
        {[
          t("tradeOffers.sent.detailDescription", { date: formatDate(offer.createdAt) }),
          offer.respondedAt
            ? t("tradeOffers.sent.answeredOn", { date: formatDate(offer.respondedAt) })
            : counter
              ? t("tradeOffers.sent.counter.waitingOnYou")
              : t("tradeOffers.sent.waitingHint"),
        ].join("\n")}
      </AppText>
      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("tradeOffers.sent.yourDetails")} />
        <Surface style={{ gap: SPACING.xs }}>
          <AppText selectable>{offer.guestName}</AppText>
          {offer.guestContact ? (
            <AppText size="sm" tone="secondary" selectable>
              {offer.guestContact}
            </AppText>
          ) : null}
          {offer.guestNote ? (
            <AppText size="sm" tone="secondary" selectable>
              {offer.guestNote}
            </AppText>
          ) : null}
        </Surface>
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
              { value: "wanted", label: t("tradeOffers.sent.sideTabs.wanted", { count: offer.wanted.length }) },
              { value: "offered", label: t("tradeOffers.sent.sideTabs.offered", { count: offeredCount }) },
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
