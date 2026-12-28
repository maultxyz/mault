import type { FulfilmentOrder } from "@magic-vault/shared";
import { useCallback, useState } from "react";
import type { PickSelection } from "@/lib/interfaces/business";

export function usePickSelection(): PickSelection {
  const [isSelecting, setIsSelecting] = useState(false);
  const [orders, setOrders] = useState<FulfilmentOrder[]>([]);

  const start = useCallback((order?: FulfilmentOrder) => {
    setIsSelecting(true);
    setOrders(order ? [order] : []);
  }, []);
  const stop = useCallback(() => {
    setIsSelecting(false);
    setOrders([]);
  }, []);
  const toggle = useCallback(
    (order: FulfilmentOrder) =>
      setOrders((current) =>
        current.some((candidate) => candidate.guid === order.guid)
          ? current.filter((candidate) => candidate.guid !== order.guid)
          : [...current, order],
      ),
    [],
  );

  return { isSelecting, orders, start, stop, toggle };
}
