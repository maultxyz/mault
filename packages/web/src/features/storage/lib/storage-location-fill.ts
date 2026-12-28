import type { StorageLocation } from "@magic-vault/shared";
import type { TFunction } from "i18next";

export function storageLocationFillText(
  location: Pick<StorageLocation, "capacity" | "usedSlots">,
  t: TFunction<"storage">,
): string | null {
  if (location.capacity == null) return null;
  return t("sizes.fill", {
    used: location.usedSlots ?? 0,
    capacity: location.capacity,
  });
}

export function storageLocationCardsText(
  location: Pick<StorageLocation, "capacity" | "usedSlots" | "cardCount">,
  t: TFunction<"storage">,
): string {
  const cards = t("page.cardCount", { count: location.cardCount });
  if (location.capacity == null) return cards;
  const usedSlots = location.usedSlots ?? 0;
  return usedSlots === location.cardCount
    ? t("sizes.cardsOfCapacity", { used: usedSlots, capacity: location.capacity })
    : `${cards} · ${storageLocationFillText(location, t)}`;
}
