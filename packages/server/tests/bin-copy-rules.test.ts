import assert from "node:assert/strict";
import { test } from "node:test";
import {
  REPACK_UNIQUE_BY_NAME,
  binCopiesField,
  offeredRuleFields,
  renameRuleFields,
  ruleFieldGroupMembers,
  resolveScanCard,
  rulesWithBinCopyLimit,
  toRuleCard,
  tracksBinCopies,
  withBinCopyLimitsAsRules,
  withBinCopyRuleFields,
  type BinConfig,
  type BinContentCard,
  type BinRuleGroup,
  type FieldMeta,
  type PlayingCardWithDistance,
  type ScanRoutingContext,
} from "@magic-vault/shared";

const fields: FieldMeta[] = [
  { field: "name", label: "Name", type: "text", path: "name" },
  { field: "set", label: "Set", type: "text", path: "set" },
];

const catchAll: BinConfig = {
  guid: "extras",
  binNumber: 2,
  isCatchAll: true,
  rules: { id: "extras", combinator: "and", conditions: [] },
};

function card(id: string, name: string, set = "lea"): PlayingCardWithDistance {
  return { id, name, set, distance: 0.1 } as PlayingCardWithDistance;
}

function keepBin(rules: BinRuleGroup, extra: Partial<BinConfig> = {}): BinConfig {
  return { guid: "keep", binNumber: 1, rules, ...extra };
}

function atMost(copiesBy: string, count: number): BinRuleGroup {
  return {
    id: "keep",
    combinator: "and",
    conditions: [{ id: "copies", field: binCopiesField(copiesBy), operator: "lte", value: count }],
  };
}

function sortCards(bins: BinConfig[], scanned: PlayingCardWithDistance[]): (number | undefined)[] {
  const binContents: BinContentCard[] = [];
  return scanned.map((copy, index) => {
    const context: ScanRoutingContext = {
      binSet: null,
      configs: bins,
      fieldDefinitions: fields,
      binContents,
      countCardsInBin: () => 0,
      isBinFull: () => false,
      binRoom: () => Infinity,
      createRuleId: () => "rule",
    };
    const binNumber = resolveScanCard(
      { scanId: `scan-${index}`, scannedAt: index, card: copy, sessionFoilType: null, fallbackFoilTypes: [] },
      context,
    ).decision.bin?.binNumber;
    if (binNumber != null) {
      binContents.push({ scanId: `scan-${index}`, binNumber, scannedAt: index, card: toRuleCard(copy, { isFoil: false }) } as BinContentCard);
    }
    return binNumber;
  });
}

test("copies in this bin count the scanned card, so at most 2 keeps two", () => {
  const bolts = [card("a-1", "Lightning Bolt"), card("a-2", "Lightning Bolt"), card("a-3", "Lightning Bolt")];
  assert.deepEqual(sortCards([keepBin(atMost(REPACK_UNIQUE_BY_NAME, 2)), catchAll], bolts), [1, 1, 2]);
});

test("copies in this bin can count by any card field", () => {
  const scanned = [card("a-1", "Bolt", "lea"), card("b-1", "Shock", "lea"), card("c-1", "Giant Growth", "leb")];
  assert.deepEqual(sortCards([keepBin(atMost("set", 1)), catchAll], scanned), [1, 2, 1]);
});

test("an old bin copy limit converted into a rule sorts the same way", () => {
  const anyCard: BinRuleGroup = {
    id: "any",
    combinator: "or",
    conditions: [{ id: "named", field: "name", operator: "is_not_null", value: "" }],
  };
  const scanned = [card("a-1", "Bolt"), card("a-1", "Bolt"), card("b-1", "Shock"), card("a-1", "Bolt"), card("b-1", "Shock")];
  const limited = sortCards([keepBin(anyCard, { maxCopies: 2, maxCopiesBy: REPACK_UNIQUE_BY_NAME }), catchAll], scanned);
  const converted = sortCards(
    [keepBin(rulesWithBinCopyLimit(anyCard, 2, REPACK_UNIQUE_BY_NAME, () => "limit")), catchAll],
    scanned,
  );
  assert.deepEqual(converted, limited);
  assert.deepEqual(converted, [1, 1, 1, 2, 1]);
});

test("bin copy rule fields are offered for printing, name and each card field", () => {
  const offered = withBinCopyRuleFields(fields).slice(fields.length).map((meta) => meta.field);
  assert.deepEqual(offered, [binCopiesField("$printing"), binCopiesField("$name"), binCopiesField("set")]);
});

test("renaming a card field renames the bin copy conditions that count by it", () => {
  const renamed = renameRuleFields(atMost("set", 1), { set: "setCode" });
  assert.equal((renamed.conditions[0] as { field: string }).field, binCopiesField("setCode"));
});

test("bins whose rules count copies in the bin need bin contents", () => {
  assert.equal(tracksBinCopies([keepBin(atMost("set", 1)), catchAll]), true);
  assert.equal(tracksBinCopies([keepBin(atMost("set", 1), { isDisabled: true }), catchAll]), false);
});

test("loading bins turns plain copy limits into rules but keeps overflow and catch-all bins as they are", () => {
  const anyCard: BinRuleGroup = {
    id: "any",
    combinator: "and",
    conditions: [{ id: "named", field: "name", operator: "is_not_null", value: "" }],
  };
  const plain = keepBin(anyCard, { maxCopies: 2, maxCopiesBy: REPACK_UNIQUE_BY_NAME });
  const overflowing: BinConfig = { guid: "full", binNumber: 3, rules: anyCard, maxCopies: 1, overflowBin: 4 };
  const overflowTarget: BinConfig = { guid: "spill", binNumber: 4, rules: anyCard, maxCopies: 1 };
  const [converted, keptOverflow, keptTarget, keptCatchAll] = withBinCopyLimitsAsRules([plain, overflowing, overflowTarget, catchAll]);
  assert.equal(converted.maxCopies, null);
  assert.deepEqual(converted.rules.conditions.at(-1), {
    id: "keep-copy-limit-0",
    field: binCopiesField(REPACK_UNIQUE_BY_NAME),
    operator: "lt",
    value: 3,
  });
  assert.deepEqual(withBinCopyLimitsAsRules([plain])[0], converted);
  assert.equal(keptOverflow, overflowing);
  assert.equal(keptTarget, overflowTarget);
  assert.equal(keptCatchAll, catchAll);
});

test("field pickers show copies in bin once and the second dropdown lists every way to count", () => {
  const ruleFields = withBinCopyRuleFields(fields);
  const offered = offeredRuleFields(ruleFields);
  const copies = offered.filter((meta) => meta.ruleFieldGroup);
  assert.deepEqual(copies.map((meta) => [meta.field, meta.label]), [[binCopiesField("$printing"), "Copies in bin"]]);
  assert.deepEqual(
    offeredRuleFields(ruleFields, binCopiesField("set")).filter((meta) => meta.ruleFieldGroup).map((meta) => meta.field),
    [binCopiesField("set")],
  );
  assert.deepEqual(
    ruleFieldGroupMembers(ruleFields, binCopiesField("set")).map((meta) => meta.ruleFieldGroup?.optionLabel),
    ["same printing", "same name", "same Set"],
  );
});
