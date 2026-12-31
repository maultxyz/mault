import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  composeCsvOrders,
  inferCsvMapping,
  orderImportConditionScale,
  orderLineConditionGrade,
  parseOrderImport,
} from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { cardmarketConditionSql } from "../src/lib/condition-scale";
import {
  carryOverOrderAllocations,
  normalizeOrderLines,
  orderLinesForConditionScaleAudience,
} from "../src/lib/orders";
import { toOrderLineCandidateRequest } from "../src/lib/order-line-candidates";

const POWERTOOLS_PICK_CSV = [
  "Name,Set,Condition,Quantity",
  "Venat, Heart of Hydaelyn,FIN,EX,1",
  "Lightning Bolt,M10,LP,1",
  "Counterspell,MH2,GD,1",
  "Giant Growth,M10,PL,1",
  "Sol Ring,C21,MT,1",
].join("\n").replace("Venat, Heart of Hydaelyn", '"Venat, Heart of Hydaelyn"');

test("pick lists read Cardmarket grades on the Cardmarket scale", () => {
  const { lines } = parseOrderImport(POWERTOOLS_PICK_CSV, "cardmarket");
  assert.deepEqual(
    lines.map(({ condition, cardmarketCondition }) => [condition, cardmarketCondition]),
    [
      ["LP", "EX"],
      ["MP", "LP"],
      ["MP", "GD"],
      ["HP", "PL"],
      ["NM", "MT"],
    ],
  );
});

test("pick lists keep the US reading on the TCGplayer scale", () => {
  const { lines } = parseOrderImport(POWERTOOLS_PICK_CSV);
  assert.deepEqual(
    lines.map(({ condition, cardmarketCondition }) => [condition, cardmarketCondition]),
    [
      ["LP", undefined],
      ["LP", undefined],
      [null, undefined],
      [null, undefined],
      [null, undefined],
    ],
  );
});

test("TCGplayer pull sheets stay on the US scale for Cardmarket organizations", () => {
  const headers = ["Product Name", "Set", "Condition", "Quantity", "TCGplayer Id"];
  assert.equal(orderImportConditionScale(headers, "cardmarket"), "tcgplayer");
  assert.equal(orderImportConditionScale(["Name", "Condition"], "cardmarket"), "cardmarket");
});

test("column mapped pick imports keep Cardmarket grades apart that share a US grade", () => {
  const headers = ["Order", "Name", "Condition", "Quantity"];
  const mapping = { ...inferCsvMapping("orders", headers), composition: "single" as const };
  const result = composeCsvOrders(
    [
      ["1", "Counterspell", "GD", "1"],
      ["1", "Counterspell", "LP", "1"],
      ["1", "Counterspell", "GD", "1"],
    ],
    mapping,
    "cardmarket",
  );
  assert.deepEqual(
    result.orders[0].lines.map(({ cardmarketCondition, quantity }) => [cardmarketCondition, quantity]),
    [
      ["GD", 2],
      ["LP", 1],
    ],
  );
});

test("saved pick lines keep a valid Cardmarket grade with its US equivalent", () => {
  const [graded, invalid] = normalizeOrderLines([
    { name: "Counterspell", condition: "NM", cardmarketCondition: "GD", quantity: 1 },
    { name: "Counterspell", condition: "LP", cardmarketCondition: "XX", quantity: 1 },
  ]) ?? [];
  assert.equal(graded.condition, "MP");
  assert.equal(graded.cardmarketCondition, "GD");
  assert.equal(invalid.condition, "LP");
  assert.equal("cardmarketCondition" in invalid, false);
});

test("Cardmarket grades are dropped while the flag is off", () => {
  const lines = normalizeOrderLines([{ name: "Counterspell", cardmarketCondition: "GD", quantity: 1 }]);
  const [withoutFlag] = orderLinesForConditionScaleAudience(lines, false) ?? [];
  assert.equal("cardmarketCondition" in withoutFlag, false);
  assert.equal(withoutFlag.condition, "MP");
  assert.equal(orderLinesForConditionScaleAudience(lines, true)?.[0].cardmarketCondition, "GD");
});

test("editing a pick from an app without Cardmarket grades keeps the stored grade", () => {
  const [edited] = carryOverOrderAllocations(
    [{ name: "Counterspell", condition: "MP", quantity: 1 }],
    [{ name: "Counterspell", condition: "MP", cardmarketCondition: "LP", quantity: 1, allocations: ["a"], picked: [] }],
    { keepPreviousUnitPrices: false },
  );
  assert.equal(edited.cardmarketCondition, "LP");
  assert.deepEqual(edited.allocations, ["a"]);
});

test("candidate requests carry the Cardmarket grade", () => {
  const request = toOrderLineCandidateRequest(
    { name: "Counterspell", condition: "MP", cardmarketCondition: "GD", quantity: 1 },
    0,
    1,
  );
  assert.equal(request.condition, "MP");
  assert.equal(request.cardmarket_condition, "GD");
});

test("pick lines show their grade on the organization's scale", () => {
  assert.equal(orderLineConditionGrade({ condition: "MP", cardmarketCondition: "GD" }, "cardmarket"), "GD");
  assert.equal(orderLineConditionGrade({ condition: "LP" }, "cardmarket"), "EX");
  assert.equal(orderLineConditionGrade({ condition: "MP", cardmarketCondition: "GD" }, "tcgplayer"), "MP");
  assert.equal(orderLineConditionGrade({}, "cardmarket"), null);
});

test("the candidate filter matches each copy's Cardmarket grade, stored or derived", async () => {
  const client = new PGlite();
  const db = drizzle(client);
  await client.exec(`
    CREATE TABLE collection_cards (id int, condition text, cardmarket_condition text);
    INSERT INTO collection_cards VALUES (1, 'MP', 'GD'), (2, 'MP', 'LP'), (3, 'MP', NULL), (4, 'LP', NULL);
  `);
  const idsFor = async (cardmarketCondition: string | null) => {
    const requests = JSON.stringify([{ condition: "MP", cardmarket_condition: cardmarketCondition }]);
    const result = await db.execute(sql`
      SELECT cc.id FROM jsonb_to_recordset(${requests}::jsonb) AS l(condition text, cardmarket_condition text)
      JOIN collection_cards cc ON (l.condition IS NULL OR cc.condition = l.condition)
        AND (l.cardmarket_condition IS NULL OR ${cardmarketConditionSql("cc")} = l.cardmarket_condition)
      ORDER BY cc.id
    `);
    return (result.rows as { id: number }[]).map((row) => row.id);
  };
  assert.deepEqual(await idsFor("GD"), [1, 3]);
  assert.deepEqual(await idsFor("LP"), [2]);
  assert.deepEqual(await idsFor(null), [1, 2, 3]);
});
