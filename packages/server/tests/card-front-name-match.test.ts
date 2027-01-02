import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { cardFrontNameMatchesSql } from "../src/lib/card-front-name-match";

const client = new PGlite();
const db = drizzle(client);

before(async () => {
  await client.exec(`
    CREATE TABLE collection_cards (card_name text);
    INSERT INTO collection_cards VALUES
      ('Venat, Heart of Hydaelyn'),
      ('Delver of Secrets // Insectile Aberration'),
      ('Fire // Ice'),
      ('Lightning Bolt');
  `);
});

async function namesMatching(requestedName: string): Promise<string[]> {
  const result = await db.execute(sql`
    SELECT cc.card_name FROM collection_cards cc
    WHERE ${cardFrontNameMatchesSql(sql`${requestedName.toLowerCase()}`)}
    ORDER BY cc.card_name
  `);
  return (result.rows as { card_name: string }[]).map((row) => row.card_name);
}

test("a requested name with both faces matches a copy stored with its front face only", async () => {
  assert.deepEqual(await namesMatching("Venat, Heart of Hydaelyn // Hydaelyn, the Mothercrystal"), [
    "Venat, Heart of Hydaelyn",
  ]);
});

test("a requested front face matches a copy stored with both faces", async () => {
  assert.deepEqual(await namesMatching("Delver of Secrets"), ["Delver of Secrets // Insectile Aberration"]);
  assert.deepEqual(await namesMatching("Fire"), ["Fire // Ice"]);
});

test("full names on both sides still match and other names do not", async () => {
  assert.deepEqual(await namesMatching("Fire // Ice"), ["Fire // Ice"]);
  assert.deepEqual(await namesMatching("Lightning Bolt"), ["Lightning Bolt"]);
  assert.deepEqual(await namesMatching("Ice"), []);
  assert.deepEqual(await namesMatching("Hydaelyn, the Mothercrystal"), []);
});
