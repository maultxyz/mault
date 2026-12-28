import { ORDER_PICK_LINK_MAX_ORDERS, type CardReservationRequestGroup } from "@magic-vault/shared";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { createCardReservationPick } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { PICK_WALK_ORDERS_SEPARATOR } from "@/lib/constants/business";

export function usePickReservationsTogether() {
  const { t } = useTranslation();
  const { refresh, announce } = useBusinessAction();
  const [isPicking, setIsPicking] = useState(false);

  const pickTogether = async (groups: CardReservationRequestGroup[]): Promise<boolean> => {
    setIsPicking(true);
    const orderGuids: string[] = [];
    let failure: string | null = null;
    for (const group of groups) {
      orderGuids.push(...group.pickOrders.map((order) => order.guid));
      if (group.toPullCount === 0) continue;
      try {
        const created = await createCardReservationPick(group.requestGuid, {
          name: t("business.reservations.pickName", { name: group.guestName }),
        });
        orderGuids.push(created.orderGuid);
      } catch (error) {
        failure = error instanceof Error ? error.message : t("business.actionFailed");
      }
    }
    await refresh();
    setIsPicking(false);
    if (failure) announce(failure, "destructive");
    if (orderGuids.length === 0) return false;
    router.push({
      pathname: "/business/pick",
      params: { orders: orderGuids.slice(0, ORDER_PICK_LINK_MAX_ORDERS).join(PICK_WALK_ORDERS_SEPARATOR) },
    });
    return true;
  };

  return { isPicking, pickTogether };
}
