import { Checkbox } from "@/components/ui/checkbox";
import { useShiftClick } from "@/hooks/use-shift-click";
import type { CardReservationCheckboxProps } from "@/lib/interfaces/card-reservations";
import { useTranslation } from "react-i18next";

export function CardReservationCheckbox({ group, checkedGuids, onToggle }: CardReservationCheckboxProps) {
  const { t } = useTranslation("business");
  const { onMouseDown, consumeShift } = useShiftClick();
  return (
    <span className="flex shrink-0" role="presentation" onMouseDown={onMouseDown}>
      <Checkbox
        checked={checkedGuids.has(group.requestGuid)}
        onCheckedChange={() => onToggle(group.requestGuid, { shiftKey: consumeShift() })}
        aria-label={t("reservations.bulk.selectRequest", { name: group.guestName })}
      />
    </span>
  );
}
