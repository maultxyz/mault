import assert from "node:assert/strict";
import { test } from "node:test";
import type { OrderLineInput } from "@magic-vault/shared";
import {
  groupOrderLineCandidates,
  orderLineCandidateLimits,
  orderLineCandidateOverlapKey,
  takeOrderLineCandidates,
  toOrderLineCandidateRequest,
} from "../src/lib/order-line-candidates";
import { withOrderLineNames } from "../src/lib/order-line-products";
import { isSkuIdOfLine } from "../src/lib/order-line-tcgplayer-ids";

function line(overrides: Partial<OrderLineInput>): OrderLineInput {
  return {
    name: "Brainstorm",
    setCode: null,
    setName: null,
    collectorNumber: null,
    condition: null,
    isFoil: null,
    quantity: 1,
    unitPrice: null,
    orderRef: null,
    language: null,
    ...overrides,
  };
}

test("order line candidates: split cards share an overlap key with their front face", () => {
  assert.equal(orderLineCandidateOverlapKey("fire // ice"), "fire");
  assert.equal(orderLineCandidateOverlapKey("fire"), "fire");
});

test("order line candidates: limits add the missing copies of earlier overlapping lines", () => {
  assert.deepEqual(
    orderLineCandidateLimits([
      { normalizedName: "fire // ice", missing: 2 },
      { normalizedName: "brainstorm", missing: 3 },
      { normalizedName: "fire", missing: 1 },
      { normalizedName: "fire", missing: 0 },
      { normalizedName: "fire // ice", missing: 4 },
    ]),
    [2, 3, 3, 0, 7],
  );
});

test("order line candidates: requests keep the filters the old per-line query used", () => {
  assert.deepEqual(
    toOrderLineCandidateRequest(
      line({ name: "  Fire // Ice ", setCode: "MH2", setName: "Modern Horizons 2", collectorNumber: "290A", condition: "LP", isFoil: false }),
      4,
      9,
    ),
    {
      line_index: 4,
      name: "fire // ice",
      set_code: "mh2",
      set_name: null,
      set_name_without_code: null,
      collector_number: "290a",
      collector_number_key: "290a",
      condition: "LP",
      cardmarket_condition: null,
      is_foil: false,
      language: null,
      card_keys: null,
      candidate_limit: 9,
    },
  );
  assert.deepEqual(
    toOrderLineCandidateRequest(line({ setName: "Ice Age!" }), 0, 1),
    {
      line_index: 0,
      name: "brainstorm",
      set_code: null,
      set_name: "iceage",
      set_name_without_code: null,
      collector_number: null,
      collector_number_key: null,
      condition: null,
      cardmarket_condition: null,
      is_foil: null,
      language: null,
      card_keys: null,
      candidate_limit: 1,
    },
  );
  assert.equal(toOrderLineCandidateRequest(line({ setName: "!!" }), 0, 1).set_name, null);
});

test("order line candidates: a line with a language only matches copies in that language", () => {
  assert.equal(toOrderLineCandidateRequest(line({ language: "en" }), 0, 1).language, "en");
  assert.equal(
    toOrderLineCandidateRequest(line({ language: "de" }), 0, 1, { cardKeys: ["mtg:abc"], name: "Brainstorm" }).language,
    "de",
  );
  assert.equal(toOrderLineCandidateRequest(line({ language: null }), 0, 1).language, null);
});

test("order line candidates: a line with a product ID matches only the owned printings with that ID", () => {
  const request = toOrderLineCandidateRequest(
    line({ setCode: "MH2", collectorNumber: "290A", condition: "NM", tcgplayerProductId: 245678 }),
    0,
    2,
    { cardKeys: ["mtg:abc"], name: "Brainstorm" },
  );
  assert.deepEqual(request.card_keys, ["mtg:abc"]);
  assert.equal(request.set_code, null);
  assert.equal(request.collector_number, null);
  assert.equal(request.condition, "NM");
});

test("order line candidates: set code prefixes, number totals and leading zeros are optional", () => {
  const requestOf = (overrides: Partial<OrderLineInput>) => toOrderLineCandidateRequest(line(overrides), 0, 1);
  const jolteon = requestOf({ setName: "SV: Prismatic Evolutions", collectorNumber: "029/131" });
  assert.equal(jolteon.set_name_without_code, "prismaticevolutions");
  assert.equal(jolteon.collector_number_key, "29");
  assert.equal(requestOf({ setName: "SM - Cosmic Eclipse" }).set_name_without_code, "cosmiceclipse");
  for (const setName of ["Promo Pack: Core Set 2020", "Commander: Kaldheim", "Kamigawa: Neon Dynasty", "Re:ZERO"]) {
    assert.equal(requestOf({ setName }).set_name_without_code, null);
  }
  assert.equal(requestOf({ collectorNumber: "029/131" }).collector_number_key, null);
});

test("a TCGplayer ID is read as a SKU only when the names say so", () => {
  assert.equal(isSkuIdOfLine("Village Rites", "Pikachu", "Village Rites"), true);
  assert.equal(isSkuIdOfLine("Village Rites", undefined, "Village Rites"), true);
  assert.equal(isSkuIdOfLine("Deoxys", undefined, "Deoxys - 032/086"), true);
  assert.equal(isSkuIdOfLine("Village Rites", "Village Rites", "Pikachu"), false);
  assert.equal(isSkuIdOfLine("Village Rites", "Pikachu", "Mewtwo"), false);
  assert.equal(isSkuIdOfLine("", "Pikachu", "Village Rites"), false);
  assert.equal(isSkuIdOfLine("", undefined, "Village Rites"), true);
  assert.equal(isSkuIdOfLine("Village Rites", undefined, undefined), false);
});

test("order lines without a name take the product name, then a label of their IDs", () => {
  const names = new Map([["tcgplayer:1", "Latias"]]);
  const [named, labelled, kept] = withOrderLineNames(
    [
      line({ name: "", tcgplayerProductId: 1 }),
      line({ name: "", cardmarketProductId: 2 }),
      line({ name: "Brainstorm", tcgplayerProductId: 1 }),
    ],
    names,
  );
  assert.equal(named.name, "Latias");
  assert.equal(labelled.name, "Cardmarket #2");
  assert.equal(kept.name, "Brainstorm");
});

test("order line candidates: rows group per line in query order", () => {
  const grouped = groupOrderLineCandidates([
    { line_index: 0, scan_id: "a" },
    { line_index: 2, scan_id: "c" },
    { line_index: 0, scan_id: "b" },
  ]);
  assert.deepEqual(grouped.get(0), ["a", "b"]);
  assert.deepEqual(grouped.get(2), ["c"]);
  assert.equal(grouped.get(1), undefined);
});

test("order line candidates: taking skips copies claimed earlier and stops at the missing count", () => {
  assert.deepEqual(
    takeOrderLineCandidates(["a", "b", "c", "d"], new Set(["b"]), 2),
    ["a", "c"],
  );
  assert.deepEqual(takeOrderLineCandidates(["a"], new Set(), 3), ["a"]);
});

test("order line candidates: batched allocation matches the sequential per-line allocation", () => {
  const cardNames = ["fire // ice", "brainstorm", "fire", "opt", "ice"];
  let seed = 7;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let round = 0; round < 200; round += 1) {
    const copies = Array.from({ length: 30 }, (_, index) => ({
      scanId: `copy-${index}`,
      lowerName: cardNames[Math.floor(random() * cardNames.length)],
    }));
    const matches = (copy: (typeof copies)[number], name: string) =>
      copy.lowerName === name || copy.lowerName.split(" // ")[0] === name;
    const lines = Array.from({ length: 6 }, () => ({
      name: ["fire // ice", "fire", "ice", "brainstorm", "opt"][Math.floor(random() * 5)],
      missing: Math.floor(random() * 4),
    }));
    const initialExcluded = new Set(
      copies.filter(() => random() < 0.2).map((copy) => copy.scanId),
    );

    const sequentialExcluded = new Set(initialExcluded);
    const sequential = lines.map((entry) => {
      if (entry.missing <= 0) return [];
      const found = copies
        .filter((copy) => matches(copy, entry.name) && !sequentialExcluded.has(copy.scanId))
        .slice(0, entry.missing)
        .map((copy) => copy.scanId);
      for (const id of found) sequentialExcluded.add(id);
      return found;
    });

    const limits = orderLineCandidateLimits(
      lines.map((entry) => ({ normalizedName: entry.name, missing: entry.missing })),
    );
    const batchedExcluded = new Set(initialExcluded);
    const fetched = lines.map((entry, index) =>
      copies
        .filter((copy) => matches(copy, entry.name) && !initialExcluded.has(copy.scanId))
        .slice(0, limits[index])
        .map((copy) => copy.scanId),
    );
    const batched = lines.map((entry, index) => {
      if (entry.missing <= 0) return [];
      const found = takeOrderLineCandidates(fetched[index], batchedExcluded, entry.missing);
      for (const id of found) batchedExcluded.add(id);
      return found;
    });

    assert.deepEqual(batched, sequential);
  }
});
