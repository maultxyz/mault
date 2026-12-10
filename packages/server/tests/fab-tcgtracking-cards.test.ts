import assert from "node:assert/strict";
import { test } from "node:test";
import { fabAdapter } from "../src/lib/adapters/fab/search";
import { fabProductFinishKey } from "../src/lib/adapters/fab/stored-printing-keys";
import {
  buildFabSyncCards,
  fabProductFinishes,
  fabProductName,
} from "../src/lib/adapters/fab/tcgtracking-cards";
import type { FabStoredPrintingIds, FleshcubeCard } from "../src/lib/interfaces/fleshcube";
import type { TcgtrackingCatalogEntry, TcgtrackingSku } from "../src/lib/interfaces/tcgtracking";

const MONARCH = { id: 2775, name: "Monarch", abbreviation: "MON" };

function entry(id: number, name: string, number: string, ext: Record<string, unknown> = {}): TcgtrackingCatalogEntry {
  return {
    product: { id, name, number, rarity: "Rare", ext_data: ext, image_url: null },
    set: MONARCH,
  };
}

function skus(...variants: string[]): TcgtrackingSku[] {
  return variants.map((variant, index) => ({
    skuId: String(index),
    condition: "NM",
    variant,
    language: "EN",
    marketPrice: null,
    listingCount: null,
  }));
}

function noStoredPrintings(): FabStoredPrintingIds {
  return { byProductFinish: new Map(), productIdByPrintingId: new Map() };
}

test("product names lose their color, finish, art and promo number tags", () => {
  assert.deepEqual(fabProductName("Herald of Triumph (Red)"), {
    name: "Herald of Triumph",
    color: "Red",
    artVariations: [],
  });
  assert.deepEqual(fabProductName("Virulent Cascade (Red) (Extended Art)"), {
    name: "Virulent Cascade",
    color: "Red",
    artVariations: ["EA"],
  });
  assert.deepEqual(fabProductName("Harvest Season (Red) - LGS367"), {
    name: "Harvest Season",
    color: "Red",
    artVariations: [],
  });
  assert.deepEqual(fabProductName("Will of Arcana (Cold Foil)"), {
    name: "Will of Arcana",
    color: null,
    artVariations: [],
  });
});

test("TCGplayer SKU variants become Fleshcube editions and foilings", () => {
  assert.deepEqual(
    fabProductFinishes(skus("1st Edition Normal", "1st Edition Normal", "Unlimited Edition Rainbow Foil", "Cold Foil")),
    [
      { edition: "F", foiling: "S", tcgplayerSubType: "1st Edition Normal" },
      { edition: "U", foiling: "R", tcgplayerSubType: "Unlimited Edition Rainbow Foil" },
      { edition: "N", foiling: "C", tcgplayerSubType: "Cold Foil" },
    ],
  );
  assert.deepEqual(fabProductFinishes(undefined), [
    { edition: "N", foiling: "S", tcgplayerSubType: "Normal" },
  ]);
});

test("products of one card share one Fleshcube-shaped card and normalize like before", () => {
  const ext = { "Pitch Value": "1", CardType: "Action", CardSubType: "Attack", Class: "Illusionist", Talent: "Light", Cost: "2", Power: "5", "Defense Value": "3", Description: "<strong>Go</strong> again" };
  const cards = buildFabSyncCards(
    [
      entry(237695, "Herald of Triumph (Red)", "MON008", ext),
      entry(237696, "Herald of Triumph (Red) (Extended Art)", "MON008"),
    ],
    new Map([
      [237695, skus("1st Edition Normal", "Unlimited Edition Rainbow Foil")],
      [237696, skus("1st Edition Rainbow Foil")],
    ]),
    noStoredPrintings(),
  );
  assert.deepEqual(cards.map((card) => card.id), ["237695-FS", "237695-UR", "237696-FR"]);
  const data = JSON.parse(cards[0].data) as FleshcubeCard;
  assert.equal(data.uniqueId, "herald-of-triumph-red");
  assert.equal(data.cardPrintings.length, 3);

  const normalized = fabAdapter.normalizeStored(JSON.parse(cards[1].data), cards[1].id, "en");
  assert.equal(normalized?.name, "Herald of Triumph");
  assert.equal(normalized?.set, "MON");
  assert.equal(normalized?.collectorNumber, "MON008");
  assert.equal(normalized?.rarity, "r");
  assert.equal(normalized?.typeLine, "Light Illusionist Action - Attack");
  assert.equal(normalized?.text, "Go again");
  assert.equal(normalized?.tcgplayerId, "237695");
  assert.equal(normalized?.foilOnlyFoilType, "Rainbow Foil");
  assert.deepEqual(fabAdapter.tcgplayer?.subTypes(normalized!), {
    price: ["Unlimited Edition Rainbow Foil", "Rainbow Foil"],
    priceFoil: ["Unlimited Edition Rainbow Foil", "Rainbow Foil"],
  });
});

test("printings already stored from Fleshcube keep their ids, editions and card id", () => {
  const stored = noStoredPrintings();
  stored.byProductFinish.set(fabProductFinishKey(237695, "1st Edition Normal"), {
    printingId: "old-printing",
    cardUniqueId: "old-card",
    edition: "A",
    foiling: "S",
  });
  const cards = buildFabSyncCards(
    [entry(237695, "Herald of Triumph (Red)", "MON008")],
    new Map([[237695, skus("1st Edition Normal", "Unlimited Edition Normal")]]),
    stored,
  );
  assert.deepEqual(cards.map((card) => card.id), ["old-printing", "237695-US"]);
  const data = JSON.parse(cards[0].data) as FleshcubeCard;
  assert.equal(data.uniqueId, "old-card");
  assert.equal(data.cardPrintings[0].edition, "A");
});

test("products without a printed number are not cards", () => {
  const artCard = entry(580839, "Rosetta Set Art Card", "");
  assert.deepEqual(buildFabSyncCards([artCard], new Map(), noStoredPrintings()), []);
});
