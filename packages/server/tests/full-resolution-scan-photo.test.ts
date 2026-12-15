import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FULL_RESOLUTION_SCAN_PHOTO_MAX_EDGE,
  fullResolutionScanPhoto,
  fullResolutionScanPhotoSize,
  savesFullResolutionScanPhotos,
  type CardContour,
  type RgbaImage,
} from "@magic-vault/shared";

function rectangle(left: number, top: number, width: number, height: number): CardContour {
  return {
    topLeft: { x: left, y: top },
    topRight: { x: left + width, y: top },
    bottomRight: { x: left + width, y: top + height },
    bottomLeft: { x: left, y: top + height },
  };
}

test("a full-resolution photo keeps the card's own size and shape", () => {
  assert.deepEqual(fullResolutionScanPhotoSize(rectangle(100, 50, 630, 880)), { width: 630, height: 880 });
});

test("a full-resolution photo is scaled down past the longest allowed edge", () => {
  const size = fullResolutionScanPhotoSize(rectangle(0, 0, 2500, 3500));
  assert.equal(size.height, FULL_RESOLUTION_SCAN_PHOTO_MAX_EDGE);
  assert.equal(size.width, Math.round(2500 * (FULL_RESOLUTION_SCAN_PHOTO_MAX_EDGE / 3500)));
});

test("a rotated card is turned upright in the full-resolution photo", () => {
  const source: RgbaImage = { width: 4, height: 4, data: new Uint8ClampedArray(64) };
  for (let y = 0; y < 2; y += 1) {
    for (let x = 0; x < 4; x += 1) source.data[(y * 4 + x) * 4] = 255;
  }
  const upright = fullResolutionScanPhoto(source, rectangle(0, 0, 4, 4), "upright");
  const rotated = fullResolutionScanPhoto(source, rectangle(0, 0, 4, 4), "rotated");
  assert.ok(upright.data[0] > rotated.data[0]);
  assert.ok(rotated.data[(rotated.height - 1) * rotated.width * 4] > upright.data[(upright.height - 1) * upright.width * 4]);
});

test("full-resolution photos need the flag, the plan feature and the setting", () => {
  assert.equal(savesFullResolutionScanPhotos(true, true, true), true);
  assert.equal(savesFullResolutionScanPhotos(false, true, true), false);
  assert.equal(savesFullResolutionScanPhotos(true, false, true), false);
  assert.equal(savesFullResolutionScanPhotos(true, true, undefined), false);
});
