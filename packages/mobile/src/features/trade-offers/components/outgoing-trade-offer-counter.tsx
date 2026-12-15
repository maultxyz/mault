import { DEFAULT_PRICE_SOURCE, formatTradeOfferCash } from "@magic-vault/shared";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { Surface } from "@/components/ui/surface";
import { TradeOfferReviewSide } from "@/features/trade-offers/components/trade-offer-review-side";
import { SPACING } from "@/lib/constants/theme";
import type { OutgoingTradeOfferCounterProps, TradeOfferCounterCashProps } from "@/lib/interfaces/trade-offers";

function CounterCash({ cash }: TradeOfferCounterCashProps) {
  const { t } = useTranslation();
  if (!cash) return null;
  return (
    <ListGroup>
      <ListRow icon="coins" title={t("tradeOffers.cashAmount", { amount: formatTradeOfferCash(cash) })} />
    </ListGroup>
  );
}

export function OutgoingTradeOfferCounter({ offer, counter }: OutgoingTradeOfferCounterProps) {
  const { t, i18n } = useTranslation();
  const getPrices = useMemo(() => counter.wanted.map(() => null), [counter.wanted]);
  const givePrices = useMemo(() => counter.offered.map(() => null), [counter.offered]);
  const giveCount = counter.offered.reduce((sum, card) => sum + card.quantity, 0);

  return (
    <View style={{ gap: SPACING.md }}>
      <Callout
        tone="info"
        title={t("tradeOffers.sent.counter.title", {
          name: offer.sentToName ?? t("tradeOffers.sent.unknownRecipient"),
        })}
        description={t("tradeOffers.sent.counter.description", {
          date: new Date(counter.counteredAt).toLocaleString(i18n.language),
        })}
      />
      {counter.note ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("tradeOffers.sent.counter.message")} />
          <Surface>
            <AppText selectable>{counter.note}</AppText>
          </Surface>
        </View>
      ) : null}
      <TradeOfferReviewSide
        title={t("tradeOffers.sent.counter.youGet", { count: counter.wanted.length })}
        cards={counter.wanted}
        prices={getPrices}
        priceSource={DEFAULT_PRICE_SOURCE}
        showsPrices={false}
      >
        <CounterCash cash={counter.givenCash} />
      </TradeOfferReviewSide>
      <TradeOfferReviewSide
        title={t("tradeOffers.sent.counter.youGive", { count: giveCount })}
        cards={counter.offered}
        prices={givePrices}
        priceSource={DEFAULT_PRICE_SOURCE}
        showsPrices={false}
      >
        <CounterCash cash={counter.offeredCash} />
      </TradeOfferReviewSide>
      <SectionHeader title={t("tradeOffers.sent.counter.originalTitle")} />
    </View>
  );
}
