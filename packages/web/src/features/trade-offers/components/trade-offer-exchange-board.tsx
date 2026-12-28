import { MissingPrice } from "@/components/missing-price";
import { Button } from "@/components/ui/button";
import { TradeOfferCardTile } from "@/features/trade-offers/components/trade-offer-card-tile";
import { TRADE_OFFER_TILE_COLLAPSED_COUNT } from "@/lib/constants/trade-offers";
import type {
  OutgoingTradeOfferExchangeBoardProps,
  TradeOfferExchangeBoardProps,
  TradeOfferExchangeColumnProps,
} from "@/lib/interfaces/trade-offers";
import {
  DEFAULT_PRICE_SOURCE,
  PRICE_TRADE_OFFER_CARD_SORT,
  formatPrice,
  formatTradeOfferCash,
  groupTradeOfferCards,
  sortTradeOfferCardGroups,
  tradeOfferOfferedCardCount,
  tradeOfferOfferedCash,
} from "@magic-vault/shared";
import { IconArrowsExchange, IconCash, IconChevronDown, IconChevronUp } from "@tabler/icons-react";
import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

function TradeOfferExchangeColumn({
  label,
  value,
  cardCount,
  cash,
  rows,
  priceSource,
  isUnpriced,
  showsPlacement,
  children,
}: TradeOfferExchangeColumnProps) {
  const { t } = useTranslation("common");
  const headingId = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  const isCollapsible = rows.length > TRADE_OFFER_TILE_COLLAPSED_COUNT;
  const visibleRows = isCollapsible && !isExpanded ? rows.slice(0, TRADE_OFFER_TILE_COLLAPSED_COUNT) : rows;

  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-3 p-3">
      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-col">
          <h2 id={headingId} className="text-xs font-medium text-foreground/70">
            {label}
          </h2>
          {value === null ? (
            <span className="font-heading text-2xl font-semibold tabular-nums">
              {cardCount > 0 || !cash
                ? t("tradeOffers.cardList.cardCount", { count: cardCount })
                : formatTradeOfferCash(cash)}
            </span>
          ) : (
            <span className="font-heading text-2xl font-semibold tabular-nums">
              {isUnpriced ? <MissingPrice /> : formatPrice(value, priceSource)}
            </span>
          )}
        </div>
        {value !== null && cardCount > 0 && (
          <span className="text-xs text-foreground/70 tabular-nums">
            {t("tradeOffers.cardList.cardCount", { count: cardCount })}
          </span>
        )}
      </div>
      {cash && (
        <p className="flex items-center gap-2 rounded-lg bg-foreground/6 p-2 text-control font-medium">
          <IconCash aria-hidden className="size-4 shrink-0 text-foreground/70" />
          {t("tradeOffers.cashAmount", { amount: formatTradeOfferCash(cash) })}
        </p>
      )}
      {children ??
        (rows.length > 0 ? (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
            {visibleRows.map((row) => (
              <TradeOfferCardTile
                key={row.key}
                row={row}
                priceSource={priceSource}
                showsPlacement={showsPlacement}
                showsPrice={value !== null}
              />
            ))}
          </ul>
        ) : (
          !cash && (
            <p className="rounded-lg bg-foreground/6 p-2 text-control text-foreground/70">
              {t("tradeOffers.library.nothing")}
            </p>
          )
        ))}
      {!children && isCollapsible && (
        <Button
          variant="ghost"
          className="self-start"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((expanded) => !expanded)}
        >
          {isExpanded ? <IconChevronUp /> : <IconChevronDown />}
          {isExpanded ? t("tradeOffers.cardList.showLess") : t("tradeOffers.cardList.showAll", { count: rows.length })}
        </Button>
      )}
    </section>
  );
}

function TradeOfferExchangeDivider() {
  return (
    <div aria-hidden className="flex flex-col items-center py-3">
      <span className="w-px flex-1 bg-border" />
      <span className="my-2 flex size-8 items-center justify-center rounded-full bg-foreground/6">
        <IconArrowsExchange className="size-4 text-foreground/70" />
      </span>
      <span className="w-px flex-1 bg-border" />
    </div>
  );
}

export function OutgoingTradeOfferExchangeBoard({ offer }: OutgoingTradeOfferExchangeBoardProps) {
  const { t } = useTranslation("common");
  const offeredRows = useMemo(() => groupTradeOfferCards(offer.offered), [offer.offered]);
  const wantedRows = useMemo(() => groupTradeOfferCards(offer.wanted), [offer.wanted]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] rounded-card border bg-card">
      <TradeOfferExchangeColumn
        label={t("tradeOffers.exchange.youGive")}
        value={null}
        cardCount={tradeOfferOfferedCardCount(offer)}
        cash={tradeOfferOfferedCash(offer)}
        rows={offeredRows}
        priceSource={DEFAULT_PRICE_SOURCE}
        isUnpriced={false}
        showsPlacement={false}
      />
      <TradeOfferExchangeDivider />
      <TradeOfferExchangeColumn
        label={t("tradeOffers.exchange.youGet")}
        value={null}
        cardCount={offer.wanted.length}
        cash={null}
        rows={wantedRows}
        priceSource={DEFAULT_PRICE_SOURCE}
        isUnpriced={false}
        showsPlacement={false}
      />
    </div>
  );
}

export function TradeOfferExchangeBoard({ offer, pickList }: TradeOfferExchangeBoardProps) {
  const { t } = useTranslation("common");
  const wantedRows = useMemo(
    () =>
      sortTradeOfferCardGroups(
        groupTradeOfferCards(offer.wanted, offer.wantedPrices, offer.wantedPlacements),
        PRICE_TRADE_OFFER_CARD_SORT,
      ),
    [offer.wanted, offer.wantedPrices, offer.wantedPlacements],
  );
  const offeredRows = useMemo(
    () => sortTradeOfferCardGroups(groupTradeOfferCards(offer.offered, offer.offeredPrices), PRICE_TRADE_OFFER_CARD_SORT),
    [offer.offered, offer.offeredPrices],
  );
  const hasMissingPrices =
    offer.wantedPrices.some((price) => price == null) || offer.offeredPrices.some((price) => price == null);

  return (
    <div className="flex flex-col rounded-card border bg-card">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <TradeOfferExchangeColumn
          label={t("tradeOffers.exchange.youGive")}
          value={offer.wantedValue}
          cardCount={offer.wanted.length}
          cash={offer.givenCash ?? null}
          rows={wantedRows}
          priceSource={offer.priceSource}
          isUnpriced={offer.wanted.length > 0 && offer.wantedValue === 0 && hasMissingPrices}
          showsPlacement={!!offer.wantedPlacements}
        >
          {pickList}
        </TradeOfferExchangeColumn>
        <TradeOfferExchangeDivider />
        <TradeOfferExchangeColumn
          label={t("tradeOffers.exchange.youGet")}
          value={offer.offeredValue}
          cardCount={tradeOfferOfferedCardCount(offer)}
          cash={tradeOfferOfferedCash(offer)}
          rows={offeredRows}
          priceSource={offer.priceSource}
          isUnpriced={offer.offered.length > 0 && offer.offeredValue === 0 && hasMissingPrices}
          showsPlacement={false}
        />
      </div>
    </div>
  );
}
