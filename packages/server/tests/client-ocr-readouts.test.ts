import assert from "node:assert/strict";
import { test } from "node:test";
import {
  OCR_READOUTS_FORM_FIELD,
  OCR_READOUTS_GAME_KEY_FORM_FIELD,
  OCR_READOUT_TEXT_MAX_LENGTH,
} from "@magic-vault/shared";
import { parseClientOcrReadouts } from "../src/routes/card/shared";

const readouts = {
  primary: { name: "Lightning Bolt", setLine: "M10 EN", number: "146", language: "EN" },
  fallback: { name: "", setLine: "", number: "", language: "" },
  regions: [
    { field: "name", fallback: false, anchored: true, box: { x0: 0.05, y0: 0.04, x1: 0.7, y1: 0.1 } },
  ],
};

function body(value: unknown, gameKey = "mtg"): Record<string, unknown> {
  return {
    [OCR_READOUTS_FORM_FIELD]: typeof value === "string" ? value : JSON.stringify(value),
    [OCR_READOUTS_GAME_KEY_FORM_FIELD]: gameKey,
  };
}

test("accepts readouts read for the resolved game", () => {
  assert.deepEqual(parseClientOcrReadouts(body(readouts), "mtg"), readouts);
});

test("ignores readouts read for another game", () => {
  assert.equal(parseClientOcrReadouts(body(readouts, "pokemon"), "mtg"), null);
});

test("ignores requests from clients that read no text", () => {
  assert.equal(parseClientOcrReadouts({}, "mtg"), null);
});

test("ignores malformed readouts", () => {
  assert.equal(parseClientOcrReadouts(body("{not json"), "mtg"), null);
  assert.equal(
    parseClientOcrReadouts(body({ ...readouts, primary: { ...readouts.primary, extra: "x" } }), "mtg"),
    null,
  );
  assert.equal(
    parseClientOcrReadouts(
      body({ ...readouts, primary: { ...readouts.primary, name: "x".repeat(OCR_READOUT_TEXT_MAX_LENGTH + 1) } }),
      "mtg",
    ),
    null,
  );
  assert.equal(
    parseClientOcrReadouts(
      body({ ...readouts, regions: [{ ...readouts.regions[0], box: { x0: 0, y0: 0, x1: 2, y1: 1 } }] }),
      "mtg",
    ),
    null,
  );
});
