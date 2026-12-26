import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CONTROL_CARD_DEFAULT_VALUES,
  CONTROL_CARD_NOT_FOIL,
  controlCardSchema,
  encodeScannerControlCode,
  hasScannerControlChanges,
  listScannerControlActions,
  parseScannerControlCode,
  pickControlCardIllustration,
  toScannerControlCommand,
  type ScannerControlCommand,
  type ScannerControlCommandNames,
} from "@magic-vault/shared";

const names: ScannerControlCommandNames = {
  collectionName: () => "Trade Binder",
  presetName: () => "Commander Staples",
  setName: (setCode) => setCode.toUpperCase(),
  conditionName: (condition) => condition,
};

function pick(command: ScannerControlCommand, label = "") {
  return pickControlCardIllustration(command, listScannerControlActions(command, names), label, (key, values) =>
    values && Object.keys(values).length > 0 ? `${key}:${Object.values(values).join(",")}` : key,
  );
}

test("a single fixed action uses its matching artwork", () => {
  assert.deepEqual(pick({ condition: "LP" }), {
    kind: "artwork",
    imagePath: "/control-cards/lightly-played-ruins.webp",
  });
  assert.deepEqual(pick({ forcedFoilType: null }), { kind: "artwork", imagePath: "/control-cards/not-foil.webp" });
});

test("collection and preset cards get their rules text on a blank frame", () => {
  assert.deepEqual(pick({ collectionGuid: "collection-a", presetGuid: "preset-a" }), {
    kind: "frame",
    imagePath: "/control-cards/blank-blue.webp",
    text: {
      name: "illustrated.names.collection:Trade Binder",
      typeLine: "illustrated.typeLines.sorcery",
      rulesParagraphs: ["illustrated.rules.collection:Trade Binder", "illustrated.rules.preset:Commander Staples"],
    },
  });
});

test("a fixed action combined with another falls back to a frame with the label as its name", () => {
  const illustration = pick({ condition: "NM", pauseScanner: true }, "Bulk NM");
  assert.equal(illustration.kind, "frame");
  if (illustration.kind !== "frame") return;
  assert.equal(illustration.text.name, "Bulk NM");
  assert.equal(illustration.text.rulesParagraphs.length, 2);
});

test("an untouched form changes nothing, and a filled one survives its QR code", () => {
  assert.equal(hasScannerControlChanges(toScannerControlCommand(CONTROL_CARD_DEFAULT_VALUES)), false);
  const command = toScannerControlCommand(
    controlCardSchema.parse({
      ...CONTROL_CARD_DEFAULT_VALUES,
      forcedFoilType: CONTROL_CARD_NOT_FOIL,
      autoFeed: "off",
      condition: "LP",
      endBatch: true,
    }),
  );
  assert.equal(command.forcedFoilType, null);
  assert.equal(command.autoFeed, false);
  assert.equal(command.allowDuplicates, undefined);
  const parsed = parseScannerControlCode(encodeScannerControlCode(command));
  assert.equal(parsed?.condition, "LP");
  assert.equal(parsed?.endBatch, true);
});
