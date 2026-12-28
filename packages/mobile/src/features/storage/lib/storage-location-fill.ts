import type { TFunction } from "i18next";
import type { StorageLocation } from "@magic-vault/shared";

export function storageLocationFillLabel(
  location: Pick<StorageLocation, "cardCount" | "capacity" | "usedSlots">,
  t: TFunction,
  planCount = 0,
): string {
  const cards = t("collection.cardsCount", { count: location.cardCount });
  const usedSlots = location.usedSlots ?? 0;
  const fill =
    location.capacity == null
      ? cards
      : usedSlots === location.cardCount
        ? t("storage.cardsOfCapacity", { used: usedSlots, capacity: location.capacity })
        : t("storage.fillOfCapacity", { cards, used: usedSlots, capacity: location.capacity });
  return planCount > 0 ? `${fill} · ${t("storage.inPlans", { count: planCount })}` : fill;
}
