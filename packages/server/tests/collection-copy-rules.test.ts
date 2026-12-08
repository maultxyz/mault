import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CollectionCopyCounter,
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

const fewerThanFourByName: BinRuleGroup = {
  id: "keep",
  combinator: "and",
  conditions: [
    { id: "copies", field: SCAN_RULE_COLLECTION_NAME_COPIES_FIELD, operator: "lt", value: 4 },
  ],
};

const bins: BinConfig[] = [
  { guid: "keep", binNumber: 1, rules: fewerThanFourByName },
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
    collectionCopies: counter ? (copy) => counter.countsFor(copy) : undefined,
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
  assert.deepEqual(counter.otherCopiesOf(bolt), { printing: 2, name: 3 });
  assert.deepEqual(counter.untrack(["scan-1", "unknown"]), [["scan-1", bolt]]);
  assert.deepEqual(counter.countsFor(bolt), { printing: 2, name: 3 });
  counter.remove("saved-scan", bolt);
  assert.deepEqual(counter.countsFor(bolt), { printing: 1, name: 2 });
  assert.deepEqual(counter.countsFor(card("b-1", "Shock")), { printing: 0, name: 0 });
});

test("a rule on copies in the collection sends copies past the limit to the next bin", () => {
  const counter = new CollectionCopyCounter({ printings: [], names: [["Lightning Bolt", 2]] });
  const context = routingContext(counter);
  const bolt = card("a-1", "Lightning Bolt");
  assert.equal(routedBin(bolt, context), 1);
  counter.track("scan-1", bolt);
  assert.equal(routedBin(card("a-2", "Lightning Bolt"), context), 1);
  counter.track("scan-2", card("a-2", "Lightning Bolt"));
  assert.equal(routedBin(bolt, context), 2);
  assert.equal(routedBin(card("b-1", "Shock"), context), 1);
});

test("unknown copy counts never satisfy a copy rule", () => {
  assert.equal(routedBin(card("a-1", "Lightning Bolt"), routingContext(null)), 2);
});

test("corrected cards are routed by the copies the routing context reports", () => {
  const counter = new CollectionCopyCounter({ printings: [], names: [["Shock", 4]] });
  const context = {
    ...routingContext(counter),
    collectionCopies: (copy: object) => counter.otherCopiesOf(copy),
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
