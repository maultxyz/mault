import assert from "node:assert/strict";
import { test } from "node:test";
import type { PlayingCardWithDistance } from "@magic-vault/shared";
import type { StockRemovalCopy } from "../src/lib/interfaces/marketplace-sync";
import { manapoolListingKey, planManapoolRemovals } from "../src/lib/manapool/listings";
import { groupStockRemovals } from "../src/lib/marketplace-sync/stock-removals";

const SCRYFALL_ID = "c4643512-6071-45c4-bffc-8feec5bb094f";

function removal(
  removalId: string,
  overrides: Partial<StockRemovalCopy["copy"]> = {},
  reason: StockRemovalCopy["reason"] = "held",
): StockRemovalCopy {
  return {
    removalId,
    gameKey: "mtg",
    reason,
    queuedAt: "2026-12-13T10:00:00.000Z",
    copy: {
      scanId: removalId,
      condition: "NM",
      isFoil: false,
      card: {
        id: SCRYFALL_ID,
        name: "Lightning Bolt",
        lang: "en",
        set: "lea",
        setName: "Limited Edition Alpha",
        collectorNumber: "161",
        tcgplayerId: "4841",
      } as PlayingCardWithDistance,
      ...overrides,
    },
  };
}

test("groups queued copies of one card, condition and finish into one removal", () => {
  const groups = groupStockRemovals("tcgplayer", [
    removal("a"),
    removal("b", {}, "removed"),
    removal("c", { condition: "LP" }),
    removal("d", { isFoil: true }),
  ]);
  assert.equal(groups.length, 3);
  const nearMint = groups.find((group) => group.condition === "NM" && !group.isFoil);
  assert.deepEqual(nearMint?.removalIds, ["a", "b"]);
  assert.equal(nearMint?.quantity, 2);
  assert.equal(nearMint?.reason, "removed");
  assert.equal(nearMint?.tcgplayerProductId, "4841");
  assert.equal(nearMint?.sellerListingUrl?.endsWith("4841"), true);
});

test("lowers Mana Pool quantities by the queued copies and skips listings already gone", () => {
  const key = manapoolListingKey("tcgplayer_id", "4841", "EN", "NF", "NM");
  const plan = planManapoolRemovals(
    [removal("a").copy, removal("b").copy, removal("c", { condition: "LP" }).copy],
    new Map([[key, 5]]),
  );
  assert.equal(plan.changes.length, 1);
  assert.deepEqual(plan.changes[0].cardIds, ["a", "b"]);
  assert.equal(plan.changes[0].item.quantity, 3);
  assert.deepEqual(plan.alreadyGoneCardIds, ["c"]);
});
