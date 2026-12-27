import { EmptyState } from "@/components/empty-state";
import { ListSearchInput } from "@/components/list-search-input";
import { LoadErrorCallout } from "@/components/load-error-callout";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ViewTabs } from "@/components/view-tabs";
import { useSellingToolsEnabled } from "@/features/business/api/use-selling-tools-enabled";
import { MyCardReservationRequest } from "@/features/card-reservations/components/my-card-reservation-request";
import { StatusMessagesSwitch } from "@/features/status-messages/components/status-messages-switch";
import { TradeOfferListSkeleton } from "@/features/trade-offers/components/trade-offer-list-skeleton";
import { UnavailableTradeOffersNotice } from "@/features/trade-offers/components/unavailable-trade-offers-notice";
import { TradesInboxRowContent } from "@/features/trade-offers/components/trades-inbox-row-content";
import {
  sentTradeOfferPath,
  tradeOfferPath,
  TRADE_OFFER_LIST_SEARCH_MAX_LENGTH,
  TRADES_INBOX_KIND_ALL,
  TRADES_INBOX_MOBILE_ROW_CLASS,
} from "@/lib/constants/trade-offers";
import type {
  TradesInboxMobileSectionProps,
  TradesInboxReservationDrawerProps,
  TradesInboxViewProps,
} from "@/lib/interfaces/trade-offers";
import {
  MY_CARD_RESERVATION_REQUEST_PARAM,
  TRADES_INBOX_KINDS,
  tradesInboxItemKey,
  type TradesInboxItem,
} from "@magic-vault/shared";
import { IconArrowsExchange } from "@tabler/icons-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";

function TradesInboxReservationDrawer({ item, newReservationGuids, onClose }: TradesInboxReservationDrawerProps) {
  const { t } = useTranslation("common");
  return (
    <Dialog open={!!item} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader className="sr-only">
          <DialogTitle>{item?.reservations[0]?.catalogName ?? t("myReservations.unknownCatalog")}</DialogTitle>
          <DialogDescription>{t("tradeOffers.inbox.kinds.reservations")}</DialogDescription>
        </DialogHeader>
        {item && (
          <MyCardReservationRequest
            requestGuid={item.requestGuid}
            reservations={item.reservations}
            newGuids={newReservationGuids}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TradesInboxMobileSection({
  title,
  items,
  onOpenReservation,
}: TradesInboxMobileSectionProps) {
  const headingId = useId();
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className="font-heading text-sm font-semibold">
        {title}
      </h2>
      <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-card border bg-card">
        {items.map((item) => (
          <li key={item.key}>
            {item.kind === "reservations" ? (
              <button type="button" className={TRADES_INBOX_MOBILE_ROW_CLASS} onClick={() => onOpenReservation(item.key)}>
                <TradesInboxRowContent item={item} />
              </button>
            ) : (
              <Link
                className={TRADES_INBOX_MOBILE_ROW_CLASS}
                to={item.kind === "received" ? tradeOfferPath(item.offer.guid) : sentTradeOfferPath(item.offer.guid)}
              >
                <TradesInboxRowContent item={item} />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TradesInboxMobileList({ inbox }: TradesInboxViewProps) {
  const { t } = useTranslation("common");
  const [searchParams] = useSearchParams();
  const linkedRequestGuid = searchParams.get(MY_CARD_RESERVATION_REQUEST_PARAM);
  const [openReservationKey, setOpenReservationKey] = useState<string | null>(
    linkedRequestGuid ? tradesInboxItemKey("reservations", linkedRequestGuid) : null,
  );
  const openReservation =
    inbox.items.find(
      (item): item is Extract<TradesInboxItem, { kind: "reservations" }> =>
        item.kind === "reservations" && item.key === openReservationKey,
    ) ?? null;
  const hasSellingTools = useSellingToolsEnabled();
  const { kind, search } = inbox.filters;
  const isNarrowed = !!kind || search.trim().length > 0;
  const showsSearch = hasSellingTools && !inbox.isLoading && (isNarrowed || inbox.items.length > 0);

  return (
    <>
      <ViewTabs
        items={[TRADES_INBOX_KIND_ALL, ...TRADES_INBOX_KINDS].map((key) => ({
          key,
          label: t(`tradeOffers.inbox.filters.${key}`),
        }))}
        value={kind ?? TRADES_INBOX_KIND_ALL}
        onChange={(next) => inbox.changeFilters({ kind: TRADES_INBOX_KINDS.find((candidate) => candidate === next) ?? null })}
        label={t("tradeOffers.inbox.kindLabel")}
        fill
      />
      {showsSearch && (
        <ListSearchInput
          value={search}
          onChange={(next) => inbox.changeFilters({ search: next })}
          placeholder={t("tradeOffers.inbox.searchPlaceholder")}
          maxLength={TRADE_OFFER_LIST_SEARCH_MAX_LENGTH}
        />
      )}
      {kind === "sent" && <StatusMessagesSwitch kind="tradeOffers" />}
      {kind === "reservations" && <StatusMessagesSwitch kind="cardReservations" />}
      {(kind === null || kind === "received") && (
        <UnavailableTradeOffersNotice offers={inbox.items.flatMap((item) => (item.kind === "received" ? [item.offer] : []))} />
      )}
      {inbox.failures.map((failure) => (
        <LoadErrorCallout
          key={failure.kind}
          message={t(`tradeOffers.inbox.loadFailed.${failure.kind}`)}
          onRetry={failure.retry}
        />
      ))}
      {inbox.isLoading ? (
        <TradeOfferListSkeleton hasHeading />
      ) : inbox.listedItems.length === 0 ? (
        <EmptyState
          icon={IconArrowsExchange}
          title={isNarrowed ? t("tradeOffers.library.noMatchesTitle") : t("tradeOffers.inbox.emptyTitle")}
          description={isNarrowed ? t("tradeOffers.library.noMatchesDescription") : t("tradeOffers.inbox.emptyDescription")}
        />
      ) : (
        <>
          <TradesInboxMobileSection
            title={t("tradeOffers.inbox.states.open")}
            items={inbox.listedItems.filter((item) => item.isOpen)}
            onOpenReservation={setOpenReservationKey}
          />
          <TradesInboxMobileSection
            title={t("tradeOffers.inbox.states.closed")}
            items={inbox.listedItems.filter((item) => !item.isOpen)}
            onOpenReservation={setOpenReservationKey}
          />
        </>
      )}
      <TradesInboxReservationDrawer
        item={openReservation}
        newReservationGuids={inbox.newReservationGuids}
        onClose={() => setOpenReservationKey(null)}
      />
    </>
  );
}
