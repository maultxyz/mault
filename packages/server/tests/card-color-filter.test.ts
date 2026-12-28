import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { test } from "node:test";
import { cardColorSwatch, type CardColorMatch } from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { cardColorCountsSql, cardColorFilterSql } from "../src/lib/card-field-filter-sql";

const database = drizzle(new PGlite());
const cards = sql`(VALUES
  ('white', '["W"]'::jsonb),
  ('azorius', '["W","U"]'::jsonb),
  ('artifact', '[]'::jsonb),
  ('unknown', NULL::jsonb)
) AS cards(name, colors)`;

async function namesMatching(colors: string[], match: CardColorMatch) {
  const result = await database.execute(
    sql`SELECT name FROM ${cards} WHERE ${cardColorFilterSql(colors, match, sql`colors`)} ORDER BY name`,
  );
  return result.rows.map((row) => row.name);
}

test("colorless cards are counted as their own color option", async () => {
  const result = await database.execute(sql`SELECT * FROM (${cardColorCountsSql(cards)}) counts ORDER BY key`);
  assert.deepEqual(result.rows, [
    { key: "C", count: 2 },
    { key: "U", count: 1 },
    { key: "W", count: 2 },
  ]);
});

test("the colorless option finds the cards it counted", async () => {
  for (const match of ["any", "all", "exactly", "atMost"] as const) {
    assert.deepEqual(await namesMatching(["C"], match), ["artifact", "unknown"], match);
  }
  assert.deepEqual(await namesMatching(["W"], "any"), ["azorius", "white"]);
  assert.deepEqual(await namesMatching(["W", "C"], "exactly"), ["artifact", "unknown", "white"]);
});

test("only Magic calls cards without a color colorless", () => {
  assert.equal(cardColorSwatch("C", "mtg").label, "Colorless");
  assert.equal(cardColorSwatch("C", "pokemon").label, "No color");
  assert.equal(cardColorSwatch("Colorless", "pokemon").label, "Colorless");
});
