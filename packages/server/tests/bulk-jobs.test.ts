import {
  BULK_JOB_INLINE_MAX_CARDS,
  bulkJobLabel,
  bulkJobPercent,
  bulkJobsPercent,
  bulkJobsWithEvent,
  lotsWithBulkJobEvent,
  type BulkJob,
} from "@magic-vault/shared";
import assert from "node:assert/strict";
import { test } from "node:test";
import { nextBulkJobChunk } from "../src/lib/bulk-jobs/chunks";
import { BULK_JOB_CHUNK_SIZE, BULK_JOB_FOIL_CHUNK_SIZE } from "../src/lib/constants/bulk-jobs";

function storedSlice<TItem>(items: TItem[], processedCount: number, chunkSize: number): TItem[] {
  return items.slice(processedCount, processedCount + chunkSize);
}

function job(overrides: Partial<BulkJob> = {}): BulkJob {
  return {
    guid: "job-1",
    kind: "collectionCards",
    action: "condition",
    subjectGuid: "collection-1",
    subjectName: "Binder",
    targetGuid: null,
    targetName: null,
    processedCount: 0,
    totalCount: 1200,
    hasFailed: false,
    ...overrides,
  };
}

test("a large job runs in chunks that together cover every item once", () => {
  const items = Array.from({ length: BULK_JOB_CHUNK_SIZE * 3 + 7 }, (_, index) => index + 1);
  const seen: number[] = [];
  let processedCount = 0;
  let chunks = 0;
  for (;;) {
    const next = nextBulkJobChunk(
      storedSlice(items, processedCount, BULK_JOB_CHUNK_SIZE),
      processedCount,
      items.length,
    );
    chunks++;
    assert.ok(next.items.length <= BULK_JOB_CHUNK_SIZE);
    seen.push(...next.items);
    processedCount = next.processedCount;
    if (next.isLast) break;
  }
  assert.equal(chunks, 4);
  assert.deepEqual(seen, items);
});

test("resuming picks up after the last committed chunk", () => {
  const items = Array.from({ length: BULK_JOB_CHUNK_SIZE * 2 }, (_, index) => index + 1);
  const resumed = nextBulkJobChunk(
    storedSlice(items, BULK_JOB_CHUNK_SIZE, BULK_JOB_CHUNK_SIZE),
    BULK_JOB_CHUNK_SIZE,
    items.length,
  );
  assert.equal(resumed.items[0], BULK_JOB_CHUNK_SIZE + 1);
  assert.equal(resumed.isLast, true);
});

test("a job with nothing left still finishes", () => {
  const next = nextBulkJobChunk([], 0, 0);
  assert.equal(next.items.length, 0);
  assert.equal(next.isLast, true);
});

test("a slice that comes back empty ends the job instead of looping", () => {
  const next = nextBulkJobChunk([], 1000, 1200);
  assert.equal(next.processedCount, 1000);
  assert.equal(next.isLast, true);
});

test("foil chunks stay smaller than other bulk chunks", () => {
  assert.ok(BULK_JOB_FOIL_CHUNK_SIZE <= BULK_JOB_CHUNK_SIZE);
  assert.ok(BULK_JOB_INLINE_MAX_CARDS <= BULK_JOB_FOIL_CHUNK_SIZE);
});

test("only actions above the inline limit run in the background", () => {
  assert.ok(BULK_JOB_INLINE_MAX_CARDS <= BULK_JOB_CHUNK_SIZE);
});

test("progress percent never passes 100 and handles empty jobs", () => {
  assert.equal(bulkJobPercent({ processedCount: 600, totalCount: 1200 }), 50);
  assert.equal(bulkJobPercent({ processedCount: 1300, totalCount: 1200 }), 100);
  assert.equal(bulkJobPercent({ processedCount: 0, totalCount: 0 }), 0);
});

test("labels name the card action for collection jobs", () => {
  assert.equal(bulkJobLabel(job({ action: "remove" })), "remove");
  assert.equal(bulkJobLabel(job({ kind: "intakeAccept", action: null })), "intakeAccept");
});

test("events add, update and drop jobs from a list", () => {
  const running = bulkJobsWithEvent([], { job: job(), outcome: "progress" });
  assert.equal(running.length, 1);
  const updated = bulkJobsWithEvent(running, { job: job({ processedCount: 500 }), outcome: "progress" });
  assert.equal(updated[0].processedCount, 500);
  assert.deepEqual(bulkJobsWithEvent(updated, { job: job(), outcome: "finished" }), []);
});

test("lot lists only change for the lot the job belongs to", () => {
  const lots = [{ guid: "lot-1" }, { guid: "lot-2" }];
  const event = { job: job({ kind: "intakeAccept", action: null, subjectGuid: "lot-2" }), outcome: "progress" as const };
  const patched = lotsWithBulkJobEvent(lots, event);
  assert.equal(patched[0], lots[0]);
  assert.equal(patched[1].bulkJob?.subjectGuid, "lot-2");
  assert.equal(lotsWithBulkJobEvent([{ guid: "other" }], event).length, 1);
});

test("progress over several jobs counts every card and leaves out stopped jobs", () => {
  assert.equal(bulkJobsPercent([]), null);
  assert.equal(bulkJobsPercent([job({ hasFailed: true, processedCount: 600 })]), null);
  assert.equal(
    bulkJobsPercent([
      job({ processedCount: 1200 }),
      job({ guid: "job-2", totalCount: 3600 }),
      job({ guid: "job-3", hasFailed: true, processedCount: 1100 }),
    ]),
    25,
  );
});
