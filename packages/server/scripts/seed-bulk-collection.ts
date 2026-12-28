/**
 * Adds a new collection full of mixed cards, for testing bulk operations
 * (moving, moving by rules, conditions, tags, deleting, background tasks).
 *
 * Only adds data: a new collection, and empty storage locations to move cards into.
 * Delete the collection and the "Bulk test" locations in the app to clean up.
 *
 * Usage (from packages/server):
 *   pnpm seed:bulk-collection --org <orgId>                     # dry run
 *   pnpm seed:bulk-collection --org <orgId> --cards 5000 --apply
 *
 * Options:
 *   --org <id>          organization id (required)
 *   --cards <n>         number of cards (default 5000)
 *   --game <key>        game key (default mtg)
 *   --lang <code>       collection language (default en)
 *   --distinct <n>      how many different catalog cards to copy (default 300)
 *   --locations <n>     empty storage locations to add (default 3)
 *   --apply             write to the database
 *
 * Writes go to whatever DATABASE_URL points at: the target host is printed first.
 */
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { CARD_CONDITIONS } from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import { db, pool } from "../src/db";
import { collectionCards, collections, games, storageLocations } from "../src/db/schema";
import { resolveCardSearchForGame } from "../src/lib/card-search/resolve";
import { searchCardsByIds } from "../src/lib/card-search/stored-cards";
import { toSavedCardSnapshots } from "../src/lib/saved-cards";

const INSERT_BATCH_SIZE = 1000;
const FOIL_SHARE = 0.25;
const USUAL_FOIL_TYPE = "Traditional";
const NEAR_MINT_SHARE = 0.7;

const { values } = parseArgs({
  options: {
    org: { type: "string" },
    cards: { type: "string", default: "5000" },
    game: { type: "string", default: "mtg" },
    lang: { type: "string", default: "en" },
    distinct: { type: "string", default: "300" },
    locations: { type: "string", default: "3" },
    apply: { type: "boolean", default: false },
  },
});

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function wholeNumber(name: string, value: string, min: number, max: number): number {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    fail(`--${name} must be a whole number from ${min} to ${max}.`);
  }
  return number;
}

function randomCondition() {
  if (Math.random() < NEAR_MINT_SHARE) return CARD_CONDITIONS[0];
  return CARD_CONDITIONS[Math.floor(Math.random() * CARD_CONDITIONS.length)];
}

async function main() {
  const orgId = values.org ?? fail("Pass --org <organization id>.");
  const cardCount = wholeNumber("cards", values.cards!, 1, 50_000);
  const distinctCount = wholeNumber("distinct", values.distinct!, 1, 500);
  const locationCount = wholeNumber("locations", values.locations!, 0, 20);
  const gameKey = values.game!;
  const lang = values.lang!;

  console.log(`Database host: ${new URL(process.env.DATABASE_URL ?? "postgres://unset").host}`);
  const organization = await db.execute<{ name: string }>(
    sql`SELECT name FROM neon_auth.organization WHERE id::text = ${orgId}`,
  );
  if (!organization.rows[0]) fail("Organization not found.");
  console.log(`Organization: ${organization.rows[0].name} (${orgId})`);

  const game = await db.query.games.findFirst({
    where: and(eq(games.key, gameKey), eq(games.isDeleted, false)),
    columns: { id: true, foilTypes: true },
  });
  if (!game) fail(`Game "${gameKey}" not found.`);
  const gameFoilTypes = (game.foilTypes as string[] | null) ?? [];
  const defaultFoilType = gameFoilTypes.includes(USUAL_FOIL_TYPE)
    ? USUAL_FOIL_TYPE
    : (gameFoilTypes[0] ?? null);
  const resolved = resolveCardSearchForGame(gameKey, lang) ?? fail(`No card adapter for "${gameKey}".`);

  const idRows = await db.execute<{ card_id: string }>(sql`
    SELECT card_id FROM cards TABLESAMPLE SYSTEM (5)
    WHERE game_key = ${gameKey} AND lang = ${lang} AND data IS NOT NULL
    LIMIT ${distinctCount}`);
  const catalogCards = [
    ...(await searchCardsByIds(resolved, idRows.rows.map((row) => row.card_id))).values(),
  ];
  if (catalogCards.length === 0) fail(`No synced ${gameKey}/${lang} cards in the catalog.`);
  const snapshots = await Promise.all(
    catalogCards.map(async (card) => ({
      card,
      saved: await toSavedCardSnapshots({ gameKey, lang }, card, null),
    })),
  );

  const suffix = new Date().toISOString().slice(0, 16).replace("T", " ");
  const collectionName = `Bulk test ${cardCount} ${suffix}`;
  console.log(`Collection: "${collectionName}", ${cardCount} copies of ${snapshots.length} catalog cards`);
  console.log(`Empty storage locations: ${locationCount}`);
  if (!values.apply) {
    console.log("Dry run: nothing written. Add --apply to create them.");
    return;
  }

  await db.transaction(async (tx) => {
    const [collection] = await tx
      .insert(collections)
      .values({ name: collectionName, orgId, gameId: game.id, lang, isActive: false })
      .returning({ id: collections.id });
    if (locationCount > 0) {
      await tx.insert(storageLocations).values(
        Array.from({ length: locationCount }, (_, index) => ({
          name: `Bulk test ${suffix} box ${index + 1}`,
          orgId,
        })),
      );
    }
    const firstScannedAtMs = Date.now() - cardCount;
    for (let start = 0; start < cardCount; start += INSERT_BATCH_SIZE) {
      const batchSize = Math.min(INSERT_BATCH_SIZE, cardCount - start);
      await tx.insert(collectionCards).values(
        Array.from({ length: batchSize }, (_, offset) => {
          const index = start + offset;
          const { card, saved } = snapshots[index % snapshots.length];
          const isFoil = card.priceFoil != null && Math.random() < FOIL_SHARE;
          return {
            guid: randomUUID(),
            collectionId: collection.id,
            cardId: card.id,
            card: saved.card,
            scannedAt: new Date(firstScannedAtMs + index),
            isFoil,
            foilType: isFoil ? (card.foilTypes?.[0] ?? defaultFoilType) : null,
            condition: randomCondition(),
            isReviewed: true,
            orgId,
          };
        }),
      );
      console.log(`Inserted ${start + batchSize} of ${cardCount} cards.`);
    }
  });
  console.log(`Created "${collectionName}".`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
