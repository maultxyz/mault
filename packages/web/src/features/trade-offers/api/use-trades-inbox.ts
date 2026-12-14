import {
  useMyCardReservationActions,
  useMyCardReservations,
} from "@/features/card-reservations/api/use-my-card-reservations";
import { useTradeOffers } from "@/features/trade-offers/api/trade-offers";
import { useOutgoingTradeOffers } from "@/features/trade-offers/api/use-outgoing-trade-offers";
import { TRADES_BOX_PARAM } from "@/lib/constants/trade-offers";
import type { TradesInbox, TradesInboxFailure } from "@/lib/interfaces/trade-offers";
import {
  TRADES_INBOX_KINDS,
  buildTradesInboxItems,
  filterTradesInboxItems,
  type TradesInboxFilters,
} from "@magic-vault/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

export function useTradesInbox(): TradesInbox {
  const received = useTradeOffers();
  const sent = useOutgoingTradeOffers();
  const reservations = useMyCardReservations();
  const { markSeen } = useMyCardReservationActions();
  const [searchParams, setSearchParams] = useSearchParams();
  const kind = TRADES_INBOX_KINDS.find((candidate) => candidate === searchParams.get(TRADES_BOX_PARAM)) ?? null;
  const [state, setState] = useState<TradesInboxFilters["state"]>(null);
  const [search, setSearch] = useState("");

  const items = useMemo(
    () => buildTradesInboxItems(received.data ?? [], sent.data ?? [], reservations.data ?? []),
    [received.data, sent.data, reservations.data],
  );
  const listedItems = useMemo(
    () => filterTradesInboxItems(items, { kind, state, search }),
    [items, kind, state, search],
  );

  const newReservationGuidsRef = useRef(new Set<string>());
  const alertedGuids = (reservations.data ?? [])
    .filter((reservation) => reservation.guestAlert !== null)
    .map((reservation) => reservation.guid);
  for (const guid of alertedGuids) newReservationGuidsRef.current.add(guid);
  const alertedKey = alertedGuids.join(",");
  const markAlertsSeen = markSeen.mutate;
  useEffect(() => {
    if (alertedKey) markAlertsSeen(alertedKey.split(","));
  }, [alertedKey, markAlertsSeen]);

  const changeFilters = (changes: Partial<TradesInboxFilters>) => {
    if (changes.state !== undefined) setState(changes.state);
    if (changes.search !== undefined) setSearch(changes.search);
    if (changes.kind !== undefined) {
      const nextKind = changes.kind;
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (nextKind) next.set(TRADES_BOX_PARAM, nextKind);
          else next.delete(TRADES_BOX_PARAM);
          return next;
        },
        { replace: true },
      );
    }
  };

  const failures: TradesInboxFailure[] = [
    ...(received.isError ? [{ kind: "received" as const, retry: () => void received.refetch() }] : []),
    ...(sent.isError ? [{ kind: "sent" as const, retry: () => void sent.refetch() }] : []),
    ...(reservations.isError
      ? [{ kind: "reservations" as const, retry: () => void reservations.refetch() }]
      : []),
  ];

  return {
    items,
    listedItems,
    filters: { kind, state, search },
    changeFilters,
    isLoading: received.isLoading || sent.isLoading || reservations.isLoading,
    failures,
    newReservationGuids: newReservationGuidsRef.current,
  };
}
