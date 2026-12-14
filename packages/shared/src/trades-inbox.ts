import { groupReservationsByRequestGuid, isActiveCardReservationStatus } from "./card-reservations";
import type { MyCardReservation } from "./interfaces/card-reservations.interface";
import type {
  OutgoingTradeOffer,
  TradeOffer,
  TradesInboxFilters,
  TradesInboxItem,
  TradesInboxKind,
} from "./interfaces/trade-offers.interface";
import { isTradeOfferAwaitingPick } from "./trade-offer-pick-list";

export function tradesInboxItemKey(kind: TradesInboxKind, guid: string): string {
  return `${kind}:${guid}`;
}

function newestDate(dates: string[]): string {
  return dates.reduce((latest, date) => (date > latest ? date : latest), "");
}

export function buildTradesInboxItems(
  received: TradeOffer[],
  sent: OutgoingTradeOffer[],
  reservations: MyCardReservation[],
): TradesInboxItem[] {
  const items: TradesInboxItem[] = [
    ...received.map((offer) => ({
      kind: "received" as const,
      key: tradesInboxItemKey("received", offer.guid),
      date: offer.createdAt,
      isOpen: offer.status === "pending" || isTradeOfferAwaitingPick(offer),
      searchText: [
        offer.guestName,
        offer.sourceName,
        ...offer.wanted.map((card) => card.name),
        ...offer.offered.map((card) => card.name),
      ],
      offer,
    })),
    ...sent.map((offer) => ({
      kind: "sent" as const,
      key: tradesInboxItemKey("sent", offer.guid),
      date: offer.createdAt,
      isOpen: offer.status === "pending",
      searchText: [
        offer.sentToName,
        ...offer.wanted.map((card) => card.name),
        ...offer.offered.map((card) => card.name),
      ],
      offer,
    })),
    ...groupReservationsByRequestGuid(reservations).map((group) => ({
      kind: "reservations" as const,
      key: tradesInboxItemKey("reservations", group.requestGuid),
      date: newestDate(group.reservations.map((reservation) => reservation.createdAt)),
      isOpen: group.reservations.some((reservation) => isActiveCardReservationStatus(reservation.status)),
      searchText: [
        group.reservations[0]?.catalogName,
        ...group.reservations.map((reservation) => reservation.card.name),
      ],
      requestGuid: group.requestGuid,
      reservations: group.reservations,
    })),
  ];
  return items.sort((a, b) => Number(b.isOpen) - Number(a.isOpen) || b.date.localeCompare(a.date));
}

export function filterTradesInboxItems(items: TradesInboxItem[], filters: TradesInboxFilters): TradesInboxItem[] {
  const query = filters.search.trim().toLowerCase();
  return items.filter(
    (item) =>
      (filters.kind === null || item.kind === filters.kind) &&
      (filters.state === null || item.isOpen === (filters.state === "open")) &&
      (!query || item.searchText.some((text) => text?.toLowerCase().includes(query))),
  );
}
