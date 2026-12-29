import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FOIL_LIGHTING_STILL_PICTURE_MAX_WAIT_MS,
  waitUntilPictureIsStill,
} from "@magic-vault/shared";

const frameAt = (level: number) => ({
  width: 16,
  height: 16,
  data: new Uint8ClampedArray(16 * 16 * 4).fill(level),
});

async function waitedMsFor(levels: number[]): Promise<number> {
  let waitedMs = 0;
  let index = 0;
  await waitUntilPictureIsStill({
    captureFrame: async () => frameAt(levels[Math.min(index++, levels.length - 1)]),
    waitMs: async (durationMs) => {
      waitedMs += durationMs;
    },
  });
  return waitedMs;
}

test("goes on as soon as new frames stop changing", async () => {
  assert.equal(await waitedMsFor([100, 101, 100]), 330);
});

test("keeps waiting while the lighting is still changing", async () => {
  assert.equal(await waitedMsFor([100, 120, 140, 141, 140]), 410);
});

test("doesn't take a repeated camera frame for a still picture", async () => {
  assert.equal(await waitedMsFor([100, 100, 100, 140, 141, 140]), 450);
});

test("never waits much longer than the old fixed pause", async () => {
  const flickering = Array.from({ length: 60 }, (_, index) => (index % 2 ? 90 : 120));
  assert.ok(
    (await waitedMsFor(flickering)) <= FOIL_LIGHTING_STILL_PICTURE_MAX_WAIT_MS + 40,
  );
});
