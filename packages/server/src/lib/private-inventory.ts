import { PRIVATE_CARDS_NEED_PRIVATE_LOCATION_ERROR_CODE } from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import { PRIVATE_CARDS_NEED_PRIVATE_LOCATION_MESSAGE } from "./constants/private-inventory";

export class PrivateCardsNeedPrivateLocationError extends Error {
  readonly errorCode = PRIVATE_CARDS_NEED_PRIVATE_LOCATION_ERROR_CODE;

  constructor(readonly cardCount: number) {
    super(PRIVATE_CARDS_NEED_PRIVATE_LOCATION_MESSAGE);
  }
}

export async function isPrivateLocation(tx: Transaction, locationId: number): Promise<boolean> {
  const result = await tx.execute(sql`
    SELECT 1 FROM storage_locations WHERE id = ${locationId} AND is_private
  `);
  return result.rows.length > 0;
}

export async function countPrivateCollectionCards(
  tx: Transaction,
  matchingCardsSql: SQL,
): Promise<number> {
  const result = await tx.execute(sql`
    SELECT count(*)::int AS card_count
    FROM collection_cards cc
    JOIN collections private_collection
      ON private_collection.id = cc.collection_id AND private_collection.is_private
    WHERE ${matchingCardsSql}
  `);
  return Number((result.rows[0] as { card_count: number } | undefined)?.card_count ?? 0);
}

export async function takeCardsOutOfPublicLocationsForCollection(
  tx: Transaction,
  targetCollectionId: number,
  matchingCardsSql: SQL,
): Promise<void> {
  await tx.execute(sql`
    UPDATE collection_cards cc
    SET location_id = NULL,
        location_position = NULL,
        bin_emptied_at = coalesce(cc.bin_emptied_at, now())
    FROM storage_locations public_location
    WHERE public_location.id = cc.location_id
      AND NOT public_location.is_private
      AND EXISTS (
        SELECT 1 FROM collections target_collection
        WHERE target_collection.id = ${targetCollectionId} AND target_collection.is_private
      )
      AND ${matchingCardsSql}
  `);
}

export async function assertPrivateCardsFitLocation(
  tx: Transaction,
  locationId: number,
  matchingCardsSql: SQL,
): Promise<void> {
  if (await isPrivateLocation(tx, locationId)) return;
  const privateCardCount = await countPrivateCollectionCards(tx, matchingCardsSql);
  if (privateCardCount > 0) throw new PrivateCardsNeedPrivateLocationError(privateCardCount);
}
