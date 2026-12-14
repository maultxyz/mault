import { CompactValue } from "@/components/compact-value";
import { Badge } from "@/components/ui/badge";
import { formatDay } from "@/features/business/lib/format";
import { TradeOfferRowBadge } from "@/features/trade-offers/components/trade-offer-row-badge";
import { tradeOfferGuestLabel, tradeOfferRowDetails } from "@/features/trade-offers/lib/trade-offer-row-text";
import {
  TRADE_OFFER_STATUS_BADGE_VARIANTS,
  TRADES_INBOX_KIND_ICONS,
} from "@/lib/constants/trade-offers";
import type { TradesInboxRowContentProps } from "@/lib/interfaces/trade-offers";
import {
  formatCompactPriceInCurrency,
  formatPrice,
  guestCardReservationCounts,
  isTradeOfferCountered,
  PRICE_SOURCE_FIELDS,
  tradeOfferOfferedCardCount,
  type TradesInboxItem,
} from "@magic-vault/shared";
import type { TFunction } from "i18next";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

function rowText(
  item: TradesInboxItem,
  t: TFunction,
  tCards: TFunction,
): { title: string; details: string; value: ReactNode; badge: ReactNode } {
  if (item.kind === "received") {
    const { offer } = item;
    return {
      title: tradeOfferGuestLabel(offer, t),
      details: tradeOfferRowDetails(offer, t),
      value: (
        <>
          <span className="sr-only">{t("tradeOffers.youGetValue")} </span>
          <CompactValue
            exact={formatPrice(offer.offeredValue, offer.priceSource)}
            compact={formatCompactPriceInCurrency(offer.offeredValue, PRICE_SOURCE_FIELDS[offer.priceSource].currency)}
          />
        </>
      ),
      badge: <TradeOfferRowBadge offer={offer} hidesPending />,
    };
  }
  if (item.kind === "sent") {
    const { offer } = item;
    return {
      title: offer.sentToName ?? t("tradeOffers.sent.unknownRecipient"),
      details: t("tradeOffers.sent.rowDetails", {
        wanted: offer.wanted.length,
        offered: tradeOfferOfferedCardCount(offer),
      }),
      value: null,
      badge: isTradeOfferCountered(offer) ? (
        <Badge variant="info">{t("tradeOffers.sent.counter.status")}</Badge>
      ) : (
        <Badge variant={TRADE_OFFER_STATUS_BADGE_VARIANTS[offer.status]}>
          {t(`tradeOffers.sent.status.${offer.status}`)}
        </Badge>
      ),
    };
  }
  const counts = guestCardReservationCounts(item.reservations);
  return {
    title: item.reservations[0]?.catalogName ?? t("myReservations.unknownCatalog"),
    details: tCards("reservations.requestCardCount", { count: item.reservations.length }),
    value: null,
    badge:
      counts.readyForPickup > 0 ? (
        <Badge variant="success">{tCards("reservations.status.readyForPickup")}</Badge>
      ) : item.isOpen ? null : (
        <Badge variant="secondary">{t("tradeOffers.inbox.states.closed")}</Badge>
      ),
  };
}

export function TradesInboxRowContent({ item }: TradesInboxRowContentProps) {
  const { t } = useTranslation("common");
  const { t: tCards } = useTranslation("cards");
  const { title, details, value, badge } = rowText(item, t, tCards);
  const KindIcon = TRADES_INBOX_KIND_ICONS[item.kind];
  return (
    <span className="flex w-full min-w-0 items-start gap-2.5">
      <KindIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/70" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex w-full min-w-0 items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{title}</span>
          {value && <span className="shrink-0 text-sm font-medium tabular-nums">{value}</span>}
          {badge}
        </span>
        <span className="flex w-full min-w-0 items-center justify-between gap-2 text-xs text-foreground/70">
          <span className="min-w-0 truncate">
            {t(`tradeOffers.inbox.kinds.${item.kind}`)} · {details}
          </span>
          <span className="shrink-0 tabular-nums">{formatDay(item.date)}</span>
        </span>
      </span>
    </span>
  );
}
