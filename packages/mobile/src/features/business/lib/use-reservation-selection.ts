import type { CardReservationRequestGroup } from "@magic-vault/shared";
import { useCallback, useState } from "react";
import type { ReservationSelection } from "@/lib/interfaces/business";

export function useReservationSelection(): ReservationSelection {
  const [isSelecting, setIsSelecting] = useState(false);
  const [groups, setGroups] = useState<CardReservationRequestGroup[]>([]);

  const start = useCallback((group?: CardReservationRequestGroup) => {
    setIsSelecting(true);
    setGroups(group ? [group] : []);
  }, []);
  const stop = useCallback(() => {
    setIsSelecting(false);
    setGroups([]);
  }, []);
  const toggle = useCallback(
    (group: CardReservationRequestGroup) =>
      setGroups((current) =>
        current.some((candidate) => candidate.requestGuid === group.requestGuid)
          ? current.filter((candidate) => candidate.requestGuid !== group.requestGuid)
          : [...current, group],
      ),
    [],
  );

  return { isSelecting, groups, start, stop, toggle };
}
