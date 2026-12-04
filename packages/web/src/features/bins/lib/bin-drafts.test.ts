import {
  applyBinDrafts,
  binFormValuesFromConfig,
  binFormValuesMatch,
} from "@/features/bins/lib/bin-drafts";
import {
  buildFieldDefinition,
  previewBinDestinations,
  toRuleCard,
  type BinConfig,
} from "@magic-vault/shared";
import { expect, test } from "vitest";

const rarity = buildFieldDefinition({
  field: "rarity",
  label: "Rarity",
  type: "enum",
  path: "rarity",
  options: [
    { value: "rare", label: "Rare" },
    { value: "mythic", label: "Mythic" },
  ],
});

const configs: BinConfig[] = [
  {
    guid: "a",
    binNumber: 1,
    rules: {
      id: "root",
      combinator: "and",
      conditions: [{ id: "c", field: "rarity", operator: "in", value: ["rare"] }],
    },
  },
  { guid: "b", binNumber: 2, isCatchAll: true, rules: { id: "r2", combinator: "and", conditions: [] } },
];

test("a drafted rule change moves preview cards", () => {
  const baseline = binFormValuesFromConfig(configs[0]);
  const draft = {
    ...baseline,
    rules: {
      id: "root",
      combinator: "and" as const,
      conditions: [{ id: "c", field: "rarity", operator: "in" as const, value: ["mythic"] }],
    },
  };
  expect(binFormValuesMatch(draft, baseline)).toBe(false);
  const drafted = applyBinDrafts(configs, { 1: draft });
  const cards = [toRuleCard({ name: "A", rarity: "mythic" }, { isFoil: false })];
  const input = { binSet: null, fieldDefinitions: [rarity] };
  expect(previewBinDestinations(cards, { ...input, configs })).toEqual([2]);
  expect(previewBinDestinations(cards, { ...input, configs: drafted })).toEqual([1]);
});
