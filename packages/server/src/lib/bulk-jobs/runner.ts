import {
  BULK_JOB_PROGRESS_EVENT,
  type BulkJobProgressEvent,
} from "@magic-vault/shared";
import { and, eq, lt, sql, type SQL } from "drizzle-orm";
import { db } from "../../db";
import { bulkJobs } from "../../db/schema";
import { createAuditRecorder } from "../audit/audit-log";
import { BULK_JOB_STALLED_AFTER_MS } from "../constants/bulk-jobs";
import type {
  BulkJobHandler,
  BulkJobPlan,
  BulkJobRow,
  BulkJobRowWithChunkItems,
  BulkJobStepResult,
} from "../interfaces/bulk-jobs";
import { invalidateOrgCardReadCaches, invalidateOrgReadCaches } from "../org-read-cache";
import { emitToOrg } from "../session-stream";
import { BULK_JOB_HANDLERS } from "./handlers";
import { nextBulkJobChunk } from "./chunks";
import { bulkJobRowColumns, toBulkJob } from "./jobs";

const runningBulkJobs = new Set<number>();

function chunkItemsSql(): SQL<unknown[]> {
  const chunkSizeOfJob = sql`(CASE ${sql.join(
    Object.entries(BULK_JOB_HANDLERS).flatMap(([kind, handler]) => [
      ...Object.entries(handler.chunkSizeByAction ?? {}).map(
        ([action, chunkSize]) =>
          sql`WHEN ${bulkJobs.kind} = ${kind} AND ${bulkJobs.plan} ->> 'action' = ${action} THEN ${chunkSize}::int`,
      ),
      sql`WHEN ${bulkJobs.kind} = ${kind} THEN ${handler.chunkSize}::int`,
    ]),
    sql` `,
  )} END)`;
  return sql<unknown[]>`jsonb_path_query_array(
    ${bulkJobs.plan} -> 'items',
    ('$[' || ${bulkJobs.processedCount} || ' to ' || (${bulkJobs.processedCount} + ${chunkSizeOfJob} - 1) || ']')::jsonpath
  )`;
}

function handlerFor(job: BulkJobRow): BulkJobHandler<BulkJobPlan> {
  return BULK_JOB_HANDLERS[job.plan.kind] as BulkJobHandler<BulkJobPlan>;
}

function emitBulkJobEvent(orgId: string, event: BulkJobProgressEvent): void {
  emitToOrg(orgId, BULK_JOB_PROGRESS_EVENT, event);
}

async function runBulkJobStep(jobId: number): Promise<BulkJobStepResult | null> {
  return db.transaction(async (tx) => {
    const [row]: BulkJobRowWithChunkItems[] = await tx
      .select({ ...bulkJobRowColumns, chunkItems: chunkItemsSql() })
      .from(bulkJobs)
      .where(and(eq(bulkJobs.id, jobId), eq(bulkJobs.status, "running")))
      .for("update");
    if (!row) return null;
    const { chunkItems, ...job } = row;
    const handler = handlerFor(job);
    const audit = createAuditRecorder(tx, job.actor);
    const next = nextBulkJobChunk(chunkItems, job.processedCount, job.totalCount);
    const afterChunk =
      next.items.length > 0
        ? await handler.runChunk(tx, audit, {
            job,
            items: next.items as BulkJobPlan["items"],
            startIndex: job.processedCount,
          })
        : () => {};
    const progressed = { ...job, processedCount: next.processedCount };
    if (next.isLast) {
      const afterFinish = await handler.finish(tx, audit, progressed);
      await tx.delete(bulkJobs).where(eq(bulkJobs.id, job.id));
      return {
        orgId: job.orgId,
        job: toBulkJob(progressed),
        outcome: "finished",
        changesNonCardData: handler.finishChangesNonCardData,
        afterCommit: () => {
          afterChunk();
          afterFinish();
        },
      };
    }
    await tx
      .update(bulkJobs)
      .set({ processedCount: next.processedCount, updatedAt: new Date() })
      .where(eq(bulkJobs.id, job.id));
    return {
      orgId: job.orgId,
      job: toBulkJob(progressed),
      outcome: "progress",
      changesNonCardData: false,
      afterCommit: afterChunk,
    };
  });
}

async function markBulkJobFailed(jobId: number): Promise<void> {
  const [job] = await db
    .update(bulkJobs)
    .set({ status: "failed", failedAt: new Date() })
    .where(eq(bulkJobs.id, jobId))
    .returning(bulkJobRowColumns);
  if (!job) return;
  emitBulkJobEvent(job.orgId, { job: toBulkJob(job), outcome: "failed" });
}

async function runBulkJob(jobId: number): Promise<void> {
  for (;;) {
    const step = await runBulkJobStep(jobId);
    if (!step) return;
    if (step.changesNonCardData) invalidateOrgReadCaches(step.orgId);
    else invalidateOrgCardReadCaches(step.orgId);
    step.afterCommit();
    emitBulkJobEvent(step.orgId, { job: step.job, outcome: step.outcome });
    if (step.outcome === "finished") return;
  }
}

export function startBulkJob(jobId: number): void {
  if (runningBulkJobs.has(jobId)) return;
  runningBulkJobs.add(jobId);
  void runBulkJob(jobId)
    .catch(async (error: unknown) => {
      console.error("Background bulk job failed", error);
      await markBulkJobFailed(jobId).catch((markError: unknown) =>
        console.error("Couldn't mark background bulk job as failed", markError),
      );
    })
    .finally(() => runningBulkJobs.delete(jobId));
}

export async function resumeStalledBulkJobs(orgId: string): Promise<void> {
  const stalled = await db
    .select({ id: bulkJobs.id })
    .from(bulkJobs)
    .where(
      and(
        eq(bulkJobs.orgId, orgId),
        eq(bulkJobs.status, "running"),
        lt(bulkJobs.updatedAt, new Date(Date.now() - BULK_JOB_STALLED_AFTER_MS)),
      ),
    );
  for (const job of stalled) {
    if (!runningBulkJobs.has(job.id)) startBulkJob(job.id);
  }
}

export function resumeStalledBulkJobsSoon(orgId: string): void {
  void resumeStalledBulkJobs(orgId).catch((error: unknown) =>
    console.error("Couldn't resume background bulk jobs", error),
  );
}
