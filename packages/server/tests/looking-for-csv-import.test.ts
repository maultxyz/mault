import assert from "node:assert/strict";
import { test } from "node:test";
import {
  lookingForRowsWithMapping,
  parseCollectionCsv,
  parseLookingForImport,
} from "@magic-vault/shared";
import { languagePrintingKey } from "../src/lib/card-search/language-printing";
import { lookingForCsvMatches } from "../src/lib/looking-for-csv-import";

const { rows } = parseCollectionCsv(
  ["Name,Quantity,Language", "Bolt,4,English", "Bolt,1,English", "Bolt,1,German", "Shock,1,French", "Typo,2,"].join("\n"),
);
const cardIdByLine = new Map([
  [2, "bolt"],
  [3, "bolt"],
  [4, "bolt"],
  [5, "shock"],
]);
const languagePrintings = new Map([
  [languagePrintingKey({ cardId: "bolt", language: "de" }), { id: "bolt-de" }],
]);

test("a want list import adds each printing once and uses the row's language when it exists", () => {
  const matches = lookingForCsvMatches({ gameKey: "mtg", lang: "en", rows }, cardIdByLine, languagePrintings);
  assert.deepEqual(matches.refs, [
    { gameKey: "mtg", lang: "en", cardId: "bolt" },
    { gameKey: "mtg", lang: "de", cardId: "bolt-de" },
    { gameKey: "mtg", lang: "en", cardId: "shock" },
  ]);
});

test("rows without a card are reported with their line", () => {
  const matches = lookingForCsvMatches({ gameKey: "mtg", lang: "en", rows }, cardIdByLine, languagePrintings);
  assert.equal(matches.unmatchedRowCount, 1);
  assert.deepEqual(matches.unmatchedRows, [
    { lineNumber: 6, name: "Typo", setCode: null, collectorNumber: null, quantity: 2 },
  ]);
});

test("a typed list is read as cards even when names have commas", () => {
  const typed = parseLookingForImport("1 Jace, Vryn's Prodigy\n4x Lightning Bolt (LEA) 161\nSol Ring");
  assert.equal(typed.kind, "list");
  assert.deepEqual(
    typed.rows.map((row) => [row.name, row.setCode?.toLowerCase() ?? null, row.collectorNumber]),
    [
      ["Jace, Vryn's Prodigy", null, null],
      ["Lightning Bolt", "lea", "161"],
      ["Sol Ring", null, null],
    ],
  );
  assert.equal(parseLookingForImport("Jace, Vryn's Prodigy\nSol Ring").kind, "list");
  assert.equal(parseLookingForImport("  ").kind, "empty");
});

test("a pasted CSV is read as a table, with or without a known name column", () => {
  const known = parseLookingForImport("sep=,\nName,Set code\nSol Ring,LEA");
  assert.equal(known.kind, "csv");
  assert.equal(known.rows[0].name, "Sol Ring");
  const unknown = parseLookingForImport("Karte,Edition\nSol Ring,LEA");
  assert.equal(unknown.kind, "csv");
  assert.equal(unknown.hasNameColumn, false);
});

test("matched columns decide the name while the file's card ID is kept", () => {
  const parsed = parseLookingForImport("Name,Karte,Scryfall ID\nx,Sol Ring,abc");
  const mapped = lookingForRowsWithMapping(
    [["x", "Sol Ring", "abc"]],
    { type: "inventory", columns: { name: 1 }, composition: "single", singleOrderName: null },
    parsed.rows,
  );
  assert.deepEqual([mapped[0].name, mapped[0].catalogId, mapped[0].lineNumber], ["Sol Ring", "abc", 2]);
});
