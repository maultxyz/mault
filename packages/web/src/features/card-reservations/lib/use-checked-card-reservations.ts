import type { CheckedCardReservations } from "@/lib/interfaces/card-reservations";
import type { SelectToggleOptions } from "@/lib/interfaces/cards";
import { useHotkeys } from "@/hooks/use-hotkeys";
import type { CardReservationRequestGroup } from "@magic-vault/shared";
import { useRef, useState } from "react";

export function useCheckedCardReservations(
  groups: CardReservationRequestGroup[],
  listedGroups: CardReservationRequestGroup[],
): CheckedCardReservations {
  const [checkedGuids, setCheckedGuids] = useState<ReadonlySet<string>>(new Set());
  const anchorGuidRef = useRef<string | null>(null);
  const checkedGroups = groups.filter((group) => checkedGuids.has(group.requestGuid));
  const clear = () => setCheckedGuids(new Set());
  useHotkeys({ clearSelection: checkedGroups.length > 0 ? clear : undefined });

  const toggle = (requestGuid: string, { shiftKey }: SelectToggleOptions) => {
    const indexOf = (guid: string | null) =>
      listedGroups.findIndex((group) => group.requestGuid === guid);
    const index = indexOf(requestGuid);
    if (index === -1) return;
    const anchorIndex = indexOf(anchorGuidRef.current);
    anchorGuidRef.current = requestGuid;
    const rangeGroups =
      shiftKey && anchorIndex !== -1 && anchorIndex !== index
        ? listedGroups.slice(Math.min(anchorIndex, index), Math.max(anchorIndex, index) + 1)
        : [listedGroups[index]];
    setCheckedGuids((previous) => {
      const shouldCheck = !previous.has(requestGuid);
      const next = new Set(previous);
      for (const group of rangeGroups) {
        if (shouldCheck) next.add(group.requestGuid);
        else next.delete(group.requestGuid);
      }
      return next;
    });
  };

  return { checkedGroups, checkedGuids, toggle, clear };
}
