import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CollectionCopyCounter,
  changesCollectionCopyCounts,
  SCAN_RULE_COLLECTION_NAME_COPIES_FIELD,
  SCAN_RULE_COLLECTION_PRINTING_COPIES_FIELD,
  resolveCorrectedScanBin,
  resolveScanCard,
  toRuleCard,
  usesCollectionCopyRules,
  withCollectionCopyRuleFields,
  type BinConfig,
  type BinRuleGroup,
  type PlayingCardWithDistance,
  type ScanRoutingContext,
} from "@magic-vault/shared";

const atMostFourByName: BinRuleGroup = {
  id: "keep",
  combinator: "and",
  conditions: [
    { id: "copies", field: SCAN_RULE_COLLECTION_NAME_COPIES_FIELD, operator: "lte", value: 4 },
  ],
};

const bins: BinConfig[] = [
  { guid: "keep", binNumber: 1, rules: atMostFourByName },
  {
    guid: "extras",
    binNumber: 2,
    isCatchAll: true,
    rules: { id: "extras", combinator: "and", conditions: [] },
  },
];

function card(id: string, name: string): PlayingCardWithDistance {
  return { id, name, distance: 0.1 } as PlayingCardWithDistance;
}

function routingContext(counter: CollectionCopyCounter | null): ScanRoutingContext {
  return {
    binSet: null,
    configs: bins,
    fieldDefinitions: withCollectionCopyRuleFields([]),
    binContents: [],
    countCardsInBin: () => 0,
    isBinFull: () => false,
    binRoom: () => Infinity,
    createRuleId: () => "rule",
    collectionCopies: counter ? (copy) => counter.countsWithNewCopy(copy) : undefined,
  };
}

function routedBin(scanned: PlayingCardWithDistance, context: ScanRoutingContext) {
  return resolveScanCard(
    { scanId: "scan", scannedAt: 0, card: scanned, sessionFoilType: null, fallbackFoilTypes: [] },
    context,
  ).decision.bin?.binNumber;
}

test("copy counts merge saved names case-insensitively and follow tracked scans", () => {
  const counter = new CollectionCopyCounter({
    printings: [["a-1", 2]],
    names: [["Lightning Bolt", 2], ["lightning bolt ", 1]],
  });
  const bolt = card("a-1", "Lightning Bolt");
  assert.deepEqual(counter.countsFor(bolt), { printing: 2, name: 3 });
  counter.track("scan-1", bolt);
  assert.deepEqual(counter.countsFor(bolt), { printing: 3, name: 4 });
  assert.deepEqual(counter.countsWithNewCopy(bolt), { printing: 4, name: 5 });
  assert.deepEqual(counter.untrack(["scan-1", "unknown"]), [["scan-1", bolt]]);
  assert.deepEqual(counter.countsFor(bolt), { printing: 2, name: 3 });
  counter.remove("saved-scan", bolt);
  assert.deepEqual(counter.countsFor(bolt), { printing: 1, name: 2 });
  assert.deepEqual(counter.countsFor(card("b-1", "Shock")), { printing: 0, name: 0 });
});

test("fresh copy counts include imported cards and keep only scans still saving", () => {
  const counter = new CollectionCopyCounter({ printings: [], names: [] });
  const bolt = card("a-1", "Lightning Bolt");
  counter.track("saved-scan", bolt);
  counter.track("saving-scan", bolt);
  const fresh = counter.withFreshCounts(
    { printings: [["a-1", 5]], names: [["Lightning Bolt", 5]] },
    (scanId) => scanId === "saving-scan",
  );
  assert.deepEqual(fresh.countsFor(bolt), { printing: 6, name: 6 });
  fresh.untrack(["saving-scan", "saved-scan"]);
  assert.deepEqual(fresh.countsFor(bolt), { printing: 5, name: 5 });
});

test("copy counts reload after imports and adds, never after scan saves alone", () => {
  assert.equal(changesCollectionCopyCounts({ guid: "c-1", guids: ["c-1"] }, "c-1"), true);
  assert.equal(changesCollectionCopyCounts({ guid: "c-2", guids: ["c-2"] }, "c-1"), false);
  assert.equal(changesCollectionCopyCounts({ guid: "*" }, "c-1"), true);
  assert.equal(changesCollectionCopyCounts({}, "c-1"), true);
  assert.equal(changesCollectionCopyCounts({ guid: "c-1", onlyScanSaves: true }, "c-1"), false);
  assert.equal(changesCollectionCopyCounts(null, "c-1"), false);
});

test("copies in the collection count the scanned card, so at most 4 keeps exactly four", () => {
  const counter = new CollectionCopyCounter({ printings: [], names: [["Lightning Bolt", 2]] });
  const context = routingContext(counter);
  const bolt = card("a-1", "Lightning Bolt");
  assert.equal(routedBin(bolt, context), 1);
  counter.track("scan-3", bolt);
  assert.equal(routedBin(card("a-2", "Lightning Bolt"), context), 1);
  counter.track("scan-4", card("a-2", "Lightning Bolt"));
  assert.equal(routedBin(bolt, context), 2);
  assert.equal(routedBin(card("b-1", "Shock"), context), 1);
});

test("unknown copy counts never satisfy a copy rule", () => {
  assert.equal(routedBin(card("a-1", "Lightning Bolt"), routingContext(null)), 2);
});

test("a corrected card is already counted, so it is not counted twice", () => {
  const counter = new CollectionCopyCounter({ printings: [], names: [["Shock", 4]] });
  const context = {
    ...routingContext(counter),
    collectionCopies: (copy: object) => counter.countsFor(copy),
  };
  assert.equal(resolveCorrectedScanBin(toRuleCard(card("b-1", "Shock"), {}), 1, context).bin?.binNumber, 1);
  counter.track("scan-1", card("b-2", "Shock"));
  assert.equal(resolveCorrectedScanBin(toRuleCard(card("b-1", "Shock"), {}), 1, context).bin?.binNumber, 2);
});

test("copy rules are detected in nested groups of enabled bins only", () => {
  const nested: BinRuleGroup = {
    id: "outer",
    combinator: "or",
    conditions: [
      {
        id: "inner",
        combinator: "and",
        conditions: [
          { id: "copies", field: SCAN_RULE_COLLECTION_PRINTING_COPIES_FIELD, operator: "gte", value: 1 },
        ],
      },
    ],
  };
  assert.equal(usesCollectionCopyRules([{ rules: nested }]), true);
  assert.equal(usesCollectionCopyRules([{ rules: nested, isDisabled: true }]), false);
  assert.equal(usesCollectionCopyRules([{ rules: { id: "empty", combinator: "and", conditions: [] } }]), false);
});
