import assert from "node:assert/strict";
import { test } from "node:test";
import type { CardStatsAggregate } from "@magic-vault/shared";
import {
  cardStatsForConditionScaleAudience,
  cardsSummaryForConditionScaleAudience,
} from "../src/lib/condition-scale";
import { parsePublicCardsRequest } from "../src/lib/public-card-browse";

const statsWithCardmarketConditions: CardStatsAggregate = {
  totalCount: 2,
  uniqueCount: 1,
  totalValue: 0,
  priceableCount: 0,
  mostValuable: null,
  sets: [],
  rarities: [],
  colors: [],
  foilTypes: [],
  conditions: [{ key: "MP", count: 2 }],
  cardmarketConditions: [{ key: "GD", count: 1 }],
};

test("condition scale audience: flag off drops the Cardmarket stats breakdown", () => {
  const stats = cardStatsForConditionScaleAudience(statsWithCardmarketConditions, false);
  assert.equal("cardmarketConditions" in stats, false);
  assert.deepEqual(stats.conditions, [{ key: "MP", count: 2 }]);
  assert.ok(statsWithCardmarketConditions.cardmarketConditions);
});

test("condition scale audience: flag on keeps the Cardmarket stats breakdown", () => {
  const stats = cardStatsForConditionScaleAudience(statsWithCardmarketConditions, true);
  assert.deepEqual(stats.cardmarketConditions, [{ key: "GD", count: 1 }]);
});

test("condition scale audience: summaries drop the breakdown from all and filtered stats", () => {
  const summary = cardsSummaryForConditionScaleAudience(
    { all: statsWithCardmarketConditions, filtered: statsWithCardmarketConditions, isRefreshing: true },
    false,
  );
  assert.equal("cardmarketConditions" in summary.all, false);
  assert.equal("cardmarketConditions" in summary.filtered, false);
  assert.equal(summary.isRefreshing, true);
});

test("condition scale audience: public browse ignores conditionScale with the flag off", () => {
  assert.equal(parsePublicCardsRequest({ conditionScale: "cardmarket" }, true, false).conditionScale, "tcgplayer");
  assert.equal(parsePublicCardsRequest({ conditionScale: "cardmarket" }, true, true).conditionScale, "cardmarket");
});
