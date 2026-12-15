import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardQuadAspect,
  isCompleteCardInWindow,
  isSameCardDetection,
  mergeCardCandidates,
  multiCardProposalWindows,
  multiCardVerifyWindow,
  offsetContour,
  type CardContour,
} from "@magic-vault/shared";

function cardAt(x: number, y: number, width = 63, height = 88): CardContour {
  return {
    topLeft: { x, y },
    topRight: { x: x + width, y },
    bottomRight: { x: x + width, y: y + height },
    bottomLeft: { x, y: y + height },
  };
}

test("proposal windows cover the whole frame at every scale", () => {
  const windows = multiCardProposalWindows(2000, 1500);
  assert.ok(windows.length > 10);
  for (const window of windows) {
    assert.ok(window.x >= 0 && window.y >= 0);
    assert.ok(window.x + window.width <= 2000);
    assert.ok(window.y + window.height <= 1500);
  }
  const reachesRight = windows.some((window) => window.x + window.width === 2000);
  const reachesBottom = windows.some((window) => window.y + window.height === 1500);
  assert.ok(reachesRight && reachesBottom);
});

test("card aspect is short side over long side in either orientation", () => {
  assert.ok(Math.abs(cardQuadAspect(cardAt(0, 0)) - 63 / 88) < 0.001);
  assert.ok(Math.abs(cardQuadAspect(cardAt(0, 0, 88, 63)) - 63 / 88) < 0.001);
});

test("a card cut off by the window edge is rejected", () => {
  assert.equal(isCompleteCardInWindow(cardAt(20, 20), 120, 140), true);
  assert.equal(isCompleteCardInWindow(cardAt(0, 20), 120, 140), false);
  assert.equal(isCompleteCardInWindow(cardAt(20, 20, 100, 30), 140, 140), false);
  assert.equal(isCompleteCardInWindow(cardAt(20, 20, 6, 8), 400, 400), false);
});

test("overlapping detections of the same card merge, keeping the most confident", () => {
  const merged = mergeCardCandidates([
    { contour: cardAt(100, 100), confidence: 0.6 },
    { contour: cardAt(104, 98), confidence: 0.9 },
    { contour: cardAt(400, 100), confidence: 0.8 },
  ]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].confidence, 0.9);
});

test("merged cards come back in reading order", () => {
  const merged = mergeCardCandidates([
    { contour: cardAt(300, 300), confidence: 0.9 },
    { contour: cardAt(100, 305), confidence: 0.9 },
    { contour: cardAt(300, 100), confidence: 0.9 },
    { contour: cardAt(100, 95), confidence: 0.9 },
  ]);
  assert.deepEqual(
    merged.map((candidate) => [candidate.contour.topLeft.x, Math.round(candidate.contour.topLeft.y / 100)]),
    [
      [100, 1],
      [300, 1],
      [100, 3],
      [300, 3],
    ],
  );
});

test("proposal windows share the frame shape and leave no card-sized gaps", () => {
  const windows = multiCardProposalWindows(1500, 2000);
  assert.ok(windows.length <= 40);
  for (const window of windows) assert.ok(Math.abs(window.width / window.height - 0.75) < 0.01);
  for (let top = 50; top + 360 <= 1950; top += 40) {
    for (let left = 50; left + 260 <= 1450; left += 40) {
      const card = cardAt(left, top, 260, 360);
      const covered = windows.some((window) =>
        isCompleteCardInWindow(offsetContour(card, { x: -window.x, y: -window.y }), window.width, window.height),
      );
      assert.ok(covered, `card at ${left},${top} is never fully inside a window`);
    }
  }
});

test("small cards, seven across a portrait photo, still fit fully inside a window", () => {
  const windows = multiCardProposalWindows(1500, 2000);
  for (let top = 20; top + 265 <= 1980; top += 40) {
    for (let left = 20; left + 190 <= 1480; left += 40) {
      const card = cardAt(left, top, 190, 265);
      const covered = windows.some((window) =>
        isCompleteCardInWindow(offsetContour(card, { x: -window.x, y: -window.y }), window.width, window.height),
      );
      assert.ok(covered, `small card at ${left},${top} is never fully inside a window`);
    }
  }
});

function tiltedCardAt(centerX: number, centerY: number, degrees: number, width = 63, height = 88): CardContour {
  const radians = (degrees * Math.PI) / 180;
  const corner = (dx: number, dy: number) => ({
    x: centerX + dx * Math.cos(radians) - dy * Math.sin(radians),
    y: centerY + dx * Math.sin(radians) + dy * Math.cos(radians),
  });
  return {
    topLeft: corner(-width / 2, -height / 2),
    topRight: corner(width / 2, -height / 2),
    bottomRight: corner(width / 2, height / 2),
    bottomLeft: corner(-width / 2, height / 2),
  };
}

test("a detection shifted half a card onto another merges into the more confident one", () => {
  const merged = mergeCardCandidates([
    { contour: cardAt(100, 100), confidence: 0.9 },
    { contour: cardAt(134, 100), confidence: 0.7 },
  ]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].confidence, 0.9);
});

test("tilted cards lying side by side stay separate", () => {
  const merged = mergeCardCandidates([
    { contour: tiltedCardAt(200, 200, 15), confidence: 0.9 },
    { contour: tiltedCardAt(288, 200, 15), confidence: 0.9 },
    { contour: tiltedCardAt(200, 300, -15), confidence: 0.9 },
    { contour: tiltedCardAt(288, 300, -15), confidence: 0.9 },
  ]);
  assert.equal(merged.length, 4);
});

test("verify window centers the card with frame-shaped padding inside the frame", () => {
  const window = multiCardVerifyWindow(cardAt(600, 800, 260, 360), 1500, 2000);
  assert.ok(Math.abs(window.width / window.height - 0.75) < 0.01);
  assert.ok(window.x < 600 && window.x + window.width > 860);
  assert.ok(window.y < 800 && window.y + window.height > 1160);
  const cornerWindow = multiCardVerifyWindow(cardAt(5, 10, 260, 360), 1500, 2000);
  assert.equal(cornerWindow.x, 0);
  assert.equal(cornerWindow.y, 0);
  const shifted = offsetContour(cardAt(0, 0), { x: 10, y: 20 });
  assert.deepEqual(shifted.topLeft, { x: 10, y: 20 });
});

test("a refined detection must agree with the proposal", () => {
  assert.equal(isSameCardDetection(cardAt(100, 100, 260, 360), cardAt(110, 105, 255, 360)), true);
  assert.equal(isSameCardDetection(cardAt(100, 100, 260, 360), cardAt(100, 300, 260, 360)), false);
});
