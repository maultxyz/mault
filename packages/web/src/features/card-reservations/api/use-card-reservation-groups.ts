import { cardReservationsQueryOptions } from "@/features/card-reservations/api/card-reservations";
import type { CardReservationGroups } from "@/lib/interfaces/card-reservations";
import { groupCardReservationsByRequest, mergeCardReservationLists } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

export function useCardReservationGroups(orgId: string | undefined, search: string): CardReservationGroups {
  const active = useQuery(cardReservationsQueryOptions(orgId, "active", search));
  const closed = useQuery(cardReservationsQueryOptions(orgId, "closed", search));
  const groups = useMemo(
    () => groupCardReservationsByRequest(mergeCardReservationLists(active.data ?? [], closed.data ?? [])),
    [active.data, closed.data],
  );
  return {
    groups,
    isPending: active.isPending || closed.isPending,
    isError: active.isError || closed.isError,
    refetch: () => {
      void active.refetch();
      void closed.refetch();
    },
  };
}
