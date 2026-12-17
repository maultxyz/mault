import { expect, it } from "vitest";
import { resizeOcrPixels, rotateOcrPixelsCounterClockwise } from "./ocr-pixel-ops";

function pixels(width: number, height: number, values: number[]) {
  return { data: Uint8Array.from(values.flatMap((value) => [value, value, value])), width, height };
}

function reds(image: { data: Uint8Array }): number[] {
  return Array.from(image.data.filter((_, index) => index % 3 === 0));
}

it("keeps a flat image flat when resizing either way", () => {
  const flat = pixels(4, 2, Array(8).fill(120));
  expect(reds(resizeOcrPixels(flat, 2, 1))).toEqual([120, 120]);
  expect(reds(resizeOcrPixels(flat, 9, 5))).toEqual(Array(45).fill(120));
});

it("averages neighbours when halving", () => {
  const stripes = pixels(4, 1, [0, 0, 200, 200]);
  const [left, right] = reds(resizeOcrPixels(stripes, 2, 1));
  expect(left).toBeLessThan(40);
  expect(right).toBeGreaterThan(160);
});

it("turns text counter-clockwise in quarter turns like the server", () => {
  const image = pixels(3, 2, [1, 2, 3, 4, 5, 6]);
  const quarter = rotateOcrPixelsCounterClockwise(image, 90);
  expect([quarter.width, quarter.height]).toEqual([2, 3]);
  expect(reds(quarter)).toEqual([3, 6, 2, 5, 1, 4]);
  expect(reds(rotateOcrPixelsCounterClockwise(image, -90))).toEqual([4, 1, 5, 2, 6, 3]);
  expect(reds(rotateOcrPixelsCounterClockwise(image, 180))).toEqual([6, 5, 4, 3, 2, 1]);
  expect(rotateOcrPixelsCounterClockwise(image, 360)).toBe(image);
});
