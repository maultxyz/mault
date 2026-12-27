import { MobilePageHeader } from "@/components/mobile-page-header";
import { Callout } from "@/components/callout";
import { Badge } from "@/components/ui/badge";
import { OutgoingTradeOfferExchangeBoard } from "@/features/trade-offers/components/trade-offer-exchange-board";
import { ViewTabs } from "@/components/view-tabs";
import { StatusMessagesSwitch } from "@/features/status-messages/components/status-messages-switch";
import { TradeOfferOfferedCash } from "@/features/trade-offers/components/trade-offer-offered-cash";
import { OutgoingTradeOfferCounter } from "@/features/trade-offers/components/outgoing-trade-offer-counter";
import { useMarkTradeOfferDeclinesSeen } from "@/features/trade-offers/api/use-outgoing-trade-offers";
import { TradeOfferReviewSide } from "@/features/trade-offers/components/trade-offer-review-side";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_PAGE_BODY_CLASS } from "@/lib/constants/nav";
import {
  SENT_TRADES_PATH,
  TRADE_OFFER_STATUS_BADGE_VARIANTS,
} from "@/lib/constants/trade-offers";
import type {
  OutgoingTradeOfferDetailProps,
  TradeOfferSide,
} from "@/lib/interfaces/trade-offers";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PRICE_SOURCE,
  TRADE_OFFER_YOU_OFFERED_TITLE_KEYS,
  isTradeOfferCountered,
  tradeOfferOfferKind,
  tradeOfferOfferedCardCount,
} from "@magic-vault/shared";
import { IconAddressBook, IconInfoCircle, IconMessage } from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function OutgoingTradeOfferDetail({ offer }: OutgoingTradeOfferDetailProps) {
  const { t, i18n } = useTranslation("common");
  const { mutate: markDeclinesSeen } = useMarkTradeOfferDeclinesSeen();
  useEffect(() => {
    if (offer.hasUnseenDecline) markDeclinesSeen([offer.guid]);
  }, [offer.guid, offer.hasUnseenDecline, markDeclinesSeen]);
  const isMobile = useIsMobile();
  const [visibleSide, setVisibleSide] = useState<TradeOfferSide>("wanted");
  const offeredCount = tradeOfferOfferedCardCount(offer);
  const wantedPrices = useMemo(() => offer.wanted.map(() => null), [offer.wanted]);
  const offeredPrices = useMemo(() => offer.offered.map(() => null), [offer.offered]);
  const formatDate = (value: string) =>
    new Date(value).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" });
  const title = t("tradeOffers.sent.detailTitle", {
    name: offer.sentToName ?? t("tradeOffers.sent.unknownRecipient"),
  });
  const description = t("tradeOffers.sent.detailDescription", { date: formatDate(offer.createdAt) });

  const sideClassName = (side: TradeOfferSide) =>
    cn("rounded-card border bg-card p-3 md:p-2.5", visibleSide !== side && "max-md:hidden");

  const counter = isTradeOfferCountered(offer) ? (offer.counter ?? null) : null;

  const body = (
    <>
      {counter && <OutgoingTradeOfferCounter offer={offer} counter={counter} />}
      {counter && <h2 className="font-heading text-sm font-semibold">{t("tradeOffers.sent.counter.originalTitle")}</h2>}
      <div className="flex flex-col gap-2 rounded-card border bg-card p-3 md:p-2.5">
        <p className="flex flex-wrap items-center gap-1.5 text-control">
          {counter ? (
            <Badge variant="info">{t("tradeOffers.sent.counter.status")}</Badge>
          ) : (
            <Badge variant={TRADE_OFFER_STATUS_BADGE_VARIANTS[offer.status]}>
              {t(`tradeOffers.sent.status.${offer.status}`)}
            </Badge>
          )}
          {offer.respondedAt
            ? t("tradeOffers.sent.answeredOn", { date: formatDate(offer.respondedAt) })
            : counter
              ? t("tradeOffers.sent.counter.waitingOnYou")
              : t("tradeOffers.sent.waitingHint")}
        </p>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-control">
          <dt className="text-foreground/70">{t("tradeOffers.sent.yourName")}</dt>
          <dd className="break-words">{offer.guestName}</dd>
          {offer.guestContact && (
            <>
              <dt className="text-foreground/70">{t("tradeOffers.contact")}</dt>
              <dd className="break-words">{offer.guestContact}</dd>
            </>
          )}
          {offer.guestNote && (
            <>
              <dt className="text-foreground/70">{t("tradeOffers.note")}</dt>
              <dd className="break-words whitespace-pre-line">{offer.guestNote}</dd>
            </>
          )}
        </dl>
      </div>
      <ViewTabs
        items={[
          { key: "wanted", label: t("tradeOffers.sent.sideTabs.wanted", { count: offer.wanted.length }) },
          { key: "offered", label: t("tradeOffers.sent.sideTabs.offered", { count: offeredCount }) },
        ]}
        value={visibleSide}
        onChange={setVisibleSide}
        label={t("tradeOffers.sideTabs.label")}
        fill={isMobile}
        className="md:hidden"
      />
      <div className="grid items-start gap-3 md:grid-cols-2 md:gap-2">
        <TradeOfferReviewSide
          title={t("tradeOffers.sent.youWant", { count: offer.wanted.length })}
          cards={offer.wanted}
          prices={wantedPrices}
          priceSource={DEFAULT_PRICE_SOURCE}
          showsPrices={false}
          className={sideClassName("wanted")}
        />
        <TradeOfferReviewSide
          title={t(TRADE_OFFER_YOU_OFFERED_TITLE_KEYS[tradeOfferOfferKind(offer)], { count: offeredCount })}
          cards={offer.offered}
          prices={offeredPrices}
          priceSource={DEFAULT_PRICE_SOURCE}
          showsPrices={false}
          className={sideClassName("offered")}
        >
          <TradeOfferOfferedCash offer={offer} />
        </TradeOfferReviewSide>
      </div>
    </>
  );

  const statusBadge = counter ? (
    <Badge variant="info">{t("tradeOffers.sent.counter.status")}</Badge>
  ) : (
    <Badge variant={TRADE_OFFER_STATUS_BADGE_VARIANTS[offer.status]}>
      {t(`tradeOffers.sent.status.${offer.status}`)}
    </Badge>
  );

  const desktopBody = (
    <>
      <section aria-label={t("tradeOffers.sent.yourDetails")} className="flex min-w-0 flex-col gap-1">
        <span className="text-sm font-semibold">{offer.guestName}</span>
        <p className="flex items-center gap-1.5 text-control">
          <IconAddressBook aria-hidden className="size-4 shrink-0 text-foreground/70" />
          <span className="sr-only">{t("tradeOffers.contact")}: </span>
          {offer.guestContact ? (
            <span className="min-w-0 break-words">{offer.guestContact}</span>
          ) : (
            <span className="text-foreground/70">{t("tradeOffers.noContact")}</span>
          )}
        </p>
        {offer.guestNote && (
          <p className="flex items-start gap-1.5 text-control">
            <IconMessage aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/70" />
            <span className="sr-only">{t("tradeOffers.note")}: </span>
            <span className="min-w-0 break-words whitespace-pre-line">{offer.guestNote}</span>
          </p>
        )}
      </section>
      {counter ? (
        <OutgoingTradeOfferCounter offer={offer} counter={counter} />
      ) : offer.status === "pending" ? (
        <Callout variant="info" icon={IconInfoCircle}>
          {t("tradeOffers.sent.waitingHint")}
        </Callout>
      ) : (
        offer.respondedAt && (
          <p className="text-control">{t("tradeOffers.sent.answeredOn", { date: formatDate(offer.respondedAt) })}</p>
        )
      )}
      {counter && <h3 className="font-heading text-sm font-semibold">{t("tradeOffers.sent.counter.originalTitle")}</h3>}
      <OutgoingTradeOfferExchangeBoard offer={offer} />
    </>
  );

  if (isMobile) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <MobilePageHeader title={title} subtitle={description} backTo={SENT_TRADES_PATH} />
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className={MOBILE_PAGE_BODY_CLASS}>{body}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 md:gap-2">
      <div className="sticky -top-2 z-10 -mx-3 -mt-2 flex flex-wrap items-center gap-1.5 border-b bg-background/80 p-2 pl-3 backdrop-blur-2xl">
        <div className="mr-auto min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate font-heading text-lg font-semibold">{title}</h2>
            {statusBadge}
          </div>
          <p className="text-xs text-foreground/70">{description}</p>
        </div>
      </div>
      {desktopBody}
      <StatusMessagesSwitch kind="tradeOffers" />
    </div>
  );
}
