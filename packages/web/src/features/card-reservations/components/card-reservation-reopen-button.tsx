import { Button } from "@/components/ui/button";
import type { CardReservationReopenButtonProps } from "@/lib/interfaces/card-reservations";
import { reopenableReservationsOf } from "@magic-vault/shared";
import { IconRotateClockwise } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function CardReservationReopenButton({
  group,
  busyKey,
  onReopen,
}: CardReservationReopenButtonProps) {
  const { t } = useTranslation("business");
  const count = reopenableReservationsOf(group).length;
  if (!onReopen || count === 0) return null;
  return (
    <Button
      variant="outline"
      disabled={busyKey !== null}
      aria-label={t("reservations.reopen.groupFor", { count, name: group.guestName })}
      onClick={() => onReopen({ kind: "request", group })}
    >
      <IconRotateClockwise />
      {t("reservations.reopen.group", { count })}
    </Button>
  );
}
