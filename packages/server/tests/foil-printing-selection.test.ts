import assert from "node:assert/strict";
import { test } from "node:test";
import type { PlayingCard } from "@magic-vault/shared";
import { scryfallFoilPrintingVariants } from "../src/lib/adapters/scryfall/foil-printings";
import {
  cardsNeedingFoilPrinting,
  foilPrintingGroupKey,
  selectFoilPrintings,
} from "../src/lib/card-search/foil-printing-selection";
import type { FoilPrintingGroup } from "../src/lib/interfaces/foil-printings";

function printing(id: string, raw: Record<string, unknown>): PlayingCard {
  return { id, raw: { set: "40k", illustration_id: "art-1", ...raw } } as unknown as PlayingCard;
}

const regular = printing("regular", { finishes: ["nonfoil"] });
const traditional = printing("traditional", { finishes: ["nonfoil", "foil"] });
const firstSurge = printing("surge-1", { finishes: ["foil"], promo_types: ["surgefoil"] });
const secondSurge = printing("surge-2", { finishes: ["foil"], promo_types: ["surgefoil"] });
const otherArtSurge = printing("other-art", {
  illustration_id: "art-2",
  finishes: ["foil"],
  promo_types: ["surgefoil"],
});
const group: FoilPrintingGroup = { lang: "en", name: "Bolt", setCode: "40k" };

test("the first same-art printing of the finish wins, in stored order", () => {
  const [selection] = selectFoilPrintings(
    scryfallFoilPrintingVariants,
    [regular],
    "Surge",
    new Map([["regular", group]]),
    new Map([
      [
        foilPrintingGroupKey(group),
        [
          { cardId: "regular", card: regular },
          { cardId: "broken", card: null },
          { cardId: "other-art", card: otherArtSurge },
          { cardId: "traditional", card: traditional },
          { cardId: "surge-1", card: firstSurge },
          { cardId: "surge-2", card: secondSurge },
        ],
      ],
    ]),
  );
  assert.equal(selection?.printing.id, "surge-1");
  assert.equal(selection?.lang, "en");
});

test("cards already on the finish, without a catalog row or a match keep their printing", () => {
  const unknown = printing("unknown", { finishes: ["nonfoil"] });
  const lonely = printing("lonely", { finishes: ["nonfoil"] });
  const lonelyGroup: FoilPrintingGroup = { lang: "en", name: "Lonely", setCode: "40k" };
  const selections = selectFoilPrintings(
    scryfallFoilPrintingVariants,
    [firstSurge, unknown, lonely],
    "Surge",
    new Map([
      ["surge-1", group],
      ["lonely", lonelyGroup],
    ]),
    new Map([
      [foilPrintingGroupKey(group), [{ cardId: "surge-2", card: secondSurge }]],
      [foilPrintingGroupKey(lonelyGroup), [{ cardId: "other-art", card: otherArtSurge }]],
    ]),
  );
  assert.deepEqual(selections, [null, null, null]);
});

test("cards sharing a group each get the swap", () => {
  const copy = printing("regular-copy", { finishes: ["nonfoil"] });
  const selections = selectFoilPrintings(
    scryfallFoilPrintingVariants,
    [regular, copy],
    "Surge",
    new Map([
      ["regular", group],
      ["regular-copy", group],
    ]),
    new Map([[foilPrintingGroupKey(group), [{ cardId: "surge-1", card: firstSurge }]]]),
  );
  assert.deepEqual(
    selections.map((selection) => selection?.printing.id),
    ["surge-1", "surge-1"],
  );
});

test("only cards off the requested finish need a lookup", () => {
  assert.deepEqual(
    cardsNeedingFoilPrinting(scryfallFoilPrintingVariants, [regular, firstSurge], "Surge").map(
      (card) => card.id,
    ),
    ["regular"],
  );
});
