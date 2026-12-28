import { groupCardReservationsByRequest, mergeCardReservationLists } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { cardReservationsQueryOptions } from "@/features/business/api/business";
import { useActiveOrgId } from "@/hooks/use-org";
import type { CardReservationGroups } from "@/lib/interfaces/business";

export function useCardReservationGroups(search: string): CardReservationGroups {
  const orgId = useActiveOrgId();
  const active = useQuery(cardReservationsQueryOptions(orgId, "active", true, search));
  const closed = useQuery(cardReservationsQueryOptions(orgId, "closed", true, search));
  const groups = useMemo(
    () => groupCardReservationsByRequest(mergeCardReservationLists(active.data ?? [], closed.data ?? [])),
    [active.data, closed.data],
  );
  return {
    groups,
    isPending: active.isPending || closed.isPending,
    isError: active.isError || closed.isError,
    isRefetching: active.isRefetching || closed.isRefetching,
    refetch: () => {
      void active.refetch();
      void closed.refetch();
    },
  };
}
