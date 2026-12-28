import {
  BULK_JOB_NOTICE_RETENTION_DAYS,
  BULK_JOB_NOTICES_MAX,
  type BulkJob,
  type BulkJobNotice,
} from "@magic-vault/shared";
import { and, desc, eq, gt, lt } from "drizzle-orm";
import type { Transaction } from "../../db";
import { bulkJobNotices } from "../../db/schema";
import { ONE_DAY_MS } from "../constants/timing";

function oldestKeptNotice(): Date {
  return new Date(Date.now() - BULK_JOB_NOTICE_RETENTION_DAYS * ONE_DAY_MS);
}

export async function saveBulkJobNotice(
  tx: Transaction,
  orgId: string,
  userId: string,
  job: BulkJob,
): Promise<void> {
  await tx
    .delete(bulkJobNotices)
    .where(
      and(
        eq(bulkJobNotices.userId, userId),
        eq(bulkJobNotices.orgId, orgId),
        lt(bulkJobNotices.finishedAt, oldestKeptNotice()),
      ),
    );
  await tx
    .insert(bulkJobNotices)
    .values({ jobGuid: job.guid, orgId, userId, job, finishedAt: new Date() })
    .onConflictDoNothing();
}

export async function listBulkJobNotices(
  tx: Transaction,
  orgId: string,
  userId: string,
): Promise<BulkJobNotice[]> {
  const rows = await tx
    .select({ job: bulkJobNotices.job, finishedAt: bulkJobNotices.finishedAt })
    .from(bulkJobNotices)
    .where(
      and(
        eq(bulkJobNotices.userId, userId),
        eq(bulkJobNotices.orgId, orgId),
        gt(bulkJobNotices.finishedAt, oldestKeptNotice()),
      ),
    )
    .orderBy(desc(bulkJobNotices.finishedAt))
    .limit(BULK_JOB_NOTICES_MAX);
  return rows.map((row) => ({ job: row.job, finishedAt: row.finishedAt.toISOString() }));
}

export async function dismissBulkJobNotice(
  tx: Transaction,
  orgId: string,
  userId: string,
  jobGuid: string,
): Promise<BulkJob | null> {
  const [dismissed] = await tx
    .delete(bulkJobNotices)
    .where(
      and(
        eq(bulkJobNotices.jobGuid, jobGuid),
        eq(bulkJobNotices.userId, userId),
        eq(bulkJobNotices.orgId, orgId),
      ),
    )
    .returning({ job: bulkJobNotices.job });
  return dismissed?.job ?? null;
}
