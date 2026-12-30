import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildExportCsv,
  powertoolsAdapter,
  type ExportContext,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";

const context: ExportContext = { isMtg: false, fieldDefinitions: [], gameKey: "pokemon" };
const SOURCE_ID = 275780;
const LINKED_ID = 275980;

const variant = (type: string, cardmarket?: number, extra = {}) => ({
  type,
  size: "standard",
  thirdParty: { cardmarket },
  ...extra,
});

const kyogre = (raw: object) =>
  ({
    id: "ex4-3",
    name: "Team Aqua's Kyogre",
    set: "ex4",
    setName: "Team Magma vs Team Aqua",
    collectorNumber: "3",
    raw,
  }) as unknown as PlayingCardWithDistance;

function exportedRow(raw: object, copy: { isFoil?: boolean; foilType?: string; stamp?: string } = {}) {
  const csv = buildExportCsv(
    powertoolsAdapter,
    [{ card: kyogre(raw), isFoil: false, condition: "NM", language: "en", ...copy }],
    context,
    true,
  );
  const [header, row] = csv.split("\n").map((line) => line.split(","));
  return Object.fromEntries(header.map((name, index) => [name, row[index]]));
}

const raw = {
  tcgtrackingCardmarketId: LINKED_ID,
  pricing: { cardmarket: { idProduct: SOURCE_ID } },
  variants: { firstEdition: true },
  variants_detailed: [
    variant("reverse", 4, { foil: "pokeball" }),
    variant("normal", SOURCE_ID),
    variant("reverse", SOURCE_ID),
    variant("normal", undefined, { stamp: ["1st-edition"] }),
    variant("normal", 5, { stamp: ["pre-release"] }),
    variant("normal", undefined, { stamp: ["staff"] }),
  ],
};

test("powertools export: uses the corrected product, never the source's own ID", () => {
  assert.equal(exportedRow(raw).cardmarketId, String(LINKED_ID));
  assert.equal(
    exportedRow(raw, { isFoil: true, foilType: "Reverse Holo" }).cardmarketId,
    String(LINKED_ID),
  );
});

test("powertools export: patterned finishes and stamps use their own product or none", () => {
  const idOf = (copy: Parameters<typeof exportedRow>[1]) => exportedRow(raw, copy).cardmarketId;
  assert.equal(idOf({ isFoil: true, foilType: "Reverse Holo (Poké Ball)" }), "4");
  assert.equal(idOf({ isFoil: true, foilType: "Reverse Holo (Master Ball)" }), "");
  assert.equal(idOf({ stamp: "Prerelease" }), "5");
  assert.equal(idOf({ stamp: "Staff" }), "");
});

test("powertools export: only 1st Edition copies are marked as first edition", () => {
  assert.equal(exportedRow(raw).isFirstEd, "");
  const firstEdition = exportedRow(raw, { stamp: "1st Edition" });
  assert.equal(firstEdition.isFirstEd, "true");
  assert.equal(firstEdition.cardmarketId, String(LINKED_ID));
});

test("powertools export: a refused product stays blank, a TCGplayer-only card keeps its own", () => {
  assert.equal(exportedRow({ ...raw, tcgtrackingCardmarketId: 0 }).cardmarketId, "");
  assert.equal(exportedRow({ product: { cardmarket_id: 864441 } }).cardmarketId, "864441");
});

test("tcg powertools pokemon export: writes Cardmarket grades only while Cardmarket conditions are on", () => {
  const copy = { card: kyogre(raw), isFoil: false, condition: "MP" as const, cardmarketCondition: "LP" as const, language: "en" };
  const rowWith = (ctx: typeof context) => {
    const [header, row] = buildExportCsv(powertoolsAdapter, [copy], ctx, true)
      .split("\n")
      .map((line) => line.split(","));
    return row[header.indexOf("condition")];
  };
  assert.equal(rowWith(context), "MP");
  assert.equal(rowWith({ ...context, writesCardmarketConditions: true }), "LP");
});
