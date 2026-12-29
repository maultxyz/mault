import assert from "node:assert/strict";
import { test } from "node:test";
import type { MatchedScanDiagnostics } from "@magic-vault/shared";
import { foilMapDataUrl, resolveFoilMapImageUrl, withStoredFoilMap } from "../src/lib/scan-foil-map";
import { foilMapKeyOf, foilMapKeysOf } from "../src/lib/scan-images";

const MAP = "data:image/jpeg;base64,AAAA";
const PHOTO = "data:image/jpeg;base64,BBBB";
const PHOTO_KEY = "orgs/o/collections/c/cards/0d9c2f0e-6f3b-4b43-9a53-0b8a4e1f7a11.jpg";
const MAP_KEY = PHOTO_KEY.replace(".jpg", "-foil-map.jpg");
const NONE = { key: null, dataUrl: null };

function diagnosticsWith(measurement: object): MatchedScanDiagnostics {
  return {
    foilDetection: {
      method: "colorShift",
      isFoilDetected: true,
      colorShiftMeasurement: { meanColorShift: 0.05, ...measurement },
    },
  } as unknown as MatchedScanDiagnostics;
}

const measurementOf = (diagnostics: MatchedScanDiagnostics | null | undefined) =>
  diagnostics?.foilDetection?.colorShiftMeasurement;

test("only card photos have a foil map key", () => {
  assert.equal(foilMapKeyOf(PHOTO_KEY), MAP_KEY);
  assert.equal(foilMapKeyOf(MAP_KEY), null);
  assert.deepEqual(
    foilMapKeysOf([PHOTO_KEY, PHOTO_KEY.replace(".jpg", "-back.jpg"), PHOTO_KEY.replace("/cards/", "/unmatched/"), null]),
    [MAP_KEY],
  );
});

test("a map in object storage leaves only a marker in the diagnostics", () => {
  const stored = withStoredFoilMap(
    diagnosticsWith({ mapImageUrl: MAP }),
    { key: PHOTO_KEY, dataUrl: null },
    { key: MAP_KEY, dataUrl: null },
  );
  assert.deepEqual(measurementOf(stored), { meanColorShift: 0.05, hasStoredMapImage: true });
});

test("without object storage the map stays in the row and is served from it", async () => {
  const stored = withStoredFoilMap(
    diagnosticsWith({ mapImageUrl: MAP }),
    { key: null, dataUrl: PHOTO },
    { key: null, dataUrl: MAP },
  );
  assert.equal(measurementOf(stored)?.mapImageUrl, MAP);
  const row = { diagnostics: stored, capturedImageKey: null, capturedImageDataUrl: PHOTO };
  assert.equal(await resolveFoilMapImageUrl(row), MAP);
  assert.equal(await resolveFoilMapImageUrl({ ...row, capturedImageDataUrl: null }), undefined);
});

test("a map without a scan photo, and a marker sent by a client, are dropped", () => {
  const claimed = diagnosticsWith({ mapImageUrl: MAP, hasStoredMapImage: true });
  assert.deepEqual(measurementOf(withStoredFoilMap(claimed, NONE, { key: MAP_KEY, dataUrl: null })), {
    meanColorShift: 0.05,
  });
});

test("only embedded JPEGs are accepted as a map", () => {
  assert.equal(foilMapDataUrl(diagnosticsWith({ mapImageUrl: MAP })), MAP);
  assert.equal(foilMapDataUrl(diagnosticsWith({ mapImageUrl: "https://example.com/map.jpg" })), null);
  assert.equal(foilMapDataUrl(null), null);
});
