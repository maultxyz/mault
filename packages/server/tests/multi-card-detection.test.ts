import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardQuadAspect,
  filterCardCandidateAreaOutliers,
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

test("card outlines must be convex with similarly sized opposite edges", () => {
  const asymmetric = { ...cardAt(20, 20, 80, 100), topRight: { x: 65, y: 20 } };
  const concave = { ...cardAt(20, 20, 80, 100), bottomRight: { x: 40, y: 60 } };
  assert.equal(isCompleteCardInWindow(asymmetric, 150, 150), false);
  assert.equal(isCompleteCardInWindow(concave, 150, 150), false);
  assert.equal(isCompleteCardInWindow(cardAt(20, 20, 80, 100), 150, 150), true);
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

test("substantially overlapping boxes merge even when their centers do not overlap", () => {
  const merged = mergeCardCandidates([
    { contour: cardAt(0, 0, 100, 100), confidence: 0.9 },
    { contour: cardAt(70, 0, 63, 88), confidence: 0.8 },
  ]);
  assert.equal(merged.length, 1);
});

test("area filtering removes substantially smaller or larger boxes", () => {
  const candidates = [
    { contour: cardAt(0, 0, 63, 88), confidence: 0.9 },
    { contour: cardAt(100, 0, 63, 88), confidence: 0.9 },
    { contour: cardAt(200, 0, 20, 30), confidence: 0.9 },
    { contour: cardAt(300, 0, 126, 176), confidence: 0.9 },
  ];
  assert.deepEqual(filterCardCandidateAreaOutliers(candidates), candidates.slice(0, 2));
  assert.deepEqual(filterCardCandidateAreaOutliers(candidates.slice(0, 2)), candidates.slice(0, 2));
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
