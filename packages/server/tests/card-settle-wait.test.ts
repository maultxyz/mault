import assert from "node:assert/strict";
import { test } from "node:test";
import {
  captureStillCardFrame,
  createSharpnessBaseline,
  waitUntilCardSettles,
  type CardContour,
} from "@magic-vault/shared";

const stillContour: CardContour = {
  topLeft: { x: 10, y: 10 },
  topRight: { x: 110, y: 10 },
  bottomRight: { x: 110, y: 150 },
  bottomLeft: { x: 10, y: 150 },
};

test("a card that stays still settles well before the maximum wait", async () => {
  const startedAt = Date.now();
  const settled = await waitUntilCardSettles({
    observeCard: async () => ({ cardPresent: true, contour: stillContour, frameLongSidePx: 640 }),
    maxWaitMs: 2000,
    minimumGapBetweenObservationsMs: 5,
  });
  assert.equal(settled, true);
  assert.ok(Date.now() - startedAt < 500);
});

test("no card or a failing detector falls back to the maximum wait", async () => {
  const noCard = await waitUntilCardSettles({
    observeCard: async () => ({ cardPresent: false, contour: null, frameLongSidePx: 640 }),
    maxWaitMs: 60,
    minimumGapBetweenObservationsMs: 5,
  });
  const failing = await waitUntilCardSettles({
    observeCard: () => Promise.reject(new Error("model unavailable")),
    maxWaitMs: 60,
    minimumGapBetweenObservationsMs: 5,
  });
  const hanging = await waitUntilCardSettles({
    observeCard: () => new Promise(() => {}),
    maxWaitMs: 60,
  });
  assert.deepEqual([noCard, failing, hanging], [false, false, false]);
});

function shiftedContour(offset: number): CardContour {
  const shift = ({ x, y }: { x: number; y: number }) => ({ x: x + offset, y });
  return {
    topLeft: shift(stillContour.topLeft),
    topRight: shift(stillContour.topRight),
    bottomRight: shift(stillContour.bottomRight),
    bottomLeft: shift(stillContour.bottomLeft),
  };
}

function frameSource(frames: { offset: number | null; sharpness: number }[]) {
  const released: number[] = [];
  let next = 0;
  return {
    released,
    observedCount: () => next,
    options: {
      observeFrame: async () => {
        const index = next++;
        const { offset, sharpness } = frames[Math.min(index, frames.length - 1)];
        return {
          frame: index,
          observation: {
            cardPresent: offset !== null,
            contour: offset === null ? null : shiftedContour(offset),
            frameLongSidePx: 640,
            sharpness,
          },
        };
      },
      releaseFrame: (frame: number) => released.push(frame),
      minimumGapBetweenObservationsMs: 2,
    },
  };
}

function assertOnlyCapturedFrameIsKept(
  source: ReturnType<typeof frameSource>,
  captured: number | null,
) {
  const expected = Array.from({ length: source.observedCount() }, (_, index) => index).filter(
    (index) => index !== captured,
  );
  assert.deepEqual([...source.released].sort((a, b) => a - b), expected);
}

test("a settled card is captured from the frame that settled it", async () => {
  const source = frameSource([
    { offset: null, sharpness: 9 },
    { offset: 200, sharpness: 8 },
    { offset: 100, sharpness: 1 },
    { offset: 0, sharpness: 2 },
    { offset: 0, sharpness: 2 },
    { offset: 0, sharpness: 2 },
  ]);
  const captured = await captureStillCardFrame({
    ...source.options,
    minimumWaitMs: 0,
    stillCardTimeoutMs: 2000,
  });
  assert.equal(captured, 5);
  assertOnlyCapturedFrameIsKept(source, captured);
});

test("a still card is not captured before the minimum wait", async () => {
  const source = frameSource([{ offset: 0, sharpness: 2 }]);
  const startedAt = Date.now();
  const captured = await captureStillCardFrame({
    ...source.options,
    minimumWaitMs: 80,
    stillCardTimeoutMs: 2000,
  });
  assert.ok(Date.now() - startedAt >= 78);
  assertOnlyCapturedFrameIsKept(source, captured);
});

test("a card that never holds still is captured from its sharpest frame", async () => {
  let offset = 0;
  const source = frameSource([]);
  const sharpnesses = [3, 7, 5];
  let index = 0;
  const released: number[] = [];
  const captured = await captureStillCardFrame({
    ...source.options,
    observeFrame: async () => {
      offset += 100;
      const frame = index++;
      return {
        frame,
        observation: {
          cardPresent: true,
          contour: shiftedContour(offset),
          frameLongSidePx: 640,
          sharpness: sharpnesses[frame] ?? 1,
        },
      };
    },
    releaseFrame: (frame) => released.push(frame),
    minimumWaitMs: 0,
    stillCardTimeoutMs: 120,
  });
  assert.equal(captured, 1);
  assert.equal(released.length, index - 1);
  assert.equal(new Set(released).size, released.length);
});

test("nothing is captured without a card or when frames can't be read", async () => {
  const empty = frameSource([{ offset: null, sharpness: 5 }]);
  assert.equal(
    await captureStillCardFrame({ ...empty.options, minimumWaitMs: 0, stillCardTimeoutMs: 40 }),
    null,
  );
  assertOnlyCapturedFrameIsKept(empty, null);
  assert.equal(
    await captureStillCardFrame<number>({
      observeFrame: () => Promise.reject(new Error("camera unavailable")),
      releaseFrame: () => assert.fail("no frame was read"),
      minimumWaitMs: 0,
      stillCardTimeoutMs: 40,
      sharpnessBaseline: createSharpnessBaseline(),
    }),
    null,
  );
});

test("a frame that arrives after the timeout is released", async () => {
  const released: string[] = [];
  let deliver: () => void = () => {};
  const captured = await captureStillCardFrame<string>({
    observeFrame: () =>
      new Promise((resolve) => {
        deliver = () =>
          resolve({
            frame: "late",
            observation: { cardPresent: true, contour: stillContour, frameLongSidePx: 640 },
          });
      }),
    releaseFrame: (frame) => released.push(frame),
    minimumWaitMs: 0,
    stillCardTimeoutMs: 20,
  });
  assert.equal(captured, null);
  deliver();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(released, ["late"]);
});
