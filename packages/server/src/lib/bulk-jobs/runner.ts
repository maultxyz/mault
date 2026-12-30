import {
  BULK_JOB_PROGRESS_EVENT,
  type BulkJobProgressEvent,
} from "@magic-vault/shared";
import { and, asc, eq, inArray, isNull, lt, or, sql, type SQL } from "drizzle-orm";
import { backgroundWorkDb } from "../../db";
import { wakeWebhookEvents } from "../webhooks/event-outbox";
import { bulkJobs } from "../../db/schema";
import { createAuditRecorder } from "../audit/audit-log";
import {
  BULK_JOB_MAX_RUNNING_ORGS,
  BULK_JOB_STALLED_AFTER_MS,
  NO_BULK_JOB_TOTALS,
} from "../constants/bulk-jobs";
import { getWebUrl } from "../constants/urls";
import type {
  BulkJobHandler,
  BulkJobPlan,
  BulkJobRow,
  BulkJobRowWithChunkItems,
  BulkJobStepResult,
} from "../interfaces/bulk-jobs";
import { invalidateOrgCardReadCaches, invalidateOrgReadCaches } from "../org-read-cache";
import { whenPlanConfigIsLoaded } from "../plan-config";
import { notifyBulkJobEnded } from "../push-notifications/notify";
import { emitToOrg } from "../session-stream";
import { BULK_JOB_HANDLERS } from "./handlers";
import { nextBulkJobChunk } from "./chunks";
import { bulkJobRowColumns, bulkJobStarterUserId, toBulkJob } from "./jobs";
import { saveBulkJobNotice } from "./notices";
import { createBulkJobScheduler } from "./scheduler";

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

async function prepareNextBulkJobChunk(jobId: number): Promise<void> {
  const kindsWithPreparation = Object.entries(BULK_JOB_HANDLERS).flatMap(([kind, handler]) =>
    handler.prepareChunk ? [kind] : [],
  );
  const [row]: BulkJobRowWithChunkItems[] = await backgroundWorkDb
    .select({ ...bulkJobRowColumns, chunkItems: chunkItemsSql() })
    .from(bulkJobs)
    .where(
      and(
        eq(bulkJobs.id, jobId),
        eq(bulkJobs.status, "running"),
        inArray(bulkJobs.kind, kindsWithPreparation),
      ),
    );
  if (!row) return;
  const { chunkItems, ...job } = row;
  await handlerFor(job).prepareChunk?.({
    job,
    items: chunkItems as BulkJobPlan["items"],
    startIndex: job.processedCount,
  });
}

async function runBulkJobStep(jobId: number): Promise<BulkJobStepResult | null> {
  return backgroundWorkDb.transaction(async (tx) => {
    const [row]: BulkJobRowWithChunkItems[] = await tx
      .select({ ...bulkJobRowColumns, chunkItems: chunkItemsSql() })
      .from(bulkJobs)
      .where(and(eq(bulkJobs.id, jobId), eq(bulkJobs.status, "running")))
      .for("update");
    if (!row) return null;
    const { chunkItems, ...job } = row;
    const handler = handlerFor(job);
    const audit = createAuditRecorder(tx, job.actor);
    const starterUserId = bulkJobStarterUserId(job.actor);
    const totals = { ...(job.totals ?? NO_BULK_JOB_TOTALS) };
    const next = nextBulkJobChunk(chunkItems, job.processedCount, job.totalCount);
    const afterChunk =
      next.items.length > 0
        ? await handler.runChunk(tx, audit, {
            job,
            items: next.items as BulkJobPlan["items"],
            startIndex: job.processedCount,
            totals,
          })
        : () => {};
    const progressed = { ...job, processedCount: next.processedCount, totals };
    if (next.isLast) {
      const afterFinish = await handler.finish(tx, audit, progressed);
      await tx.delete(bulkJobs).where(eq(bulkJobs.id, job.id));
      const finishedJob = toBulkJob(progressed);
      if (starterUserId) await saveBulkJobNotice(tx, job.orgId, starterUserId, finishedJob);
      return {
        orgId: job.orgId,
        job: finishedJob,
        starterUserId,
        outcome: "finished",
        changesNonCardData: handler.finishChangesNonCardData,
        leavesCardsUnchanged: handler.leavesCardsUnchanged === true,
        afterCommit: () => {
          wakeWebhookEvents();
          afterChunk();
          afterFinish();
        },
      };
    }
    await tx
      .update(bulkJobs)
      .set({ processedCount: next.processedCount, totals, updatedAt: new Date() })
      .where(eq(bulkJobs.id, job.id));
    return {
      orgId: job.orgId,
      job: toBulkJob(progressed),
      starterUserId,
      outcome: "progress",
      changesNonCardData: false,
      leavesCardsUnchanged: handler.leavesCardsUnchanged === true,
      afterCommit: () => {
        wakeWebhookEvents();
        afterChunk();
      },
    };
  });
}

async function markBulkJobFailed(jobId: number): Promise<void> {
  const [job] = await backgroundWorkDb
    .update(bulkJobs)
    .set({ status: "failed", failedAt: new Date() })
    .where(eq(bulkJobs.id, jobId))
    .returning(bulkJobRowColumns);
  if (!job) return;
  const failedJob = toBulkJob(job);
  emitBulkJobEvent(job.orgId, { job: failedJob, outcome: "failed" });
  const starterUserId = bulkJobStarterUserId(job.actor);
  if (starterUserId) notifyBulkJobEnded(job.orgId, starterUserId, failedJob);
}

async function runAndAnnounceBulkJobStep(jobId: number): Promise<{ hasMoreSteps: boolean }> {
  await prepareNextBulkJobChunk(jobId);
  const step = await runBulkJobStep(jobId);
  if (!step) return { hasMoreSteps: false };
  if (step.changesNonCardData) invalidateOrgReadCaches(step.orgId);
  else if (!step.leavesCardsUnchanged) invalidateOrgCardReadCaches(step.orgId);
  step.afterCommit();
  emitBulkJobEvent(step.orgId, { job: step.job, outcome: step.outcome });
  if (step.outcome !== "finished") return { hasMoreSteps: true };
  if (step.starterUserId) notifyBulkJobEnded(step.orgId, step.starterUserId, step.job);
  return { hasMoreSteps: false };
}

const scheduler = createBulkJobScheduler({
  maxRunningOrgs: BULK_JOB_MAX_RUNNING_ORGS,
  runStep: runAndAnnounceBulkJobStep,
  onStepFailed: async (jobId, error) => {
    console.error("Background bulk job failed", error);
    await markBulkJobFailed(jobId);
  },
});

export function announceAndStartBulkJob(row: BulkJobRow): void {
  emitBulkJobEvent(row.orgId, { job: toBulkJob(row), outcome: "progress" });
  scheduler.enqueue(row.orgId, row.id);
}

async function resumeBulkJobs(where: SQL | undefined): Promise<void> {
  const unfinished = await backgroundWorkDb
    .select({ id: bulkJobs.id, orgId: bulkJobs.orgId })
    .from(bulkJobs)
    .where(and(eq(bulkJobs.status, "running"), where))
    .orderBy(asc(bulkJobs.id));
  for (const job of unfinished) scheduler.enqueue(job.orgId, job.id);
}

export function resumeStalledBulkJobsSoon(orgId: string): void {
  void resumeBulkJobs(
    and(
      eq(bulkJobs.orgId, orgId),
      or(eq(bulkJobs.serverUrl, getWebUrl()), isNull(bulkJobs.serverUrl)),
      lt(bulkJobs.updatedAt, new Date(Date.now() - BULK_JOB_STALLED_AFTER_MS)),
    ),
  ).catch((error: unknown) => console.error("Couldn't resume background bulk jobs", error));
}

export function startUnfinishedBulkJobs(): void {
  void whenPlanConfigIsLoaded
    .then(() => resumeBulkJobs(eq(bulkJobs.serverUrl, getWebUrl())))
    .catch((error: unknown) => console.error("Couldn't resume background bulk jobs after a restart", error));
}
