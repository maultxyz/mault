import assert from "node:assert/strict";
import { test } from "node:test";
import { INTAKE_ACCEPT_CHUNK_SIZE } from "../src/lib/constants/business";
import {
  nextIntakeAcceptChunk,
  shouldAcceptIntakeInBackground,
} from "../src/lib/intake-accept";

function planCards(count: number): [number, number][] {
  return Array.from({ length: count }, (_, index) => [index + 1, 0.25]);
}

test("a large lot is accepted in chunks that together cover every card once", () => {
  const cards = planCards(INTAKE_ACCEPT_CHUNK_SIZE * 3 + 7);
  const seen: number[] = [];
  let processedCount = 0;
  let chunks = 0;
  for (;;) {
    const next = nextIntakeAcceptChunk(cards, processedCount);
    chunks++;
    assert.ok(next.chunk.length <= INTAKE_ACCEPT_CHUNK_SIZE);
    seen.push(...next.chunk.map(([id]) => id));
    processedCount = next.processedCount;
    if (next.isLast) break;
  }
  assert.equal(chunks, 4);
  assert.deepEqual(seen, cards.map(([id]) => id));
});

test("resuming picks up after the last committed chunk", () => {
  const cards = planCards(INTAKE_ACCEPT_CHUNK_SIZE * 2);
  const resumed = nextIntakeAcceptChunk(cards, INTAKE_ACCEPT_CHUNK_SIZE);
  assert.equal(resumed.chunk[0][0], INTAKE_ACCEPT_CHUNK_SIZE + 1);
  assert.equal(resumed.isLast, true);
});

test("a lot whose cards were all removed still finishes", () => {
  const next = nextIntakeAcceptChunk([], 0);
  assert.equal(next.chunk.length, 0);
  assert.equal(next.isLast, true);
});

test("only lots larger than one chunk are accepted in the background", () => {
  assert.equal(shouldAcceptIntakeInBackground(INTAKE_ACCEPT_CHUNK_SIZE), false);
  assert.equal(shouldAcceptIntakeInBackground(INTAKE_ACCEPT_CHUNK_SIZE + 1), true);
});
