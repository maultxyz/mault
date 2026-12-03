/**
 * Creates an open intake lot full of cards, for testing large intake accepts.
 *
 * The lot gets its own new collection (like "New collection" in the Buy dialog),
 * so cancelling it with "remove cards", or deleting the collection afterwards,
 * cleans everything up. Cards are copies of a few catalog cards, priced
 * through the normal stored-card path, so offers and costs look real.
 *
 * Usage (from packages/server):
 *   pnpm seed:intake-lot --org <orgId> --cards 5000                # dry run
 *   pnpm seed:intake-lot --org <orgId> --cards 5000 --apply
 *
 * Options:
 *   --org <id>          organization id (required)
 *   --cards <n>         number of cards in the lot (default 3000)
 *   --game <key>        game key (default mtg)
 *   --lang <code>       collection language (default en)
 *   --distinct <n>      how many different catalog cards to copy (default 100)
 *   --source <type>     customer, vendor or opened (default customer)
 *   --location <guid>   storage location the lot is put into on accept
 *   --apply             write to the database
 *
 * Writes go to whatever DATABASE_URL points at: the target host is printed first.
 */
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { BUY_SOURCE_TYPES, type BuySourceType } from "@magic-vault/shared";
import { and, eq, isNotNull } from "drizzle-orm";
import { db, pool } from "../src/db";
import {
  cardImageVectors,
  collectionCards,
  games,
  intakeLots,
  storageLocations,
} from "../src/db/schema";
import { resolveCardSearchForGame } from "../src/lib/card-search/resolve";
import { searchCardsByIds } from "../src/lib/card-search/stored-cards";
import { createIntakeCollection } from "../src/lib/intake";
import { toSavedCardSnapshots } from "../src/lib/saved-cards";

const INSERT_BATCH_SIZE = 1000;

const { values } = parseArgs({
  options: {
    org: { type: "string" },
    cards: { type: "string", default: "3000" },
    game: { type: "string", default: "mtg" },
    lang: { type: "string", default: "en" },
    distinct: { type: "string", default: "100" },
    source: { type: "string", default: "customer" },
    location: { type: "string" },
    apply: { type: "boolean", default: false },
  },
});

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function main() {
  const orgId = values.org ?? fail("Pass --org <organization id>.");
  const cardCount = Number(values.cards);
  const distinctCount = Number(values.distinct);
  if (!Number.isInteger(cardCount) || cardCount < 1) fail("--cards must be a positive whole number.");
  if (!Number.isInteger(distinctCount) || distinctCount < 1) fail("--distinct must be a positive whole number.");
  const sourceType = values.source as BuySourceType;
  if (!BUY_SOURCE_TYPES.includes(sourceType)) fail(`--source must be one of ${BUY_SOURCE_TYPES.join(", ")}.`);
  const gameKey = values.game!;
  const lang = values.lang!;

  console.log(`Database host: ${new URL(process.env.DATABASE_URL ?? "postgres://unset").host}`);
  console.log(`Organization: ${orgId}`);
  console.log(`Lot: ${cardCount} ${gameKey}/${lang} cards from ${distinctCount} catalog cards, source ${sourceType}`);

  const game = await db.query.games.findFirst({
    where: and(eq(games.key, gameKey), eq(games.isDeleted, false)),
    columns: { guid: true },
  });
  if (!game?.guid) fail(`Game "${gameKey}" not found.`);
  const resolved = resolveCardSearchForGame(gameKey, lang) ?? fail(`No card adapter for "${gameKey}".`);

  let destinationLocationId: number | null = null;
  if (values.location) {
    const location = await db.query.storageLocations.findFirst({
      where: and(
        eq(storageLocations.guid, values.location),
        eq(storageLocations.orgId, orgId),
        eq(storageLocations.isDeleted, false),
      ),
      columns: { id: true },
    });
    destinationLocationId = location?.id ?? fail("Storage location not found in this organization.");
  }

  const idRows = await db
    .select({ cardId: cardImageVectors.cardId })
    .from(cardImageVectors)
    .where(
      and(
        eq(cardImageVectors.gameKey, gameKey),
        eq(cardImageVectors.lang, lang),
        isNotNull(cardImageVectors.data),
      ),
    )
    .limit(distinctCount);
  const catalogCards = [
    ...(await searchCardsByIds(resolved, idRows.map((row) => row.cardId))).values(),
  ];
  if (catalogCards.length === 0) fail(`No synced ${gameKey}/${lang} cards in the catalog.`);
  const snapshots = await Promise.all(
    catalogCards.map(async (card) => ({
      card,
      saved: await toSavedCardSnapshots({ gameKey, lang }, card, null),
    })),
  );
  console.log(`Copying ${snapshots.length} catalog cards.`);

  if (!values.apply) {
    console.log("Dry run: nothing written. Add --apply to create the lot.");
    return;
  }

  const customerName = `Large intake test ${cardCount}`;
  const lotGuid = await db.transaction(async (tx) => {
    const collection =
      (await createIntakeCollection(tx, orgId, customerName, { gameGuid: game.guid!, lang })) ??
      fail("Couldn't create the intake collection.");
    const [lot] = await tx
      .insert(intakeLots)
      .values({
        orgId,
        collectionId: collection.id,
        ownsCollection: true,
        sourceType,
        destinationLocationId,
        customerName,
        notes: "Created by scripts/seed-intake-lot.ts",
      })
      .returning({ id: intakeLots.id, guid: intakeLots.guid });
    const firstScannedAtMs = Date.now() - cardCount;
    for (let start = 0; start < cardCount; start += INSERT_BATCH_SIZE) {
      const batchSize = Math.min(INSERT_BATCH_SIZE, cardCount - start);
      await tx.insert(collectionCards).values(
        Array.from({ length: batchSize }, (_, offset) => {
          const index = start + offset;
          const { card, saved } = snapshots[index % snapshots.length];
          return {
            guid: randomUUID(),
            collectionId: collection.id,
            cardId: card.id,
            card: saved.card,
            scannedAt: new Date(firstScannedAtMs + index),
            isFoil: false,
            isReviewed: true,
            intakeLotId: lot.id,
            orgId,
          };
        }),
      );
      console.log(`Inserted ${start + batchSize} of ${cardCount} cards.`);
    }
    return lot.guid;
  });
  console.log(`Created intake lot ${lotGuid} ("${customerName}"). Open it from Buys in the app.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
