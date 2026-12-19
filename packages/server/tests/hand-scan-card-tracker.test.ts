import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardFingerprint,
  createHandScanCardTracker,
  type CardContour,
  type RgbaImage,
} from "@magic-vault/shared";

const FRAME = { width: 640, height: 480 };
const CARD = { width: 150, height: 210 };
const TICK_MS = 100;

type Placed = { art: number; x: number; y: number };
type Scene = { cards: Placed[]; hand?: { x: number; y: number }; detected?: Placed | null };

function contourOf({ x, y }: Placed): CardContour {
  return {
    topLeft: { x, y },
    topRight: { x: x + CARD.width, y },
    bottomRight: { x: x + CARD.width, y: y + CARD.height },
    bottomLeft: { x, y: y + CARD.height },
  };
}

function draw({ cards, hand }: Scene, brightness = 1): RgbaImage {
  const data = new Uint8ClampedArray(FRAME.width * FRAME.height * 4).fill(90);
  const paint = (x: number, y: number, value: number) =>
    data.fill(value * brightness, (y * FRAME.width + x) * 4, (y * FRAME.width + x) * 4 + 4);
  for (const { art, x, y } of cards)
    for (let row = 0; row < CARD.height; row++)
      for (let column = 0; column < CARD.width; column++) {
        const wave =
          Math.sin((column / CARD.width) * (3 + art * 4) + art) +
          Math.cos((row / CARD.height) * (5 + art * 3) + art * 2);
        paint(x + column, y + row, 128 + wave * 50);
      }
  if (hand)
    for (let row = 0; row < 230; row++)
      for (let column = 0; column < 170; column++) {
        const x = hand.x + column;
        const y = hand.y + row;
        if (x < FRAME.width && y < FRAME.height) paint(x, y, 200 - (column % 40));
      }
  return { ...FRAME, data };
}

function scanner() {
  const tracker = createHandScanCardTracker();
  let now = 0;
  const captures: boolean[] = [];
  const show = (scene: Scene, ticks: number, options: { canCapture?: boolean; brightness?: number } = {}) => {
    const pixels = draw(scene, options.brightness);
    const top = scene.detected === undefined ? (scene.cards.at(-1) ?? null) : scene.detected;
    for (let tick = 0; tick < ticks; tick++) {
      now += TICK_MS;
      const capture = tracker.update({
        contour: top ? contourOf(top) : null,
        frameWidth: FRAME.width,
        frameHeight: FRAME.height,
        fingerprintAt: (contour) => cardFingerprint(pixels, contour, FRAME.width, FRAME.height),
        canCapture: options.canCapture ?? true,
        now,
      });
      if (capture) captures.push(capture.expectsDifferentCard);
    }
  };
  return { tracker, captures, show, now: () => now };
}

const resting: Placed = { art: 1, x: 200, y: 120 };
const handOverCard = { x: 195, y: 115 };

test("a card left in view is scanned once, within half a second", () => {
  const { captures, show } = scanner();
  show({ cards: [resting] }, 5);
  assert.equal(captures.length, 1);
  show({ cards: [resting] }, 100);
  assert.equal(captures.length, 1);
});

test("a hand passing over the card doesn't scan it again", () => {
  const { captures, show } = scanner();
  show({ cards: [resting] }, 10);
  show({ cards: [resting], hand: handOverCard, detected: null }, 3);
  show({ cards: [resting], hand: { x: 260, y: 160 }, detected: null }, 3);
  show({ cards: [resting] }, 20);
  assert.equal(captures.length, 1);
});

test("a detector that loses a card that is still there doesn't scan it again", () => {
  const { captures, show } = scanner();
  show({ cards: [resting] }, 10);
  show({ cards: [resting], detected: null }, 30);
  show({ cards: [resting] }, 20);
  assert.equal(captures.length, 1);
});

test("one frame with a wrong outline doesn't make the card's usual jitter scan it again", () => {
  const { captures, show } = scanner();
  show({ cards: [resting] }, 10);
  show({ cards: [resting], detected: { ...resting, x: 230, y: 150 } }, 1);
  show({ cards: [{ ...resting, x: 207, y: 125 }] }, 20);
  assert.equal(captures.length, 1);
});

test("sliding the card or changing the light doesn't scan it again", () => {
  const { captures, show } = scanner();
  show({ cards: [resting] }, 10);
  for (let x = 200; x <= 320; x += 20) show({ cards: [{ ...resting, x }] }, 1);
  show({ cards: [{ ...resting, x: 320 }] }, 20);
  show({ cards: [{ ...resting, x: 320 }] }, 20, { brightness: 0.6 });
  assert.equal(captures.length, 1);
});

test("another copy of the same printing dropped on top is scanned", () => {
  const { captures, show } = scanner();
  show({ cards: [resting] }, 10);
  show({ cards: [resting], hand: handOverCard, detected: null }, 3);
  show({ cards: [resting, { ...resting, x: 208, y: 126 }] }, 20);
  assert.deepEqual(captures, [false, false]);
});

test("a copy seen coming in is scanned even when it lands exactly on the first", () => {
  const { captures, show } = scanner();
  show({ cards: [resting] }, 10);
  show({ cards: [resting, { ...resting, x: 420 }] }, 2);
  show({ cards: [resting, { ...resting, x: 300 }] }, 1);
  show({ cards: [resting, resting] }, 20);
  assert.equal(captures.length, 2);
});

test("a copy put in the same spot after the first was taken away is scanned", () => {
  const { captures, show } = scanner();
  show({ cards: [resting] }, 10);
  show({ cards: [] }, 6);
  show({ cards: [resting] }, 20);
  assert.equal(captures.length, 2);
});

test("a different card in exactly the same spot is scanned and flagged for checking", () => {
  const { captures, show } = scanner();
  show({ cards: [resting] }, 10);
  show({ cards: [resting, { ...resting, art: 2 }] }, 20);
  assert.deepEqual(captures, [false, true]);
});

test("a card that can't be captured yet is captured as soon as there is room", () => {
  const { captures, show } = scanner();
  show({ cards: [resting] }, 10);
  show({ cards: [{ art: 3, x: 230, y: 140 }] }, 20, { canCapture: false });
  assert.equal(captures.length, 1);
  show({ cards: [{ art: 3, x: 230, y: 140 }] }, 1);
  assert.equal(captures.length, 2);
});

test("a moving card isn't captured until it rests", () => {
  const { captures, show } = scanner();
  for (let x = 0; x <= 400; x += 25) show({ cards: [{ ...resting, x }] }, 1);
  assert.equal(captures.length, 0);
  show({ cards: [{ ...resting, x: 400 }] }, 5);
  assert.equal(captures.length, 1);
});

test("a card scanned by hand isn't scanned again by itself", () => {
  const { tracker, captures, show } = scanner();
  show({ cards: [resting] }, 1);
  tracker.acceptCurrentCard();
  show({ cards: [resting] }, 20);
  assert.equal(captures.length, 0);
});

test("watching slows down once a scanned card has been lying still", () => {
  const { tracker, show, now } = scanner();
  show({ cards: [resting] }, 10);
  assert.equal(tracker.needsFastObservation(now()), true);
  show({ cards: [resting] }, 60);
  assert.equal(tracker.needsFastObservation(now()), false);
});
