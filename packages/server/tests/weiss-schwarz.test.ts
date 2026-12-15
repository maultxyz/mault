import assert from "node:assert/strict";
import { test } from "node:test";
import {
  normalizeWeissSchwarzCard,
  weissSchwarzCardName,
  weissSchwarzCollectorNumber,
  weissSchwarzRarity,
  weissSchwarzSetCode,
} from "../src/lib/adapters/weiss-schwarz/search";
import { WEISS_SCHWARZ_RARE_PRINTING_NAME_PATTERN } from "../src/lib/constants/card-search";
import type { TcgtrackingCatalogEntry } from "../src/lib/interfaces/tcgtracking";

function entry(
  name: string,
  number: string | null = "FZ/S17-E001 RR",
  setAbbreviation: string | null = "FZ/S17",
  ext: Record<string, unknown> | null = null,
  rarity: string | null = "Double Rare",
): TcgtrackingCatalogEntry {
  return {
    product: {
      id: 106841,
      name,
      number,
      rarity,
      ext_data: ext,
      image_url: null,
    },
    set: { id: 1630, name: "Fate/Zero", abbreviation: setAbbreviation },
  };
}

test("Weiss Schwarz names drop rarity, art, finish and event tags but keep character forms", () => {
  const cases: [string, string][] = [
    ["King of Ideals, Saber (SP)", "King of Ideals, Saber"],
    ["Kiritsugu - Belief in Justice (RRR)", "Kiritsugu - Belief in Justice"],
    ["Fairest Fleur, Grass Wonder (OFR)", "Fairest Fleur, Grass Wonder"],
    ["Anti-Titan Device \"Snap Blade\" (A)", "Anti-Titan Device \"Snap Blade\""],
    ["We Are A Single Light (a) (Green) (SP)", "We Are A Single Light"],
    ["Please! Cinderella (Yellow) (A)", "Please! Cinderella"],
    ["P5 Protagonist (Joker): Rebelling Against an Unjust Game (SR***) (A)", "P5 Protagonist (Joker): Rebelling Against an Unjust Game"],
    ["\"Faith in Comrades\" Yunyun (SP) (Gold Stamp)", "\"Faith in Comrades\" Yunyun"],
    ["Beautiful Princess, Nabe (SP) (Gold Signature)", "Beautiful Princess, Nabe"],
    ["Asuna's Quiet Time (Parallel Foil)", "Asuna's Quiet Time"],
    ["Prefect Team (Summer Fest 2025)", "Prefect Team"],
    ["Batman: Back in Time (Anime Expo 2019)", "Batman: Back in Time"],
    ["Highest Stage (57b) (RRR)", "Highest Stage"],
    ["\"Treasured Things\" u's (a RRR)", "\"Treasured Things\" u's"],
    ["Swept Along, Rimuru (SSP+)", "Swept Along, Rimuru"],
    ["Ichinose Asuna (Bunny) (SP)", "Ichinose Asuna (Bunny)"],
    ["Onikata Kayoko (New Year)", "Onikata Kayoko (New Year)"],
    ["Kagamine Rin \"Original\"(F 2nd) (XR)", "Kagamine Rin \"Original\"(F 2nd)"],
    ["Shinkawasaki(TBA), Momoka (GBCR)", "Shinkawasaki(TBA), Momoka"],
    ["Celestial Spirit of the Zodiac Gates (Leo)", "Celestial Spirit of the Zodiac Gates (Leo)"],
    ["Going First (Shakugan no Shana)", "Going First (Shakugan no Shana)"],
  ];
  for (const [productName, cardName] of cases) {
    assert.equal(weissSchwarzCardName(entry(productName)), cardName);
  }
});

test("Weiss Schwarz collector numbers drop the printed rarity and reject placeholders", () => {
  assert.equal(weissSchwarzCollectorNumber(entry("x", "FZ/S17-E001 RR")), "FZ/S17-E001");
  assert.equal(weissSchwarzCollectorNumber(entry("x", "UMA/W106-E001OFR")), "UMA/W106-E001OFR");
  assert.equal(weissSchwarzCollectorNumber(entry("x", "SS/BCS2425-04 PR PR")), "SS/BCS2425-04");
  assert.equal(weissSchwarzCollectorNumber(entry("x", "AB//W31-E122")), "AB/W31-E122");
  assert.equal(weissSchwarzCollectorNumber(entry("x", "0")), "");
  assert.equal(weissSchwarzCollectorNumber(entry("x", null)), "");
});

test("Weiss Schwarz set codes are the printed code before the card number", () => {
  assert.equal(weissSchwarzSetCode(entry("x", "FZ/S17-E001 RR")), "FZ/S17");
  assert.equal(weissSchwarzSetCode(entry("x", "BD/EN-W03-E001")), "BD/EN-W03");
  assert.equal(weissSchwarzSetCode(entry("x", "LRC-WE47-E01LRP")), "LRC-WE47");
  assert.equal(weissSchwarzSetCode(entry("x", "MDE/SE45E01 N")), "MDE/SE45");
  assert.equal(weissSchwarzSetCode(entry("x", "AB/W11-E107 PR", "PR")), "AB/W11");
  assert.equal(weissSchwarzSetCode(entry("Going First (Oreimo)", null, "DAL/")), "DAL");
  assert.equal(weissSchwarzSetCode(entry("Going First (Oreimo)", null, null)), "1630");
});

test("Weiss Schwarz abbreviated rarities expand to TCGplayer's long names", () => {
  assert.equal(weissSchwarzRarity("RR"), "Double Rare");
  assert.equal(weissSchwarzRarity("CC"), "Climax Common");
  assert.equal(weissSchwarzRarity("Super Rare 1-Star"), "Super Rare 1-Star");
  assert.equal(weissSchwarzRarity("JJR"), "JJR");
  assert.equal(weissSchwarzRarity(null), "");
});

test("Weiss Schwarz cards normalize every TCGTracking ext data shape", () => {
  const card = normalizeWeissSchwarzCard(
    entry("\"Beyond the Walls\" Eren", "AOT/S35-E001 RR", "AOT/S35", {
      Level: "0",
      Cost: "0",
      Soul: "1",
      CardType: "Character",
      Trait: "Corps",
      "Trait 2": "Weapon",
      Color: "Yellow",
      Power: "1000",
      CardText: "[CONT] First line. \r\n<br>[ACT] Second line.",
    }),
    "102594",
    "en",
  );
  assert.equal(card.name, "\"Beyond the Walls\" Eren");
  assert.equal(card.set, "AOT/S35");
  assert.equal(card.collectorNumber, "AOT/S35-E001");
  assert.equal(card.rarity, "Double Rare");
  assert.equal(card.typeLine, "Character | Corps / Weapon");
  assert.equal(card.text, "[CONT] First line.\n[ACT] Second line.");
  assert.equal(card.power, "1000");
  assert.equal(card.cmc, 0);
  assert.deepEqual(card.colorIdentity, ["Yellow"]);
  assert.equal(card.tcgplayerId, "106841");

  const lowercase = normalizeWeissSchwarzCard(
    entry("A Moment of Peace, Shiroko (Foil)", "BAV/W129-PE02S", "PR", {
      description: "[AUTO] Text.",
      color: ["Blue"],
      cardType: ["Character"],
      level: "3",
      power: "9500",
      trait1: "Kivotos",
      trait2: "Foreclosure Task Force",
    }),
    "736744",
    "en",
  );
  assert.equal(lowercase.name, "A Moment of Peace, Shiroko");
  assert.equal(lowercase.typeLine, "Character | Kivotos / Foreclosure Task Force");
  assert.deepEqual(lowercase.colorIdentity, ["Blue"]);
  assert.equal(lowercase.cmc, 3);

  const combinedTraits = normalizeWeissSchwarzCard(
    entry("\"Limitless Happiness\" Hagumi Kitazawa", "BD/WE49-E01", "BD/", {
      "Card Type": "Character",
      "Trait / Trait 2": "Anniversary / Music",
      Description: "[AUTO] Text.",
    }),
    "1",
    "en",
  );
  assert.equal(combinedTraits.typeLine, "Character | Anniversary / Music");
  assert.deepEqual(combinedTraits.colorIdentity, []);
  assert.equal(combinedTraits.cmc, undefined);
});

test("Weiss Schwarz rare printings are parallels, finishes and promos, never base rarities or art letters", () => {
  const rarePrinting = new RegExp(WEISS_SCHWARZ_RARE_PRINTING_NAME_PATTERN);
  for (const name of [
    "Puppet of Einzbern, Irisviel",
    "Anti-Titan Device \"Snap Blade\" (A)",
    "Please! Cinderella (Yellow) (A)",
    "Ichinose Asuna (Bunny)",
    "Shinkawasaki(TBA), Momoka",
    "Highest Stage (57b)",
    "Opening Act (TD)",
  ]) {
    assert.equal(rarePrinting.test(name), false, name);
  }
  for (const name of [
    "King of Ideals, Saber (SP)",
    "Heart-Pounding Cooking, Shion (SR)",
    "Kiritsugu - Belief in Justice (RRR)",
    "Swept Along, Rimuru (SSP+)",
    "P5 Protagonist (Joker): Rebelling Against an Unjust Game (SR***) (A)",
    "\"Maid Outfit\" u's (a) (uR)",
    "\"Treasured Things\" u's (a RRR)",
    "Asuna's Quiet Time (Parallel Foil)",
    "A Summer Love (PR Foil)",
    "\"Faith in Comrades\" Yunyun (SP) (Gold Stamp)",
    "Ephemeral Existence, Mai Sakurajima (Alternate Art Promo)",
    "Prefect Team (Summer Fest 2025)",
  ]) {
    assert.equal(rarePrinting.test(name), true, name);
  }
});
