import assert from "node:assert/strict";
import test from "node:test";
import {
  currentPiScanTiming,
  measurePiScan,
  PiScanTiming,
} from "../src/lib/pi-scan/timing";

test("records overlapping stages and separates confirmed sorting from saving", async () => {
  let now = 0;
  const logs: string[] = [];
  const timing = new PiScanTiming(
    "feed-request",
    () => now,
    (line) => logs.push(line),
  );
  await timing.run(async () => {
    await measurePiScan("identify", async () => {
      now = 10;
      await measurePiScan("route", async () => {
        now = 30;
      });
      now = 50;
    });
    await measurePiScan("persist", async () => {
      now = 80;
    });
  });
  timing.finish("matched");
  timing.finish("failed");
  assert.equal(logs.length, 1);
  const record = JSON.parse(logs[0].slice("[scan-timing] ".length));
  assert.equal(record.totalMs, 80);
  assert.equal(record.sortedAtMs, 30);
  assert.deepEqual(record.spans, [
    { stage: "route", startMs: 10, durationMs: 20, outcome: "ok" },
    { stage: "identify", startMs: 0, durationMs: 50, outcome: "ok" },
    { stage: "persist", startMs: 50, durationMs: 30, outcome: "ok" },
  ]);
});

test("isolates pipelined card work from the routing card", async () => {
  const current = new PiScanTiming(
    "feed-request",
    () => 0,
    () => {},
  );
  const next = new PiScanTiming(
    "pipelined-feed-confirmed",
    () => 0,
    () => {},
  );
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  await current.run(async () => {
    const speculative = next.run(() =>
      measurePiScan("embedding", async () => {
        await wait;
        assert.equal(currentPiScanTiming(), next);
      }),
    );
    assert.equal(currentPiScanTiming(), current);
    await measurePiScan("route", async () => {
      release();
    });
    await speculative;
  });
  assert.deepEqual(
    current.spans.map((span) => span.stage),
    ["route"],
  );
  assert.deepEqual(
    next.spans.map((span) => span.stage),
    ["embedding"],
  );
  assert.equal(currentPiScanTiming(), undefined);
});

test("preserves work results and errors, and never confirms a failed route", async () => {
  const error = new Error("hardware failure");
  const logs: string[] = [];
  const timing = new PiScanTiming(
    "feed-request",
    () => 1,
    (line) => logs.push(line),
  );
  assert.equal(await measurePiScan("feed", async () => 42), 42);
  await assert.rejects(
    timing.run(() =>
      measurePiScan("route", async () => {
        throw error;
      }),
    ),
    (actual) => actual === error,
  );
  timing.finish("failed");
  const record = JSON.parse(logs[0].slice("[scan-timing] ".length));
  assert.equal(record.sortedAtMs, null);
  assert.equal(record.spans[0].outcome, "failed");
  assert.equal(logs[0].includes("hardware failure"), false);
});
