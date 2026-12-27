import { Button } from "@/components/ui/button";
import { BusinessNextStep } from "@/features/business/components/business-next-step";
import { CardReservationReopenButton } from "@/features/card-reservations/components/card-reservation-reopen-button";
import { picksPath, salesPath } from "@/lib/constants/business";
import { CARD_RESERVATION_NEXT_STEP_ICONS } from "@/lib/constants/card-reservations";
import type { CardReservationNextStepProps } from "@/lib/interfaces/card-reservations";
import { cardReservationGroupStage, reopenableReservationsOf } from "@magic-vault/shared";
import { IconBan, IconCircleCheck, IconRotateClockwise, IconTruckDelivery } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function CardReservationNextStep({
  group,
  busyKey,
  onReopen,
}: CardReservationNextStepProps) {
  const { t } = useTranslation("business");
  const stage = cardReservationGroupStage(group);

  if (
    stage === "readyForPickup" ||
    stage === "beingPicked" ||
    stage === "toPull" ||
    stage === "waiting"
  ) {
    return (
      <BusinessNextStep
        icon={CARD_RESERVATION_NEXT_STEP_ICONS[stage]}
        title={t(`reservations.nextStep.${stage}.title`)}
        description={t(`reservations.nextStep.${stage}.description`)}
        actions={group.pickOrders.map((order) => (
          <Button
            key={order.guid}
            variant="outline"
            nativeButton={false}
            title={order.name}
            render={<Link to={picksPath(order.guid)} />}
          >
            <IconTruckDelivery />
            {group.pickOrders.length === 1
              ? t("reservations.nextStep.openPick")
              : t("reservations.openPick", { name: order.name })}
          </Button>
        ))}
      />
    );
  }

  const canReopen = !!onReopen && reopenableReservationsOf(group).length > 0;
  const reopenButton = canReopen && (
    <CardReservationReopenButton group={group} busyKey={busyKey} onReopen={onReopen} />
  );

  if (!group.reservations.some((reservation) => reservation.status === "collected")) {
    if (!canReopen) {
      if (!onReopen || group.reservations.some(({ canReopen }) => canReopen === undefined)) return null;
      return (
        <BusinessNextStep
          icon={IconBan}
          title={t("reservations.nextStep.closed.title")}
          description={t("reservations.reopen.notPossible")}
        />
      );
    }
    return (
      <BusinessNextStep
        icon={IconRotateClockwise}
        title={t("reservations.nextStep.closed.title")}
        description={t("reservations.nextStep.closed.description")}
        actions={reopenButton}
      />
    );
  }
  return (
    <BusinessNextStep
      icon={IconCircleCheck}
      title={t("reservations.nextStep.collected.title")}
      description={t("reservations.nextStep.collected.description")}
      to={salesPath()}
      actionLabel={t("orders.nextStep.seeSales")}
      actions={reopenButton}
    />
  );
}
