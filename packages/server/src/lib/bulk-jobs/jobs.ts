import type { BulkJob, BulkJobKind } from "@magic-vault/shared";
import { and, eq, inArray, sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../../db";
import { bulkJobs } from "../../db/schema";
import { INTAKE_LOCKING_BULK_JOB_KINDS } from "../constants/bulk-jobs";
import { getWebUrl } from "../constants/urls";
import type { AuditActor } from "../interfaces/audit";
import type { BulkJobPlanSettings, BulkJobRow, NewBulkJob } from "../interfaces/bulk-jobs";

export function bulkJobJsonSql(alias: SQL): SQL {
  return sql`json_build_object(
    'guid', ${alias}.guid,
    'kind', ${alias}.kind,
    'action', CASE WHEN ${alias}.kind = 'collectionCards' THEN ${alias}.plan ->> 'action' END,
    'subjectGuid', ${alias}.subject_guid,
    'subjectName', ${alias}.subject_name,
    'targetGuid', ${alias}.target_guid,
    'targetName', ${alias}.target_name,
    'processedCount', ${alias}.processed_count,
    'totalCount', ${alias}.total_count,
    'hasFailed', ${alias}.status = 'failed'
  )`;
}

export function bulkJobForSubjectSql(subjectGuid: SQL | unknown, orgId: SQL | unknown): SQL<BulkJob | null> {
  return sql<BulkJob | null>`(
    SELECT ${bulkJobJsonSql(sql.raw("bj"))}
    FROM ${bulkJobs} bj
    WHERE bj.subject_guid = ${subjectGuid} AND bj.org_id = ${orgId}
    ORDER BY bj.id
    LIMIT 1
  )`;
}

export function bulkJobStarterUserId(actor: AuditActor): string | null {
  return actor.actorKind === "user" && !actor.impersonatedByUserId ? actor.actorUserId : null;
}

function planOutcome(row: BulkJobRow): Partial<BulkJob> {
  const changedCount = row.totals?.changedCount ?? 0;
  switch (row.plan.kind) {
    case "csvImport":
      return {
        collectionGuid: row.plan.collectionGuid,
        processedCount: changedCount,
        totalCount: row.plan.copyCount,
      };
    case "moveByRules":
    case "sandboxCopy":
      return { changedCount };
    case "reprice":
      return { changedCount, undoRunId: changedCount > 0 ? row.plan.runId : null };
    default:
      return {};
  }
}

export function toBulkJob(row: BulkJobRow): BulkJob {
  return {
    guid: row.guid,
    kind: row.kind,
    action: row.plan.kind === "collectionCards" ? row.plan.action : null,
    subjectGuid: row.subjectGuid,
    subjectName: row.subjectName,
    targetGuid: row.targetGuid,
    targetName: row.targetName,
    processedCount: row.processedCount,
    totalCount: row.totalCount,
    hasFailed: row.status === "failed",
    startedByUserId: bulkJobStarterUserId(row.actor),
    queuedAt: row.createdAt.toISOString(),
    ...planOutcome(row),
  };
}

export const bulkJobRowColumns = {
  id: bulkJobs.id,
  guid: bulkJobs.guid,
  orgId: bulkJobs.orgId,
  kind: sql<BulkJobKind>`${bulkJobs.kind}`,
  subjectGuid: bulkJobs.subjectGuid,
  subjectName: bulkJobs.subjectName,
  targetGuid: bulkJobs.targetGuid,
  targetName: bulkJobs.targetName,
  plan: sql<BulkJobPlanSettings>`${bulkJobs.plan} - 'items'`,
  actor: bulkJobs.actor,
  processedCount: bulkJobs.processedCount,
  totalCount: bulkJobs.totalCount,
  totals: bulkJobs.totals,
  status: bulkJobs.status,
  createdAt: bulkJobs.createdAt,
};

export async function createBulkJob(tx: Transaction, input: NewBulkJob): Promise<BulkJobRow> {
  const [row] = await tx
    .insert(bulkJobs)
    .values({
      orgId: input.orgId,
      kind: input.plan.kind,
      subjectGuid: input.subjectGuid,
      subjectName: input.subjectName,
      targetGuid: input.targetGuid ?? null,
      targetName: input.targetName ?? null,
      plan: input.plan,
      actor: input.actor,
      totalCount: input.plan.items.length,
      serverUrl: getWebUrl(),
    })
    .returning(bulkJobRowColumns);
  return row;
}

export async function listBulkJobs(tx: Transaction, orgId: string): Promise<BulkJobRow[]> {
  return tx
    .select(bulkJobRowColumns)
    .from(bulkJobs)
    .where(eq(bulkJobs.orgId, orgId))
    .orderBy(bulkJobs.id);
}

export async function findBulkJobForSubject(
  tx: Transaction,
  orgId: string,
  subjectGuid: string,
  kinds: readonly BulkJobKind[],
): Promise<BulkJobRow | null> {
  const [row] = await tx
    .select(bulkJobRowColumns)
    .from(bulkJobs)
    .where(
      and(
        eq(bulkJobs.orgId, orgId),
        eq(bulkJobs.subjectGuid, subjectGuid),
        inArray(bulkJobs.kind, [...kinds]),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function findBulkJob(
  tx: Transaction,
  orgId: string,
  guid: string,
): Promise<BulkJobRow | null> {
  const [row] = await tx
    .select(bulkJobRowColumns)
    .from(bulkJobs)
    .where(and(eq(bulkJobs.orgId, orgId), eq(bulkJobs.guid, guid)))
    .limit(1);
  return row ?? null;
}

export async function deleteBulkJob(tx: Transaction, id: number): Promise<void> {
  await tx.delete(bulkJobs).where(eq(bulkJobs.id, id));
}

export async function markBulkJobRunning(tx: Transaction, id: number): Promise<void> {
  await tx
    .update(bulkJobs)
    .set({ status: "running", failedAt: null, updatedAt: new Date() })
    .where(eq(bulkJobs.id, id));
}

export function intakeLotLockedByBulkJobSql(lotGuid: SQL | unknown): SQL {
  return sql`EXISTS (
    SELECT 1 FROM ${bulkJobs} bj
    WHERE bj.subject_guid = ${lotGuid}
      AND bj.kind IN (${sql.join(INTAKE_LOCKING_BULK_JOB_KINDS.map((kind) => sql`${kind}`), sql`, `)})
  )`;
}
