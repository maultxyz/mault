import {
  bulkJobDestination,
  bulkJobsForSubject,
  bulkJobStatus,
  bulkJobsWithEvent,
  canDismissFailedBulkJob,
  finishedBulkJobCount,
  isBulkJobWaiting,
  unfinishedBulkJobsAhead,
  type BulkJob,
  type PlayingCard,
} from "@magic-vault/shared";
import assert from "node:assert/strict";
import { test } from "node:test";
import { bulkJobStarterUserId, toBulkJob } from "../src/lib/bulk-jobs/jobs";
import { createBulkJobScheduler } from "../src/lib/bulk-jobs/scheduler";
import { csvImportJobItems } from "../src/lib/collection-csv-import-job";
import type { AuditActor } from "../src/lib/interfaces/audit";
import type { BulkJobRow, CsvImportJobItem } from "../src/lib/interfaces/bulk-jobs";

const ACTOR: AuditActor = {
  orgId: "org-1",
  actorKind: "user",
  actorUserId: "user-1",
  impersonatedByUserId: null,
  apiKeyGuid: null,
};

function recordingScheduler(stepsByJob: Record<number, number>, maxRunningOrgs: number, failingJobId?: number) {
  const steps: number[] = [];
  const failed: number[] = [];
  let running = 0;
  let mostRunning = 0;
  const scheduler = createBulkJobScheduler({
    maxRunningOrgs,
    runStep: async (jobId) => {
      running += 1;
      mostRunning = Math.max(mostRunning, running);
      steps.push(jobId);
      await new Promise((resolve) => setImmediate(resolve));
      running -= 1;
      if (jobId === failingJobId) throw new Error("broken");
      stepsByJob[jobId] -= 1;
      return { hasMoreSteps: stepsByJob[jobId] > 0 };
    },
    onStepFailed: async (jobId) => void failed.push(jobId),
  });
  return { scheduler, steps, failed, mostRunning: () => mostRunning };
}

function jobRow(overrides: Partial<BulkJobRow>): BulkJobRow {
  return {
    id: 1,
    guid: "job-1",
    orgId: "org-1",
    kind: "reprice",
    subjectGuid: "subject-1",
    subjectName: "",
    targetGuid: null,
    targetName: null,
    plan: { kind: "repriceUndo", runId: "run-1" },
    actor: ACTOR,
    processedCount: 0,
    totalCount: 2000,
    totals: null,
    status: "running",
    createdAt: new Date("2026-12-23T00:00:00.000Z"),
    ...overrides,
  };
}

test("organizations take turns so a huge job doesn't hold up a small one", async () => {
  const { scheduler, steps } = recordingScheduler({ 1: 4, 2: 1 }, 1);
  scheduler.enqueue("org-a", 1);
  scheduler.enqueue("org-b", 2);
  await scheduler.whenIdle();
  assert.deepEqual(steps, [1, 2, 1, 1, 1]);
});

test("never more organizations at once than allowed", async () => {
  const { scheduler, steps, mostRunning } = recordingScheduler({ 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, 2);
  for (const id of [1, 2, 3, 4, 5]) scheduler.enqueue(`org-${id}`, id);
  await scheduler.whenIdle();
  assert.equal(mostRunning(), 2);
  assert.equal(steps.length, 10);
});

test("one organization's jobs run in the order they were started", async () => {
  const { scheduler, steps, mostRunning } = recordingScheduler({ 1: 2, 2: 1, 3: 1 }, 2);
  for (const id of [1, 2, 3]) scheduler.enqueue("org-a", id);
  scheduler.enqueue("org-a", 1);
  await scheduler.whenIdle();
  assert.deepEqual(steps, [1, 1, 2, 3]);
  assert.equal(mostRunning(), 1);
});

test("a failed job makes room for the next one and can be started again", async () => {
  const { scheduler, steps, failed } = recordingScheduler({ 1: 1, 2: 1 }, 1, 1);
  scheduler.enqueue("org-a", 1);
  scheduler.enqueue("org-a", 2);
  await scheduler.whenIdle();
  assert.deepEqual(failed, [1]);
  assert.deepEqual(steps, [1, 2]);
  assert.equal(scheduler.isQueued(1), false);
  scheduler.enqueue("org-a", 1);
  await scheduler.whenIdle();
  assert.deepEqual(steps, [1, 2, 1]);
});

test("notices go to the person who started a job, never to someone being impersonated", () => {
  assert.equal(bulkJobStarterUserId(ACTOR), "user-1");
  assert.equal(bulkJobStarterUserId({ ...ACTOR, impersonatedByUserId: "staff" }), null);
  assert.equal(bulkJobStarterUserId({ ...ACTOR, actorKind: "automatic", actorUserId: null }), null);
});

test("an import job counts copies and belongs to its collection", () => {
  const job = toBulkJob(
    jobRow({
      kind: "csvImport",
      plan: {
        kind: "csvImport",
        collectionId: 1,
        collectionGuid: "collection-1",
        copyCount: 1500,
        currency: "usd",
        importedAt: "2026-12-23T00:00:00.000Z",
      },
      processedCount: 100,
      totalCount: 300,
      totals: { changedCount: 640, valueBefore: 0, valueAfter: 0 },
    }),
  );
  assert.equal(job.processedCount, 640);
  assert.equal(job.totalCount, 1500);
  assert.deepEqual(bulkJobsForSubject([job], "collection-1"), [job]);
  assert.deepEqual(bulkJobDestination(job), { page: "collection", guid: "collection-1" });
});

test("large quantities are split without losing copies", () => {
  const item: CsvImportJobItem = {
    quantity: 23,
    card: { id: "card-1" } as PlayingCard,
    isFoil: false,
    foilType: null,
    condition: "NM",
    language: null,
    cost: null,
  };
  assert.deepEqual(csvImportJobItems([item, { ...item, quantity: 1 }]).map((entry) => entry.quantity), [10, 10, 3, 1]);
});

test("a progress update keeps a job's place in line and who started it", () => {
  const first: BulkJob = { ...toBulkJob(jobRow({})), guid: "first", startedByName: "Sam" };
  const stopped: BulkJob = { ...first, guid: "stopped", hasFailed: true };
  const last: BulkJob = { ...first, guid: "last" };
  const { startedByName: _name, ...update } = { ...first, processedCount: 500 };
  const jobs = bulkJobsWithEvent([first, stopped, last], { job: update, outcome: "progress" });
  assert.deepEqual(jobs.map((job) => job.guid), ["first", "stopped", "last"]);
  assert.equal(jobs[0].startedByName, "Sam");
  assert.deepEqual(jobs.map(bulkJobStatus), ["running", "stopped", "waiting"]);
  assert.equal(unfinishedBulkJobsAhead(jobs, "first"), 0);
  assert.equal(unfinishedBulkJobsAhead(jobs, "last"), 1);
});

test("waiting, dismissing and finished counts", () => {
  const job: BulkJob = toBulkJob(jobRow({}));
  assert.equal(isBulkJobWaiting(job), true);
  assert.equal(isBulkJobWaiting({ ...job, hasFailed: true }), false);
  assert.equal(canDismissFailedBulkJob({ kind: "reprice", hasFailed: true }), true);
  assert.equal(canDismissFailedBulkJob({ kind: "intakeAccept", hasFailed: true }), false);
  assert.equal(finishedBulkJobCount({ totalCount: 2000, changedCount: 0 }), 0);
  assert.equal(finishedBulkJobCount({ totalCount: 2000 }), 2000);
});
