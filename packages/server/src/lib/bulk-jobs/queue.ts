import { BULK_JOB_INLINE_MAX_CARDS, type BulkJob } from "@magic-vault/shared";
import type { Context } from "hono";
import type { Transaction } from "../../db";
import type { AppEnv } from "../../middleware/auth";
import { isPlatformStaff } from "../../middleware/auth";
import { requestAuditActor } from "../audit/audited-query";
import { isFeatureEnabled } from "../feature-flags";
import type { BulkJobPlan, BulkJobRow } from "../interfaces/bulk-jobs";
import { createBulkJob, markBulkJobRunning, toBulkJob } from "./jobs";
import { startBulkJob } from "./runner";

export async function runsLargeBulkActionsInBackground(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("backgroundBulkActions", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export function isLargeBulkAction(itemCount: number): boolean {
  return itemCount > BULK_JOB_INLINE_MAX_CARDS;
}

export class BulkJobStarter {
  private readonly jobIds: number[] = [];

  async queue(
    tx: Transaction,
    c: Context<AppEnv>,
    input: {
      subjectGuid: string;
      subjectName: string;
      targetGuid?: string | null;
      targetName?: string | null;
      plan: BulkJobPlan;
    },
  ): Promise<BulkJob> {
    const row = await createBulkJob(tx, {
      ...input,
      orgId: c.get("orgId"),
      actor: requestAuditActor(c),
    });
    this.jobIds.push(row.id);
    return toBulkJob(row);
  }

  async retry(tx: Transaction, row: BulkJobRow): Promise<BulkJob> {
    if (row.status === "failed") await markBulkJobRunning(tx, row.id);
    this.jobIds.push(row.id);
    return toBulkJob({ ...row, status: "running" });
  }

  startAfterCommit(): void {
    for (const jobId of this.jobIds) startBulkJob(jobId);
  }
}
