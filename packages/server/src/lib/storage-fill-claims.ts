import {
  canBinClaimFillLocation,
  nextFillLocation,
  storageLocationHasRoom,
  storageLocationRemainingSlots,
  type ClaimedStorageLocation,
} from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { bins, binSets, collectionCards, storageLocations, unmatchedCards } from "../db/schema";
import type { BinCardCountRow, FillClaimBin, FillLocationRow, FillLocationSqlRow } from "./interfaces/storage-locations";

export async function loadFillLocations(
  tx: Transaction,
  locationIds: number[],
): Promise<Map<number, FillLocationRow>> {
  if (locationIds.length === 0) return new Map();
  const result = await tx.execute(sql`
    SELECT sl.id, sl.guid::text AS guid, sl.name, sl.capacity, sl.batch_size,
      (
        SELECT coalesce(max(cc.location_position), 0)::int
        FROM ${collectionCards} cc
        WHERE cc.location_id = sl.id
      ) AS used_slots
    FROM ${storageLocations} sl
    WHERE sl.id = ANY(${`{${locationIds.join(",")}}`}::int[])
      AND sl.is_deleted = false
  `);
  return new Map(
    (result.rows as unknown as FillLocationSqlRow[]).map((row) => [
      Number(row.id),
      {
        id: Number(row.id),
        guid: row.guid,
        name: row.name,
        capacity: row.capacity,
        batchSize: row.batch_size,
        usedSlots: Number(row.used_slots),
      },
    ]),
  );
}

export function toClaimedStorageLocation(
  location: FillLocationRow | undefined,
): ClaimedStorageLocation | null {
  if (!location) return null;
  return {
    guid: location.guid,
    name: location.name,
    capacity: location.capacity,
    remainingSlots: storageLocationRemainingSlots(location),
    batchSize: location.batchSize,
    usedSlots: location.usedSlots,
  };
}

export function assignedBinNumbers(
  assignments: Record<string, number | number[]>,
  locationId: number,
): number[] {
  const assigned = assignments[locationId];
  return assigned == null ? [] : [assigned].flat();
}

export function planFillClaims(
  bins: FillClaimBin[],
  orderedLocations: FillLocationRow[],
  assignments: Record<string, number | number[]>,
): Map<number, number | null> {
  const locationsById = new Map(orderedLocations.map((location) => [location.id, location]));
  const isAssigned = (location: FillLocationRow) => assignedBinNumbers(assignments, location.id).length > 0;
  const ownLocations = (bin: FillClaimBin) =>
    orderedLocations.filter((location) => assignedBinNumbers(assignments, location.id).includes(bin.binNumber));
  const openLocations = orderedLocations.filter((location) => !isAssigned(location));
  const claims = new Map<number, number | null>(bins.map((bin) => [bin.id, bin.claimedStorageLocationId]));
  const hasRoomFor = (bin: FillClaimBin, location: FillLocationRow) => {
    const cardsInOtherBins = bins
      .filter((other) => other.id !== bin.id && claims.get(other.id) === location.id)
      .reduce((sum, other) => sum + (other.cardCount ?? 0), 0);
    return storageLocationHasRoom({ ...location, usedSlots: location.usedSlots + cardsInOtherBins });
  };
  const claimedOpenLocations = new Set<number>();

  for (const bin of bins) {
    const location = bin.claimedStorageLocationId == null ? undefined : locationsById.get(bin.claimedStorageLocationId);
    const keepsClaim =
      bin.canClaim &&
      location != null &&
      hasRoomFor(bin, location) &&
      (isAssigned(location)
        ? ownLocations(bin).includes(location)
        : !claimedOpenLocations.has(location.id) &&
          !ownLocations(bin).some((own) => hasRoomFor(bin, own)));
    if (!keepsClaim) claims.set(bin.id, null);
    else if (!isAssigned(location)) claimedOpenLocations.add(location.id);
  }
  for (const bin of bins) {
    if (!bin.canClaim || claims.get(bin.id) != null) continue;
    const own = ownLocations(bin).find((location) => hasRoomFor(bin, location));
    const next = own ?? nextFillLocation(openLocations, claimedOpenLocations);
    if (!next) continue;
    if (!own) claimedOpenLocations.add(next.id);
    claims.set(bin.id, next.id);
  }
  return claims;
}

async function countCardsInBins(tx: Transaction, collectionId: number): Promise<Map<number, number>> {
  const result = await tx.execute(sql`
    SELECT stacked.bin_number, count(*)::int AS card_count
    FROM (
      SELECT cc.bin_number
      FROM ${collectionCards} cc
      WHERE cc.collection_id = ${collectionId}
        AND cc.bin_number IS NOT NULL
        AND cc.location_id IS NULL
        AND cc.bin_emptied_at IS NULL
      UNION ALL
      SELECT u.bin_number
      FROM ${unmatchedCards} u
      WHERE u.collection_id = ${collectionId}
        AND u.bin_number IS NOT NULL
        AND u.is_deleted = false
        AND u.bin_emptied_at IS NULL
    ) stacked
    GROUP BY stacked.bin_number
  `);
  return new Map(
    (result.rows as unknown as BinCardCountRow[]).map((row) => [Number(row.bin_number), Number(row.card_count)]),
  );
}

export async function reclaimFillLocations(
  tx: Transaction,
  binSetId: number,
  collectionId?: number,
): Promise<void> {
  const set = await tx.query.binSets.findFirst({
    where: (t, { eq, and }) => and(eq(t.id, binSetId), eq(t.isDeleted, false)),
    columns: { fillStorageLocationIds: true, fillStorageLocationBins: true, scanOnly: true, scanOnlyBin: true },
  });
  if (!set) return;
  const setBins = await tx.query.bins.findMany({
    where: (t, { eq, and }) =>
      and(eq(t.binSet, binSetId), eq(t.isDeleted, false)),
    columns: {
      id: true,
      binNumber: true,
      isDisabled: true,
      isCatchAll: true,
      claimedStorageLocationId: true,
    },
    orderBy: (t, { asc }) => [asc(t.binNumber)],
  });
  const locations = await loadFillLocations(tx, set.fillStorageLocationIds);
  const orderedLocations = set.fillStorageLocationIds
    .map((id) => locations.get(id))
    .filter((location): location is FillLocationRow => location != null);

  const sharesLocations = orderedLocations.some(
    (location) => assignedBinNumbers(set.fillStorageLocationBins, location.id).length > 1,
  );
  const cardCounts =
    collectionId != null && sharesLocations ? await countCardsInBins(tx, collectionId) : new Map<number, number>();
  const claims = planFillClaims(
    setBins.map((bin) => ({
      id: bin.id,
      binNumber: bin.binNumber,
      claimedStorageLocationId: bin.claimedStorageLocationId,
      canClaim: canBinClaimFillLocation(bin, set),
      cardCount: cardCounts.get(bin.binNumber) ?? 0,
    })),
    orderedLocations,
    set.fillStorageLocationBins,
  );

  for (const bin of setBins) {
    const claim = claims.get(bin.id) ?? null;
    if (claim === bin.claimedStorageLocationId) continue;
    await tx
      .update(bins)
      .set({ claimedStorageLocationId: claim, updatedAt: new Date() })
      .where(eq(bins.id, bin.id));
  }
}

export async function reclaimOrgFillLocations(
  tx: Transaction,
  orgId: string,
): Promise<void> {
  const sets = await tx
    .select({ id: binSets.id })
    .from(binSets)
    .where(
      and(
        eq(binSets.orgId, orgId),
        eq(binSets.isDeleted, false),
        sql`cardinality(${binSets.fillStorageLocationIds}) > 0`,
      ),
    );
  for (const set of sets) {
    await reclaimFillLocations(tx, set.id);
  }
}
