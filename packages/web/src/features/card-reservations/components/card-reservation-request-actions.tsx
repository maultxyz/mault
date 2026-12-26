import { Button } from "@/components/ui/button";
import { cardReservationBusyKey } from "@/features/card-reservations/lib/card-reservation-busy-key";
import type { CardReservationRequestActionsProps } from "@/lib/interfaces/card-reservations";
import { IconCheck, IconLoader2, IconTruckDelivery } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function CardReservationRequestActions({
  group,
  busyKey,
  onCollect,
  onRelease,
  onCreatePick,
}: CardReservationRequestActionsProps) {
  const { t } = useTranslation("business");
  const target = { kind: "request" as const, group };
  const isBusy = busyKey === cardReservationBusyKey(target);
  const isCreatingPick = busyKey === cardReservationBusyKey(target, "pick");
  const isReadyForPickup = group.readyForPickupCount > 0;
  const activeCount = group.heldCount + group.waitingCount;

  const createPickButton = group.toPullCount > 0 && (
    <Button
      key="createPick"
      data-tour="reservations-create-pick"
      variant={isReadyForPickup ? "outline" : "default"}
      disabled={busyKey !== null}
      aria-label={t("reservations.createPickFor", {
        count: group.toPullCount,
        name: group.guestName,
      })}
      onClick={() => onCreatePick(group)}
    >
      {isCreatingPick ? (
        <IconLoader2 className="animate-spin motion-reduce:animate-none" />
      ) : (
        <IconTruckDelivery />
      )}
      {t("reservations.createPick", { count: group.toPullCount })}
    </Button>
  );
  const pickedUpButton = group.heldCount > 0 && (
    <Button
      key="pickedUp"
      variant={isReadyForPickup ? "default" : "outline"}
      disabled={busyKey !== null}
      aria-label={t("reservations.pickedUpGroupFor", {
        count: group.heldCount,
        name: group.guestName,
      })}
      onClick={() => onCollect(target)}
    >
      {isBusy ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconCheck />}
      {t("reservations.pickedUpGroup", { count: group.heldCount })}
    </Button>
  );

  return (
    <div data-tour="reservations-actions" className="flex flex-wrap gap-1.5">
      <Button
        variant="outline"
        disabled={busyKey !== null}
        aria-label={t("reservations.releaseGroupFor", {
          count: activeCount,
          name: group.guestName,
        })}
        onClick={() => onRelease(target)}
      >
        {t("reservations.releaseGroup", { count: activeCount })}
      </Button>
      {isReadyForPickup ? [createPickButton, pickedUpButton] : [pickedUpButton, createPickButton]}
    </div>
  );
}
