import type { BinConfig, BinSet, StoragePlanBinAssignments } from "./interfaces/sort-bins.interface";
import type { StorageLocation } from "./interfaces/storage-locations.interface";
import type {
  StorageLocationPresetUse,
  StoragePlanBinClaim,
  StoragePlanRow,
  StoragePlanSummary,
} from "./interfaces/storage-plan.interface";
import { storageLocationRemainingSlots } from "./storage-slot";

function binNumbersFillingLocation(
  bins: Pick<BinConfig, "binNumber" | "claimedStorageLocation">[],
  locationGuid: string,
): number[] {
  return bins
    .filter((bin) => bin.claimedStorageLocation?.guid === locationGuid)
    .map((bin) => bin.binNumber)
    .sort((left, right) => left - right);
}

export function buildStoragePlanRows(
  locationGuids: string[],
  locations: StorageLocation[],
  bins: Pick<BinConfig, "binNumber" | "claimedStorageLocation">[],
  binAssignments: StoragePlanBinAssignments = {},
): StoragePlanRow[] {
  const locationByGuid = new Map(locations.map((location) => [location.guid, location]));
  const listed = locationGuids.flatMap((guid) => {
    const location = locationByGuid.get(guid);
    return location ? [location] : [];
  });
  return listed.map((location, index): StoragePlanRow => {
    const guid = location.guid;
    const usedSlots = location.usedSlots ?? 0;
    const capacity = location.capacity ?? null;
    const remainingSlots = storageLocationRemainingSlots({ capacity, usedSlots });
    const fillingBinNumbers = binNumbersFillingLocation(bins, guid);
    return {
      location,
      order: index + 1,
      usedSlots,
      capacity,
      remainingSlots,
      fillPercent:
        capacity == null ? null : Math.min(100, Math.round((usedSlots / capacity) * 100)),
      fillingBinNumbers,
      assignedBinNumbers: binAssignments[guid] ?? [],
      status:
        remainingSlots === 0 ? "full" : fillingBinNumbers.length > 0 ? "filling" : "waiting",
    };
  });
}

export function storagePlanBinAssignmentsFor(
  locationGuids: string[],
  binAssignments: StoragePlanBinAssignments,
): StoragePlanBinAssignments {
  return Object.fromEntries(
    locationGuids.flatMap((guid) => (!binAssignments[guid]?.length ? [] : [[guid, binAssignments[guid]]])),
  );
}

export function assignStoragePlanLocations(
  binAssignments: StoragePlanBinAssignments,
  locationGuids: string[],
  binNumbers: number[],
): StoragePlanBinAssignments {
  const next = { ...binAssignments };
  for (const guid of locationGuids) {
    if (binNumbers.length === 0) delete next[guid];
    else next[guid] = [...new Set(binNumbers)].sort((left, right) => left - right);
  }
  return next;
}

export function toggleStoragePlanBin(binNumbers: number[], binNumber: number | null): number[] {
  if (binNumber == null) return [];
  return binNumbers.includes(binNumber)
    ? binNumbers.filter((candidate) => candidate !== binNumber)
    : [...binNumbers, binNumber].sort((left, right) => left - right);
}

export function isSameStoragePlan(
  left: Pick<BinSet, "fillStorageLocationGuids" | "fillStorageLocationBins">,
  right: Pick<BinSet, "fillStorageLocationGuids" | "fillStorageLocationBins">,
): boolean {
  const entries = (plan: typeof left) =>
    plan.fillStorageLocationGuids.map((guid) => `${guid}:${plan.fillStorageLocationBins?.[guid]?.join("+") ?? ""}`).join();
  return entries(left) === entries(right);
}

export function canBinClaimFillLocation(
  bin: Pick<BinConfig, "binNumber" | "isCatchAll" | "isDisabled">,
  binSet: Pick<BinSet, "scanOnly" | "scanOnlyBin"> | null | undefined,
): boolean {
  if (bin.isDisabled || bin.isCatchAll) return false;
  return !binSet?.scanOnly || bin.binNumber === binSet.scanOnlyBin;
}

export function storagePlanBinClaims(
  bins: Pick<BinConfig, "binNumber" | "isCatchAll" | "isDisabled" | "claimedStorageLocation">[],
  binSet: Pick<BinSet, "scanOnly" | "scanOnlyBin"> | null | undefined,
): StoragePlanBinClaim[] {
  return bins
    .filter((bin) => canBinClaimFillLocation(bin, binSet))
    .sort((left, right) => left.binNumber - right.binNumber)
    .map((bin) => ({
      binNumber: bin.binNumber,
      locationName: bin.claimedStorageLocation?.name ?? null,
      remainingSlots: bin.claimedStorageLocation?.remainingSlots ?? null,
    }));
}

export function summarizeStoragePlan(rows: StoragePlanRow[]): StoragePlanSummary {
  return {
    total: rows.length,
    full: rows.filter((row) => row.status === "full").length,
    firstName: rows[0]?.location.name ?? null,
    lastName: rows.at(-1)?.location.name ?? null,
  };
}

export function moveStoragePlanLocation(
  locationGuids: string[],
  index: number,
  offset: number,
): string[] {
  const target = index + offset;
  if (target < 0 || target >= locationGuids.length) return locationGuids;
  const next = [...locationGuids];
  const [moved] = next.splice(index, 1);
  next.splice(target, 0, moved);
  return next;
}

export function presetsUsingStorageLocation(
  presets: Pick<BinSet, "guid" | "name" | "isActive" | "game" | "bins" | "fillStorageLocationGuids">[],
  locationGuid: string,
): StorageLocationPresetUse[] {
  return presets
    .flatMap((preset) => {
      const planIndex = (preset.fillStorageLocationGuids ?? []).indexOf(locationGuid);
      if (planIndex === -1) return [];
      return [
        {
          presetGuid: preset.guid,
          presetName: preset.name,
          gameName: preset.game?.name ?? null,
          isActive: preset.isActive,
          planPosition: planIndex + 1,
          planLength: preset.fillStorageLocationGuids.length,
          fillingBinNumbers: binNumbersFillingLocation(preset.bins, locationGuid),
        },
      ];
    })
    .sort(
      (left, right) =>
        Number(right.isActive) - Number(left.isActive) ||
        left.presetName.localeCompare(right.presetName),
    );
}
