import {
  copyConditionLanguageLabel,
  formatStorageSlot,
  type PickWalkEntry,
  type PullSheetEntry,
} from "@magic-vault/shared";
import type { TFunction } from "i18next";

export function pickPlaceTitle(
  place: Pick<PullSheetEntry, "locationName" | "collectionName" | "binNumber">,
  t: TFunction,
): string {
  if (place.locationName != null) return place.locationName;
  return place.binNumber == null
    ? place.collectionName
    : t("business.picks.walk.collectionBin", { collection: place.collectionName, bin: place.binNumber });
}

export function pickWalkSpotLabel(entry: PullSheetEntry, t: TFunction): string {
  if (entry.locationName != null) {
    return t("business.picks.walk.slot", {
      position: formatStorageSlot(entry.locationPosition ?? 0, entry.locationBatchSize),
    });
  }
  return entry.binNumber == null
    ? entry.collectionName
    : t("business.picks.walk.bin", { bin: entry.binNumber });
}

export function pickWalkPrintingLabel(entry: PullSheetEntry, t: TFunction): string {
  return [
    entry.card.setName || entry.card.set.toUpperCase(),
    entry.card.collectorNumber ? `#${entry.card.collectorNumber}` : null,
    copyConditionLanguageLabel(entry),
    entry.isFoil ? t("business.picks.walk.foil") : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function pickWalkOrderLabel(entry: PickWalkEntry, showOrderName: boolean, t: TFunction): string | null {
  const parts = [
    showOrderName ? entry.orderName : null,
    entry.orderRef != null ? t("business.picks.walk.orderRef", { order: entry.orderRef }) : null,
    entry.orderBin != null ? t("business.picks.walk.orderBin", { bin: entry.orderBin }) : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : null;
}
