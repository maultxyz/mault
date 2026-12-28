import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SidebarListSkeleton } from "@/components/sidebar-list-skeleton";
import { Button } from "@/components/ui/button";
import { TradeOfferDetailSkeleton } from "@/features/trade-offers/components/trade-offer-detail-skeleton";
import { TradesInboxDetail } from "@/features/trade-offers/components/trades-inbox-detail";
import { TradesInboxFilters } from "@/features/trade-offers/components/trades-inbox-filters";
import { UnavailableTradeOffersNotice } from "@/features/trade-offers/components/unavailable-trade-offers-notice";
import { TradesInboxRowContent } from "@/features/trade-offers/components/trades-inbox-row-content";
import {
  TRADE_OFFER_PARAM,
  TRADES_ITEM_PARAM,
  TRADE_OFFERS_SKELETON_ROWS,
} from "@/lib/constants/trade-offers";
import type { TradesInboxViewProps } from "@/lib/interfaces/trade-offers";
import { MY_CARD_RESERVATION_REQUEST_PARAM, tradesInboxItemKey } from "@magic-vault/shared";
import { IconArrowsExchange } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

export function TradesInboxWorkspace({ inbox }: TradesInboxViewProps) {
  const { t } = useTranslation("common");
  const [searchParams, setSearchParams] = useSearchParams();
  const receivedParam = searchParams.get(TRADE_OFFER_PARAM);
  const requestParam = searchParams.get(MY_CARD_RESERVATION_REQUEST_PARAM);
  const requestedKey =
    searchParams.get(TRADES_ITEM_PARAM) ??
    (receivedParam ? tradesInboxItemKey("received", receivedParam) : null) ??
    (requestParam ? tradesInboxItemKey("reservations", requestParam) : null);
  const selectedKey = requestedKey ?? inbox.listedItems[0]?.key;
  const selectedItem = inbox.items.find((item) => item.key === selectedKey) ?? null;
  const hasFilters = inbox.filters.kind !== null || inbox.filters.state !== null;
  const trimmedSearch = inbox.filters.search.trim();

  const select = (key: string) =>
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete(TRADE_OFFER_PARAM);
        next.delete(MY_CARD_RESERVATION_REQUEST_PARAM);
        next.set(TRADES_ITEM_PARAM, key);
        return next;
      },
      { replace: true },
    );

  return (
    <div className="grid min-h-0 flex-1 grid-cols-12 overflow-hidden">
      <section
        aria-label={t("tradeOffers.inbox.listLabel")}
        className="col-span-4 flex h-full flex-col gap-2 overflow-hidden border-r bg-muted/50 p-2 lg:col-span-3"
      >
        <TradesInboxFilters inbox={inbox} />
        <UnavailableTradeOffersNotice offers={inbox.items.flatMap((item) => (item.kind === "received" ? [item.offer] : []))} />
        {inbox.failures.map((failure) => (
          <LoadErrorCallout
            key={failure.kind}
            message={t(`tradeOffers.inbox.loadFailed.${failure.kind}`)}
            onRetry={failure.retry}
          />
        ))}
        {inbox.isLoading ? (
          <SidebarListSkeleton rows={TRADE_OFFERS_SKELETON_ROWS} />
        ) : inbox.listedItems.length === 0 ? (
          hasFilters || trimmedSearch ? (
            <EmptyState
              size="compact"
              icon={IconArrowsExchange}
              title={t("tradeOffers.library.noMatchesTitle")}
              description={
                trimmedSearch
                  ? t("tradeOffers.library.noMatchesSearch", { query: trimmedSearch })
                  : t("tradeOffers.library.noMatchesDescription")
              }
            />
          ) : null
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
            {inbox.listedItems.map((item) => (
              <Button
                key={item.key}
                variant={item.key === selectedKey ? "selected" : "ghost"}
                aria-current={item.key === selectedKey || undefined}
                className="h-auto w-full justify-start p-2 text-start"
                onClick={() => select(item.key)}
              >
                <TradesInboxRowContent item={item} />
              </Button>
            ))}
          </div>
        )}
      </section>
      <section className="col-span-8 flex max-h-full flex-col gap-4 overflow-y-auto p-4 md:gap-2 md:px-3 md:py-2 lg:col-span-9">
        {inbox.isLoading ? (
          <TradeOfferDetailSkeleton />
        ) : selectedItem ? (
          <TradesInboxDetail item={selectedItem} newReservationGuids={inbox.newReservationGuids} />
        ) : requestedKey ? (
          <EmptyState icon={IconArrowsExchange} title={t("tradeOffers.notFound")} />
        ) : inbox.items.length > 0 ? (
          <EmptyState
            icon={IconArrowsExchange}
            title={t("tradeOffers.library.selectTitle")}
            description={t("tradeOffers.library.selectDescription")}
          />
        ) : (
          <EmptyState
            icon={IconArrowsExchange}
            title={t("tradeOffers.inbox.emptyTitle")}
            description={t("tradeOffers.inbox.emptyDescription")}
          />
        )}
      </section>
    </div>
  );
}
