import {
  canDismissFailedBulkJob,
  isIntakeBulkJob,
  isPricingBulkJob,
  type BulkJob,
  type BulkJobNotice,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { authQuery, type Transaction } from "../db";
import { afterTransactionCommit } from "../db/after-commit";
import { auditedQuery } from "../lib/audit/audited-query";
import { deleteBulkJob, findBulkJob, listBulkJobs, toBulkJob } from "../lib/bulk-jobs/jobs";
import { dismissBulkJobNotice, listBulkJobNotices } from "../lib/bulk-jobs/notices";
import { withStarterNames } from "../lib/bulk-jobs/starter-names";
import { isFeatureEnabled } from "../lib/feature-flags";
import type { BulkJobRow } from "../lib/interfaces/bulk-jobs";
import { BulkJobStarter } from "../lib/bulk-jobs/queue";
import { resumeStalledBulkJobsSoon } from "../lib/bulk-jobs/runner";
import { loadBusinessAccess } from "../lib/business-access";
import {
  BULK_JOB_NOT_DISMISSIBLE_MESSAGE,
  BULK_JOB_NOT_FOUND_MESSAGE,
} from "../lib/constants/bulk-jobs";
import { BUSINESS_FORBIDDEN_RESULT } from "../lib/constants/business";
import { UUID_PATTERN } from "../lib/constants/validation";
import { removeScanPhotoZip } from "../lib/scan-photo-zip-files";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../middleware/auth";

async function canManageBulkJob(c: Context<AppEnv>, tx: Transaction, row: BulkJobRow): Promise<boolean> {
  if (!isIntakeBulkJob(row) && !isPricingBulkJob(row)) return true;
  const access = await loadBusinessAccess(tx, c.get("orgId"), c.get("orgRole"), c.get("userId"));
  return isIntakeBulkJob(row) ? access.canAcceptIntake : access.canManagePricing;
}

export const bulkJobsRouter = new Hono<AppEnv>()
  .get("/", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const rows = await authQuery(c.get("jwtClaims"), (tx) => listBulkJobs(tx, orgId));
    if (rows.length > 0) resumeStalledBulkJobsSoon(orgId);
    const data: BulkJob[] = await withStarterNames(rows.map(toBulkJob));
    return c.json({ success: true, data });
  })
  .get("/notices", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const userId = c.get("userId");
    const isEnabled = isFeatureEnabled("queuedOperations", { orgId, isStaff: await isPlatformStaff(userId) });
    const data: BulkJobNotice[] = isEnabled
      ? await authQuery(c.get("jwtClaims"), (tx) => listBulkJobNotices(tx, orgId, userId))
      : [];
    return c.json({ success: true, data });
  })
  .delete("/notices/:guid", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const guid = c.req.param("guid");
    if (UUID_PATTERN.test(guid)) {
      const dismissedJob = await authQuery(c.get("jwtClaims"), (tx) =>
        dismissBulkJobNotice(tx, c.get("orgId"), c.get("userId"), guid),
      );
      if (dismissedJob?.kind === "scanPhotoZip") removeScanPhotoZip({ orgId: c.get("orgId"), guid });
    }
    return c.json({ success: true, data: null });
  })
  .delete("/:guid", requireAuth, requireOrg, async (c) => {
    const guid = c.req.param("guid");
    if (!UUID_PATTERN.test(guid)) {
      return c.json({ success: false, message: BULK_JOB_NOT_FOUND_MESSAGE }, 404);
    }
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const row = await findBulkJob(tx, c.get("orgId"), guid);
      if (!row) return { success: true, data: null };
      if (!canDismissFailedBulkJob(toBulkJob(row))) {
        return { success: false, message: BULK_JOB_NOT_DISMISSIBLE_MESSAGE };
      }
      if (!(await canManageBulkJob(c, tx, row))) return BUSINESS_FORBIDDEN_RESULT;
      await deleteBulkJob(tx, row.id);
      if (row.kind === "scanPhotoZip") {
        afterTransactionCommit(tx, () => removeScanPhotoZip({ orgId: row.orgId, guid: row.guid }));
      }
      return { success: true, data: null };
    });
    return c.json(result);
  })
  .post("/:guid/retry", requireAuth, requireOrg, async (c) => {
    const guid = c.req.param("guid");
    if (!UUID_PATTERN.test(guid)) {
      return c.json({ success: false, message: BULK_JOB_NOT_FOUND_MESSAGE }, 404);
    }
    const jobs = new BulkJobStarter();
    const result = await auditedQuery(c, async (tx) => {
      const orgId = c.get("orgId");
      const row = await findBulkJob(tx, orgId, guid);
      if (!row) return { success: false, message: BULK_JOB_NOT_FOUND_MESSAGE };
      if (!(await canManageBulkJob(c, tx, row))) return BUSINESS_FORBIDDEN_RESULT;
      return { success: true, data: await jobs.retry(tx, row) };
    });
    jobs.startAfterCommit();
    return c.json(result);
  });
